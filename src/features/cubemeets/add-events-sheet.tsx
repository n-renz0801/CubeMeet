import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { FormError } from "@/components/ui/form-error";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock, LoadingBlock, StateBlock } from "@/components/ui/state-block";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import { addEvents, fetchCatalog, type CatalogEvent } from "./events-api";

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
    <Sheet
      visible={visible}
      title="Add events"
      onClose={handleClose}
      footer={
        <Button
          label={
            chosen.length === 0
              ? "Add events"
              : "Add " + chosen.length + (chosen.length === 1 ? " event" : " events")
          }
          loading={busy}
          disabled={chosen.length === 0}
          onPress={confirm}
        />
      }
    >
      {errorText ? (
        <View className="mb-3">
          <FormError message={errorText} />
        </View>
      ) : null}
      {catalog.kind === "loading" ? <LoadingBlock label="Loading events" /> : null}
      {catalog.kind === "error" ? (
        <ErrorBlock
          title={"Couldn\u2019t load the events"}
          onRetry={() => {
            setCatalog({ kind: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      ) : null}
      {catalog.kind === "ready" && available.length === 0 ? (
        <StateBlock line="Every event is already added." />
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
                style={[CARD_SHADOW, { borderColor: checked ? colors.primary : "transparent" }]}
                className={
                  "min-h-[104px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 px-1 py-3 active:opacity-80 " +
                  (checked ? "bg-[#E8EDFC]" : "bg-card")
                }
              >
                <EventIcon
                  code={item.code}
                  size={36}
                  color={checked ? colors.primary : colors.ink}
                  hidden
                />
                <Text className="text-center font-body-medium text-sm text-ink">{item.name}</Text>
                {checked ? (
                  <View className="absolute right-1.5 top-1.5">
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  </View>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}
