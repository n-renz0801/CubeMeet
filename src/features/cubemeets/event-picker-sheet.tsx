import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card, rowDivider } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { Sheet } from "@/components/ui/sheet";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import type { CubemeetEvent } from "./events-api";
import type { SaveEventsError } from "./my-events-api";

// Picking my events, when registering and when changing them later (Phase 7 slice 7c). Picking none
// is allowed. Dropping an event asks for confirmation inside the sheet. The selection starts from
// `initialCodes` when the sheet is mounted, so mount it each time it opens. A failed save keeps the
// selection and shows the reason.
export function EventPickerSheet({
  mode,
  events,
  initialCodes,
  onClose,
  onSubmit,
}: {
  mode: "register" | "change";
  events: CubemeetEvent[];
  initialCodes: string[];
  onClose: () => void;
  onSubmit: (codes: string[]) => Promise<SaveEventsError>;
}) {
  const [selected, setSelected] = useState<string[]>(initialCodes);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const chosen = events.filter((event) => selected.includes(event.code)).map((event) => event.code);
  const dropped = events.filter(
    (event) => initialCodes.includes(event.code) && !selected.includes(event.code),
  );
  const added = chosen.filter((code) => !initialCodes.includes(code));
  const unchanged = added.length === 0 && dropped.length === 0;

  function toggle(event: CubemeetEvent) {
    if (busy || confirming || event.isEnded) return;
    setErrorText(null);
    setSelected((previous) =>
      previous.includes(event.code)
        ? previous.filter((item) => item !== event.code)
        : [...previous, event.code],
    );
  }

  function submit() {
    if (busy) return;
    setErrorText(null);
    setBusy(true);
    void onSubmit(chosen).then((message) => {
      setBusy(false);
      if (message === null) {
        onClose();
        return;
      }
      setConfirming(false);
      setErrorText(message);
    });
  }

  let confirmLabel = "Save events";
  if (mode === "register") {
    confirmLabel =
      chosen.length === 0
        ? "Register without events"
        : "Register for " + chosen.length + (chosen.length === 1 ? " event" : " events");
  }

  return (
    <Sheet
      visible
      title={mode === "register" ? "Choose your events" : "Change events"}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <View className="gap-2">
          {errorText ? <FormError message={errorText} /> : null}
          {confirming ? (
            <>
              <Text
                accessibilityRole="alert"
                className="pb-1 text-center font-body text-[15px] leading-[22px] text-gray-600"
              >
                {"You\u2019ll drop " +
                  dropped.map((event) => event.name).join(", ") +
                  ". Any round assignments and solves there will be permanently deleted."}
              </Text>
              <Button
                label="Drop and save"
                variant="danger"
                large
                loading={busy}
                onPress={submit}
              />
              <Button
                label="Keep editing"
                variant="tonal"
                large
                disabled={busy}
                onPress={() => setConfirming(false)}
              />
            </>
          ) : (
            <Button
              label={confirmLabel}
              loading={busy}
              disabled={mode === "change" && unchanged}
              onPress={() => (dropped.length > 0 ? setConfirming(true) : submit())}
            />
          )}
        </View>
      }
    >
      <Card>
        {events.map((event, index) => {
          const checked = selected.includes(event.code);
          return (
            <Pressable
              key={event.code}
              accessibilityRole="checkbox"
              accessibilityLabel={event.name + (event.isEnded ? ", ended" : "")}
              accessibilityState={{ checked, disabled: busy || confirming || event.isEnded }}
              onPress={() => toggle(event)}
              className={
                "min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:bg-ink/5" +
                rowDivider(index === 0)
              }
            >
              <EventIcon code={event.code} hidden />
              <Text className="flex-1 font-body-medium text-base text-ink">{event.name}</Text>
              {event.isEnded ? (
                <Text className="font-body text-sm text-gray-600">Ended</Text>
              ) : null}
              <Ionicons
                name={checked ? "checkbox" : "square-outline"}
                size={24}
                color={checked && !event.isEnded ? colors.primary : colors.faint}
              />
            </Pressable>
          );
        })}
      </Card>
    </Sheet>
  );
}
