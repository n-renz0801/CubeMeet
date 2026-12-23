import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import { EventIcon } from "./event-icon";
import { addEvents, fetchCatalog, type CatalogEvent } from "./events-api";
import { BottomSheet } from "./rounds-parts";

// Plain color strings (icons and styles need them).
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
const ERROR_BOX = "#FDECEC";
const INK = "#151A24";

type CatalogState =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; items: CatalogEvent[] };

// The Add events sheet: a grid of the active events that are not chosen yet, in catalog order, as
// a multi-select. With `cubemeetId` the confirm button adds them in one call (one bad code refuses
// the whole add). With `onPick` the choices are handed back and nothing is written (create flow).
export function AddEventsSheet({
  visible,
  cubemeetId,
  existingCodes,
  onClose,
  onAdded,
  onPick,
}: {
  visible: boolean;
  cubemeetId?: string;
  existingCodes: string[];
  onClose: () => void;
  onAdded?: () => void;
  onPick?: (items: CatalogEvent[]) => void;
}) {
  const [catalog, setCatalog] = useState<CatalogState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // The catalog loads each time the sheet opens (and again on Try again).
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
  // Only checked events that are still available count.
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
    if (onPick) {
      onPick(available.filter((item) => chosen.includes(item.code)));
      setSelected([]);
      onClose();
      return;
    }
    if (!cubemeetId) return;
    setErrorText(null);
    setBusy(true);
    void addEvents(cubemeetId, chosen).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setErrorText(result.message);
        return;
      }
      setSelected([]);
      onAdded?.();
      onClose();
    });
  }

  return (
    <BottomSheet
      visible={visible}
      title="Add events"
      closeLabel="Close add events"
      onClose={handleClose}
      footer={
        <PillButton
          label={
            chosen.length === 0
              ? "Add events"
              : "Add " + chosen.length + (chosen.length === 1 ? " event" : " events")
          }
          variant="primary"
          icon="checkmark"
          loading={busy}
          disabled={chosen.length === 0}
          onPress={confirm}
        />
      }
    >
      {errorText ? (
        <View
          accessibilityRole="alert"
          style={{ backgroundColor: ERROR_BOX, borderRadius: 10, borderCurve: "continuous" }}
          className="mb-3 flex-row items-center gap-3 px-3 py-3"
        >
          <Ionicons name="alert-circle" size={22} color={ERROR} />
          <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">
            {errorText}
          </Text>
        </View>
      ) : null}

      {catalog.kind === "loading" ? (
        <View accessible accessibilityLabel="Loading events" className="my-6 items-center">
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : null}
      {catalog.kind === "error" ? (
        <View className="my-4 gap-3">
          <Text className="text-center font-body text-base text-gray-600">
            {"Couldn\u2019t load the events. Check your connection and try again."}
          </Text>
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
      ) : null}
      {catalog.kind === "ready" && available.length === 0 ? (
        <Text className="my-6 text-center font-body text-base text-gray-600">
          Every event is already added.
        </Text>
      ) : null}

      <View className="-mx-1 flex-row flex-wrap">
        {available.map((item) => {
          const checked = chosen.includes(item.code);
          return (
            <View key={item.code} className="w-1/3 p-1">
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={item.name}
                accessibilityState={{ checked, disabled: busy }}
                onPress={() => toggle(item.code)}
                style={[CARD_SHADOW, { borderColor: checked ? PRIMARY : "transparent" }]}
                className={
                  "min-h-[104px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 px-1 py-3 active:opacity-80 " +
                  (checked ? "bg-[#E8EDFC]" : "bg-card")
                }
              >
                <EventIcon code={item.code} size={36} color={checked ? PRIMARY : INK} hidden />
                <Text className="text-center font-body-medium text-sm text-ink">{item.name}</Text>
                {checked ? (
                  <View className="absolute right-1.5 top-1.5">
                    <Ionicons name="checkmark-circle" size={20} color={PRIMARY} />
                  </View>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </BottomSheet>
  );
}
