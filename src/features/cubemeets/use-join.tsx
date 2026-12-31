import { router } from "expo-router";
import { useState } from "react";
import { AccessibilityInfo } from "react-native";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Presence } from "@/components/ui/presence";
import { feel } from "@/lib/feel";

import { EventPickerSheet } from "./event-picker-sheet";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import type { ListedCubemeet } from "./list-cubemeets-api";
import { fetchRegistration, registerForCubemeet, type Registration } from "./registration-api";

// What joining needs to know of a Cubemeet.
type Joinable = Pick<ListedCubemeet, "id"> & {
  status?: ListedCubemeet["status"];
  // Gets in when registration is closed too, not when it is full.
  invited?: boolean;
};
type Picking = { item: Joinable; registration: Registration; events: CubemeetEvent[] };

const NO_CONNECTION = "Check your connection and try again.";

export function openMeet(id: string) {
  router.push({ pathname: "/cubemeet", params: { id } });
}

// The plus of a row: it asks which events first; without events the person is in straight away.
// Without an account it asks to log in, and comes back here. Put `overlays` on the page.
export function useJoin({
  visitor,
  onChanged,
}: {
  visitor: boolean;
  // Reads the list again.
  onChanged: () => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [picking, setPicking] = useState<Picking | null>(null);
  const [failed, setFailed] = useState<{ id: string; reason: string } | null>(null);

  async function join(item: Joinable) {
    if (visitor) {
      router.push("/login");
      return;
    }
    if (busyId !== null) return;
    setBusyId(item.id);
    const reason = await start(item);
    setBusyId(null);
    if (reason !== null) setFailed({ id: item.id, reason });
  }

  // The reason it failed, or null.
  async function start(item: Joinable): Promise<string | null> {
    const [registration, events] = await Promise.all([
      fetchRegistration(item.id),
      fetchEvents(item.id),
    ]);
    if (!registration.ok || !events.ok) return NO_CONNECTION;
    const { isRegistered, state } = registration.registration;
    if (isRegistered || (state !== "open" && !(item.invited && state !== "full"))) {
      // The list was old.
      await onChanged();
      if (isRegistered) return null;
      if (state === "concluded") return "It is finished.";
      return state === "full" ? "It just filled up." : "Registration is closed.";
    }
    if (events.items.length > 0) {
      setPicking({ item, registration: registration.registration, events: events.items });
      return null;
    }
    const result = await registerForCubemeet(item.id);
    if (result.ok) {
      feel.done();
      AccessibilityInfo.announceForAccessibility("You\u2019re in");
    }
    if (result.ok || result.stale) await onChanged();
    return result.ok ? null : result.message;
  }

  const overlays = (
    <>
      <Presence>
        {picking ? (
          <EventPickerSheet
            cubemeetId={picking.item.id}
            registration={picking.registration}
            events={picking.events}
            myCodes={[]}
            live={picking.item.status === "ongoing"}
            onClose={() => setPicking(null)}
            onChanged={onChanged}
          />
        ) : null}
      </Presence>
      <ConfirmDialog
        visible={failed !== null}
        tone="primary"
        title={"Couldn\u2019t count you in"}
        message={failed?.reason}
        confirmLabel="Open it"
        cancelLabel="Close"
        onCancel={() => setFailed(null)}
        onConfirm={() => {
          if (failed) openMeet(failed.id);
          setFailed(null);
        }}
      />
    </>
  );

  return { busyId, join, overlays };
}
