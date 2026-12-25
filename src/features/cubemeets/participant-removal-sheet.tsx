import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card, rowDivider } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { SectionHeading } from "@/components/ui/section-heading";
import { Sheet } from "@/components/ui/sheet";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import type { ParticipantEvent } from "./participants-api";

// The "..." menu of a participant, for organizers (Phase 7 slice 7c): remove them from one event
// (confirmed inside the sheet) or from the whole Cubemeet. The parent gives it a new `key` each
// time it opens, so no confirmation or error is left over. `onRemoveEvent` answers null on
// success, or the reason to show.
export function ParticipantRemovalSheet({
  visible,
  name,
  events,
  onClose,
  onDismissed,
  onRemoveEvent,
  onRemoveFromCubemeet,
}: {
  visible: boolean;
  name: string;
  events: ParticipantEvent[];
  onClose: () => void;
  // iOS only: the sheet has left the screen, so another modal can open.
  onDismissed: () => void;
  onRemoveEvent: (code: string) => Promise<string | null>;
  onRemoveFromCubemeet: () => void;
}) {
  const [pending, setPending] = useState<ParticipantEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  function keepEvent() {
    setPending(null);
    setErrorText(null);
  }

  // Leaves the confirmation first, then the sheet.
  function handleClose() {
    if (busy) return;
    if (pending) keepEvent();
    else onClose();
  }

  function confirmRemove() {
    if (busy || pending === null) return;
    setErrorText(null);
    setBusy(true);
    void onRemoveEvent(pending.code).then((message) => {
      setBusy(false);
      if (message === null) setPending(null);
      else setErrorText(message);
    });
  }

  return (
    <Sheet visible={visible} title={name} onClose={handleClose} onDismiss={onDismissed}>
      {pending ? (
        <View className="gap-3 pb-2">
          <Text accessibilityRole="alert" className="font-body text-base leading-6 text-gray-600">
            {"Remove " +
              name +
              " from " +
              pending.name +
              "? Any round assignments and solves there will be permanently deleted."}
          </Text>
          {errorText ? <FormError message={errorText} /> : null}
          <Button
            label={"Remove from " + pending.name}
            variant="danger"
            large
            loading={busy}
            onPress={confirmRemove}
          />
          <Button label="Cancel" variant="tonal" large disabled={busy} onPress={keepEvent} />
        </View>
      ) : (
        <View className="gap-4 pb-2">
          {events.length > 0 ? (
            <View>
              <SectionHeading title="Events" />
              <Card>
                {events.map((event, index) => (
                  <View
                    key={event.code}
                    className={
                      "min-h-[56px] flex-row items-center gap-3 px-4 py-1.5" +
                      rowDivider(index === 0)
                    }
                  >
                    <EventIcon code={event.code} hidden />
                    <Text className="flex-1 font-body-medium text-base text-ink">{event.name}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={"Remove " + name + " from " + event.name}
                      onPress={() => setPending(event)}
                      className="min-h-[44px] justify-center px-1 active:opacity-70"
                    >
                      <Text className="font-body-medium text-base text-error">Remove</Text>
                    </Pressable>
                  </View>
                ))}
              </Card>
            </View>
          ) : null}
          <Card>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Remove " + name + " from this Cubemeet"}
              onPress={onRemoveFromCubemeet}
              className="min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:bg-ink/5"
            >
              <Ionicons name="person-remove" size={22} color={colors.error} />
              <Text className="flex-1 font-body-medium text-base text-error">
                Remove from Cubemeet
              </Text>
            </Pressable>
          </Card>
        </View>
      )}
    </Sheet>
  );
}
