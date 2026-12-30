import { useState } from "react";
import { AccessibilityInfo, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { feel } from "@/lib/feel";

import { EventTile, EventTiles } from "./event-tile";
import type { CubemeetEvent } from "./events-api";
import { saveMyEvents } from "./my-events-api";
import {
  eventsLocked,
  registerForCubemeet,
  withdrawFromCubemeet,
  type Registration,
} from "./registration-api";

// Your events: picked while joining, and changed later. Picking none is fine. Someone who is in can
// also withdraw here. It starts from what is saved when it is mounted, so mount it each time it opens.
export function EventPickerSheet({
  cubemeetId,
  registration,
  events,
  myCodes,
  live,
  onClose,
  onChanged,
}: {
  cubemeetId: string;
  registration: Registration;
  events: CubemeetEvent[];
  myCodes: string[];
  // Dropping an event can delete times then, so it asks first.
  live: boolean;
  onClose: () => void;
  // Reads the page again.
  onChanged: () => Promise<void>;
}) {
  const joining = !registration.isRegistered;
  const locked = !joining && eventsLocked(registration);
  const [initial] = useState(() => (joining ? [] : myCodes));
  const [selected, setSelected] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const chosen = events.filter((event) => selected.includes(event.code)).map((event) => event.code);
  const dropped = events.filter(
    (event) => initial.includes(event.code) && !selected.includes(event.code),
  );
  const changed = dropped.length > 0 || chosen.some((code) => !initial.includes(code));

  function toggle(code: string) {
    if (busy) return;
    setProblem(null);
    setSelected((old) =>
      old.includes(code) ? old.filter((item) => item !== code) : [...old, code],
    );
  }

  // The reason it failed, or null.
  async function send(): Promise<string | null> {
    if (!joining) {
      const message = await saveMyEvents(cubemeetId, chosen);
      await onChanged();
      return message;
    }
    const result = await registerForCubemeet(cubemeetId, chosen);
    if (result.ok) AccessibilityInfo.announceForAccessibility("You\u2019re in");
    if (result.ok || result.stale) await onChanged();
    return result.ok ? null : result.message;
  }

  async function submit() {
    setProblem(null);
    setBusy(true);
    const message = await send();
    setBusy(false);
    if (message === null) {
      feel.done();
      onClose();
    } else setProblem(message);
  }

  const drop = useConfirmAction<true>(async () => {
    const message = await send();
    return { ok: message === null, message: message ?? undefined };
  }, onClose);

  const withdraw = useConfirmAction<true>(
    async () => {
      const result = await withdrawFromCubemeet(cubemeetId);
      if (!result.ok && result.stale) await onChanged();
      return result;
    },
    () => {
      AccessibilityInfo.announceForAccessibility("You withdrew from this Cubemeet");
      onClose();
      void onChanged();
    },
  );

  const canSave = !locked && events.length > 0;

  return (
    <Sheet
      visible
      title="Your events"
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <View className="gap-2.5">
          {problem ? <Note kind="problem" text={problem} /> : null}
          {joining ? (
            <Button
              label={"Count me in" + (chosen.length > 0 ? " for " + chosen.length : "")}
              loading={busy}
              onPress={() => void submit()}
            />
          ) : (
            <>
              {canSave ? (
                <Button
                  label="Save"
                  loading={busy}
                  disabled={!changed}
                  onPress={() => (live && dropped.length > 0 ? drop.ask(true) : void submit())}
                />
              ) : null}
              <Button
                label="Withdraw"
                variant="danger"
                large
                disabled={busy}
                onPress={() => withdraw.ask(true)}
              />
            </>
          )}
        </View>
      }
    >
      <View className="gap-4">
        {joining ? (
          <Text className="type-body-regular text-muted">
            {"Pick what you\u2019ll solve, or none to come and watch."}
          </Text>
        ) : null}
        {locked ? (
          <Note icon="lock" text={"Registration is closed, so your events can\u2019t change."} />
        ) : null}
        {events.length === 0 ? (
          <Text className="type-body-regular text-muted">There are no events yet.</Text>
        ) : (
          <EventTiles>
            {events.map((event) => (
              <EventTile
                key={event.code}
                event={event}
                picks
                on={selected.includes(event.code)}
                disabled={locked || event.isEnded}
                onPress={() => toggle(event.code)}
              />
            ))}
          </EventTiles>
        )}
      </View>
      <ConfirmDialog
        {...withdraw.dialog}
        title="Withdraw from this Cubemeet?"
        message={
          live ? "Your times here are deleted for good." : "Your place opens up for someone else."
        }
        confirmLabel="Withdraw"
        cancelLabel="Stay"
      />
      <ConfirmDialog
        {...drop.dialog}
        title={dropped.length === 1 ? "Drop " + dropped[0].name + "?" : "Drop these events?"}
        message={
          dropped.length === 1
            ? "Your times in it are deleted for good."
            : "Your times in " +
              dropped.map((event) => event.name).join(", ") +
              " are deleted for good."
        }
        confirmLabel="Drop"
      />
    </Sheet>
  );
}
