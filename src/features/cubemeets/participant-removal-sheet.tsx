import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { Card, rowDivider } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SectionHeading } from "@/components/ui/section-heading";
import { Sheet } from "@/components/ui/sheet";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import type { ParticipantEvent } from "./participants-api";

// The sheet behind the remove icon of a participant, for organizers (Phase 7 slice 7c): remove them from one event
// (the dialog opens over the sheet, which stays for the next event) or from the whole Cubemeet. The
// parent gives it a new `key` each time it opens, so no error is left over. `onRemoveEvent` answers
// null on success, or the reason to show.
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
  const remove = useConfirmAction<ParticipantEvent>((event) =>
    onRemoveEvent(event.code).then((message) => ({
      ok: message === null,
      message: message ?? undefined,
    })),
  );

  return (
    <Sheet visible={visible} title={name} onClose={onClose} onDismiss={onDismissed}>
      <View className="gap-4 pb-2">
        {events.length > 0 ? (
          <View>
            <SectionHeading title="Events" />
            <Card>
              {events.map((event, index) => (
                <View
                  key={event.code}
                  className={
                    "min-h-[56px] flex-row items-center gap-3 px-4 py-1.5" + rowDivider(index === 0)
                  }
                >
                  <EventIcon code={event.code} hidden />
                  <Text className="flex-1 font-body-medium text-base text-ink">{event.name}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Remove " + name + " from " + event.name}
                    onPress={() => remove.ask(event)}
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
      <ConfirmDialog
        {...remove.dialog}
        title={"Remove " + name + " from " + (remove.target?.name ?? "") + "?"}
        message="Any round assignments and solves there will be permanently deleted."
        confirmLabel="Remove"
      />
    </Sheet>
  );
}
