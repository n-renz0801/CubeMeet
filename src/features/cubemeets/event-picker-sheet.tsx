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
import type { CubemeetEvent } from "./events-api";
import { DestructivePill } from "./manage-cubemeet-dialog";
import type { SaveEventsError } from "./my-events-api";

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";
const BOX_OFF = "#6B7280";

// The sheet for picking my events, used when registering and when changing them later (Phase 7
// slice 7c). Picking none is allowed. Dropping an event asks for confirmation inside the sheet.
// The selection starts from `initialCodes` when the sheet is mounted, so the parent gives it a new
// `key` each time it opens. A failed save keeps the selection and shows the reason.
export function EventPickerSheet({
  visible,
  mode,
  events,
  initialCodes,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  mode: "register" | "change";
  events: CubemeetEvent[];
  initialCodes: string[];
  onClose: () => void;
  onSubmit: (codes: string[]) => Promise<SaveEventsError>;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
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

  function handleClose() {
    if (!busy) onClose();
  }

  function toggle(code: string) {
    if (busy || confirming) return;
    if (events.some((event) => event.code === code && event.isEnded)) return;
    setErrorText(null);
    setSelected((previous) =>
      previous.includes(code) ? previous.filter((item) => item !== code) : [...previous, code],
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
  const title = mode === "register" ? "Choose your events" : "Change events";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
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
          <View className="flex-row items-center justify-between px-4 pb-3">
            <Text
              accessibilityRole="header"
              className="font-heading-extrabold text-[22px] text-ink"
            >
              {title}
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

          <ScrollView
            style={{ maxHeight: height * 0.5 }}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
          >
            <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
              {events.map((event, index) => {
                const checked = selected.includes(event.code);
                return (
                  <Pressable
                    key={event.code}
                    accessibilityRole="checkbox"
                    accessibilityLabel={event.name + (event.isEnded ? ", ended" : "")}
                    accessibilityState={{ checked, disabled: busy || confirming || event.isEnded }}
                    onPress={() => toggle(event.code)}
                    className={
                      "min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:opacity-80" +
                      (index === 0 ? "" : " border-t border-ink/[0.08]")
                    }
                  >
                    <Ionicons
                      name={checked ? "checkbox" : "square-outline"}
                      size={24}
                      color={checked && !event.isEnded ? PRIMARY : BOX_OFF}
                    />
                    <Text className="flex-1 font-body-medium text-base text-ink">{event.name}</Text>
                    {event.isEnded ? (
                      <Text className="font-body text-sm text-gray-600">Ended</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View className="gap-2 px-4 pt-4">
            {errorText ? (
              <View
                accessibilityRole="alert"
                style={{ backgroundColor: ERROR_BOX, borderRadius: 10, borderCurve: "continuous" }}
                className="flex-row items-center gap-3 px-3 py-3"
              >
                <Ionicons name="alert-circle" size={22} color={ERROR} />
                <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                  {errorText}
                </Text>
              </View>
            ) : null}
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
                <DestructivePill label="Drop and save" working={busy} onPress={submit} />
                <PillButton
                  label="Keep editing"
                  variant="tonal"
                  disabled={busy}
                  onPress={() => setConfirming(false)}
                />
              </>
            ) : (
              <PillButton
                label={confirmLabel}
                variant="primary"
                icon="checkmark"
                loading={busy}
                disabled={mode === "change" && unchanged}
                onPress={() => (dropped.length > 0 ? setConfirming(true) : submit())}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
