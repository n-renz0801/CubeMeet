import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { QUALIFY_METHODS, type QualifyMethod, type QualifyRule } from "./rounds-api";
import { OptionGroup } from "./rounds-parts";

// "Who advances" in the Add and Edit round sheets (Phase 9): All, Top N or Top %, with a stepper
// for the number (no keyboard, which would cover the sheet).

const PRIMARY = "#2457F5";
const LIMITS = {
  top_n: { start: 8, min: 1, max: 999, step: 1 },
  top_percent: { start: 75, min: 5, max: 100, step: 5 },
};

function StepButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: "add" | "remove";
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={
        "h-12 w-12 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20" +
        (disabled ? " opacity-40" : "")
      }
    >
      <Ionicons name={icon} size={22} color={PRIMARY} />
    </Pressable>
  );
}

export function QualificationPicker({
  value,
  disabled,
  onChange,
}: {
  value: QualifyRule;
  disabled: boolean;
  onChange: (rule: QualifyRule) => void;
}) {
  function choose(method: QualifyMethod) {
    if (method === value.method) return;
    onChange({ method, value: method === "all" ? null : LIMITS[method].start });
  }

  let stepper = null;
  if (value.method !== "all" && value.value !== null) {
    const { min, max, step } = LIMITS[value.method];
    const method = value.method;
    const amount = value.value;
    const shown = method === "top_n" ? "Top " + amount : "Top " + amount + "%";
    stepper = (
      <View
        style={CARD_SHADOW}
        className="mt-2 flex-row items-center justify-between rounded-2xl bg-card px-4 py-2"
      >
        <StepButton
          icon="remove"
          label="Fewer"
          disabled={disabled || amount <= min}
          onPress={() => onChange({ method, value: Math.max(min, amount - step) })}
        />
        <Text accessibilityLiveRegion="polite" className="font-heading-extrabold text-lg text-ink">
          {shown}
        </Text>
        <StepButton
          icon="add"
          label="More"
          disabled={disabled || amount >= max}
          onPress={() => onChange({ method, value: Math.min(max, amount + step) })}
        />
      </View>
    );
  }

  return (
    <View className="mb-4">
      <OptionGroup
        icon="trending-up"
        title="Who advances"
        options={QUALIFY_METHODS}
        value={value.method}
        disabled={disabled}
        onChange={choose}
      />
      <View className="-mt-4">{stepper}</View>
      <Text className="mt-2 px-1 font-body text-sm text-gray-600">
        Only people with a result can advance.
      </Text>
    </View>
  );
}
