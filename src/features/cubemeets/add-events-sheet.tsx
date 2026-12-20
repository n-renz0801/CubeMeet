import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { addEvents, fetchCatalog, type CatalogEvent } from "./events-api";

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";
// The unchecked box: gray on white (about 4.8 to 1).
const BOX_OFF = "#6B7280";
const SHEET_RADIUS = 28;

type CatalogState =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; items: CatalogEvent[] };

// The Add events sheet (Phase 7 slice 7a), a modal bottom sheet over the Events screen like the
// Add an organizer sheet. It lists the active events that are not on the Cubemeet yet, in catalog
// order, as a multi-select. Confirm adds every checked event in one call; one bad code refuses the
// whole add (the database rule), and the reason shows above the list. After a successful add the
// sheet closes and the screen reads its list again.
export function AddEventsSheet({
  visible,
  cubemeetId,
  existingCodes,
  onClose,
  onAdded,
}: {
  visible: boolean;
  cubemeetId: string;
  existingCodes: string[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [catalog, setCatalog] = useState<CatalogState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // The catalog loads each time the sheet opens (and again on Try again). State is set inside the
  // promise callback (a lint rule).
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    void fetchCatalog().then((result) => {
      if (cancelled) return;
      setCatalog(result.ok ? { kind: "ready", items: result.items } : { kind: "error" });
    });
    return () => {
      cancelled = true;
    };
  }, [visible, attempt]);

  const available =
    catalog.kind === "ready"
      ? catalog.items.filter((item) => !existingCodes.includes(item.code))
      : [];
  // Only checked events that are still available count (the list may have changed underneath).
  const chosen = selected.filter((code) => available.some((item) => item.code === code));

  function handleClose() {
    if (busy) return;
    setSelected([]);
    setErrorText(null);
    onClose();
  }

  function toggle(code: string) {
    if (busy) return;
    setErrorText(null);
    setSelected((previous) =>
      previous.includes(code) ? previous.filter((item) => item !== code) : [...previous, code],
    );
  }

  function confirm() {
    if (busy || chosen.length === 0) return;
    setErrorText(null);
    setBusy(true);
    void addEvents(cubemeetId, chosen).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setErrorText(result.message);
        return;
      }
      setSelected([]);
      onAdded();
      onClose();
    });
  }

  const confirmLabel =
    chosen.length === 0
      ? "Add events"
      : "Add " + chosen.length + (chosen.length === 1 ? " event" : " events");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(11, 31, 102, 0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close add events"
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
        />
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: CREATE_PAGE_BG,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />
            <View className="flex-row items-center justify-between px-4 pb-3">
              <Text
                accessibilityRole="header"
                className="font-heading-extrabold text-[22px] text-ink"
              >
                Add events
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
              {errorText ? (
                <View
                  accessibilityRole="alert"
                  style={{
                    backgroundColor: ERROR_BOX,
                    borderRadius: 10,
                    borderCurve: "continuous",
                  }}
                  className="mb-3 flex-row items-center gap-3 px-3 py-3"
                >
                  <Ionicons name="alert-circle" size={22} color={ERROR} />
                  <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
                    {errorText}
                  </Text>
                </View>
              ) : null}

              {catalog.kind === "loading" ? (
                <View
                  accessible
                  accessibilityLabel="Loading events"
                  accessibilityState={{ busy: true }}
                  className="my-6 items-center"
                >
                  <ActivityIndicator color={PRIMARY} />
                </View>
              ) : null}
              {catalog.kind === "error" ? (
                <View className="my-4 items-center">
                  <Text className="mb-3 text-center font-body text-base text-gray-600">
                    {"Couldn\u2019t load the events. Check your connection and try again."}
                  </Text>
                  <View className="w-40">
                    <PillButton
                      label="Try again"
                      variant="tonal"
                      icon="refresh"
                      onPress={() => {
                        setCatalog({ kind: "loading" });
                        setAttempt((value) => value + 1);
                      }}
                    />
                  </View>
                </View>
              ) : null}
              {catalog.kind === "ready" && available.length === 0 ? (
                <Text className="my-6 text-center font-body text-base text-gray-600">
                  Every event is already added.
                </Text>
              ) : null}
              {available.length > 0 ? (
                <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
                  {available.map((item, index) => {
                    const checked = chosen.includes(item.code);
                    return (
                      <Pressable
                        key={item.code}
                        accessibilityRole="checkbox"
                        accessibilityLabel={item.name}
                        accessibilityState={{ checked, disabled: busy }}
                        onPress={() => toggle(item.code)}
                        className={
                          "min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:opacity-80" +
                          (index === 0 ? "" : " border-t border-ink/[0.08]")
                        }
                      >
                        <Ionicons
                          name={checked ? "checkbox" : "square-outline"}
                          size={24}
                          color={checked ? PRIMARY : BOX_OFF}
                        />
                        <Text className="flex-1 font-body-medium text-base text-ink">
                          {item.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </ScrollView>

            <View className="px-4 pt-4">
              <PillButton
                label={confirmLabel}
                variant="primary"
                icon="checkmark"
                loading={busy}
                disabled={chosen.length === 0}
                onPress={confirm}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
