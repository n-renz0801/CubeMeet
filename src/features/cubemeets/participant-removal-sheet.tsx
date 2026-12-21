import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { PillButton } from "./cubemeet-parts";
import { EventIcon } from "./event-icon";
import { DestructivePill } from "./manage-cubemeet-dialog";
import type { ParticipantEvent } from "./participants-api";

// Plain color strings (icons and styles need them).
const NAVY = "#1B3FB8";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";

// What the red button of a participant row opens when the person has events (Phase 7 slice 7c):
// remove them from one event (confirmed inside the sheet) or from the whole Cubemeet. The parent
// gives it a new `key` each time it opens, so no confirmation or error is left over.
// `onRemoveEvent` answers null on success, or the reason to show.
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
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [pending, setPending] = useState<ParticipantEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  function keepEvent() {
    setPending(null);
    setErrorText(null);
  }

  // Android Back leaves the confirmation first, then the sheet.
  function handleBack() {
    if (busy) return;
    if (pending) keepEvent();
    else onClose();
  }

  function handleClose() {
    if (!busy) onClose();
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
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleBack}
      onDismiss={onDismissed}
    >
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(11,31,102,0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
        />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: CREATE_PAGE_BG,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingBottom: Math.max(insets.bottom, 12) + 8,
            width: "100%",
            maxWidth: 460,
            alignSelf: "center",
          }}
        >
          <View className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20" />
          <View className="flex-row items-center justify-between gap-3 px-4 pb-3">
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              className="flex-1 font-heading-extrabold text-[22px] text-ink"
            >
              {name}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={handleClose}
              className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
            >
              <Ionicons name="close" size={22} color={NAVY} />
            </Pressable>
          </View>

          {pending ? (
            <View className="gap-2 px-4">
              <Text
                accessibilityRole="alert"
                className="pb-1 text-center font-body text-[15px] leading-[22px] text-gray-600"
              >
                {"Remove " +
                  name +
                  " from " +
                  pending.name +
                  "? Any round assignments and solves there will be permanently deleted."}
              </Text>
              {errorText ? (
                <View
                  accessibilityRole="alert"
                  style={{
                    backgroundColor: ERROR_BOX,
                    borderRadius: 10,
                    borderCurve: "continuous",
                  }}
                  className="flex-row items-center gap-3 px-3 py-3"
                >
                  <Ionicons name="alert-circle" size={22} color={ERROR} />
                  <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                    {errorText}
                  </Text>
                </View>
              ) : null}
              <DestructivePill
                label={"Remove from " + pending.name}
                working={busy}
                onPress={confirmRemove}
              />
              <PillButton label="Cancel" variant="tonal" disabled={busy} onPress={keepEvent} />
            </View>
          ) : (
            <>
              <ScrollView
                style={{ maxHeight: height * 0.5 }}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
              >
                <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
                  {events.map((event, index) => (
                    <View
                      key={event.code}
                      className={
                        "min-h-[56px] flex-row items-center gap-3 px-4 py-1.5" +
                        (index === 0 ? "" : " border-t border-ink/[0.08]")
                      }
                    >
                      <EventIcon code={event.code} hidden />
                      <Text className="flex-1 font-body-medium text-base text-ink">
                        {event.name}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={"Remove " + name + " from " + event.name}
                        onPress={() => setPending(event)}
                        className="h-11 w-11 items-center justify-center rounded-full bg-error/10 active:bg-error/20"
                      >
                        <Ionicons name="trash" size={20} color={ERROR} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </ScrollView>
              <View className="px-4 pt-4">
                <DestructivePill
                  label="Remove from Cubemeet"
                  working={false}
                  onPress={onRemoveFromCubemeet}
                />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
