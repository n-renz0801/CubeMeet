import { useState } from "react";
import { AccessibilityInfo, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { Presence } from "@/components/ui/presence";
import { feel } from "@/lib/feel";

import { EventPickerSheet } from "./event-picker-sheet";
import { registerForCubemeet } from "./registration-api";
import type { CubemeetPage } from "./use-cubemeet-page";

// "Count me in". It asks which events first; without events you are in straight away. When joining is
// not possible the button says why. Nothing for someone who is in.
export function RegisterAction({
  page: { cubemeet, registration, events, invitation },
  small = false,
  onChanged,
}: {
  page: CubemeetPage;
  // Beside a heading, for organizers: their main button is another one.
  small?: boolean;
  // Reads the page again.
  onChanged: () => Promise<void>;
}) {
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (registration === null || registration.isRegistered || registration.state === "concluded") {
    return null;
  }
  // Someone who is invited gets in when registration is closed, not when it is full.
  const invited = invitation !== null && invitation.eventCode === null;
  if (registration.state !== "open" && !(invited && registration.state !== "full")) {
    if (small) return null;
    const label = registration.state === "full" ? "Full" : "Registration closed";
    return <Button label={label} large disabled onPress={() => undefined} />;
  }

  async function onPress() {
    setProblem(null);
    if (events === null) {
      setProblem("Couldn\u2019t load the events. Check your connection and try again.");
      await onChanged();
    } else if (events.length > 0) {
      setPicking(true);
    } else {
      setBusy(true);
      const result = await registerForCubemeet(cubemeet.id);
      if (result.ok) {
        feel.done();
        AccessibilityInfo.announceForAccessibility("You\u2019re in");
      }
      if (result.ok || result.stale) await onChanged();
      setBusy(false);
      if (!result.ok) setProblem(result.message);
    }
  }

  return (
    <View className="gap-2.5">
      {problem ? <Note kind="problem" text={problem} /> : null}
      <Button
        label="Count me in"
        variant={small ? "secondary" : "primary"}
        loading={busy}
        onPress={() => void onPress()}
      />
      <Presence>
        {picking && events ? (
          <EventPickerSheet
            cubemeetId={cubemeet.id}
            registration={registration}
            events={events}
            myCodes={[]}
            live={cubemeet.status === "ongoing"}
            onClose={() => setPicking(false)}
            onChanged={onChanged}
          />
        ) : null}
      </Presence>
    </View>
  );
}
