import { useState } from "react";
import { AccessibilityInfo, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

import { EventPickerSheet } from "./event-picker-sheet";
import type { CubemeetEvent } from "./events-api";
import { registerForCubemeet } from "./registration-api";

// The Register button. A Cubemeet with events asks which ones first; without events it registers
// straight away.
export function RegisterAction({
  cubemeetId,
  events,
  variant,
  onChanged,
}: {
  cubemeetId: string;
  // Null when the events could not be read.
  events: CubemeetEvent[] | null;
  variant: "primary" | "tonal";
  // Reads the page again.
  onChanged: () => Promise<void>;
}) {
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Returns the reason it failed, or null.
  async function register(codes: string[]): Promise<string | null> {
    const result = await registerForCubemeet(cubemeetId, codes);
    if (result.ok) {
      AccessibilityInfo.announceForAccessibility("You\u2019re registered");
      await onChanged();
      return null;
    }
    if (result.stale) await onChanged();
    return result.message;
  }

  async function onPress() {
    setErrorText(null);
    if (events === null) {
      setErrorText("Couldn\u2019t load the events. Check your connection and try again.");
      await onChanged();
    } else if (events.length > 0) {
      setPicking(true);
    } else {
      setBusy(true);
      const message = await register([]);
      setBusy(false);
      setErrorText(message);
    }
  }

  return (
    <View className="gap-2">
      {errorText ? <FormError message={errorText} /> : null}
      <Button label="Register" variant={variant} loading={busy} onPress={() => void onPress()} />
      {picking && events ? (
        <EventPickerSheet
          mode="register"
          events={events}
          initialCodes={[]}
          onClose={() => setPicking(false)}
          onSubmit={register}
        />
      ) : null}
    </View>
  );
}
