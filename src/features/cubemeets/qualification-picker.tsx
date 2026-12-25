import { Text, View } from "react-native";

import { OptionGroup, Stepper } from "./option-group";
import { QUALIFY_METHODS, type QualifyMethod, type QualifyRule } from "./rounds-api";

const LIMITS = {
  top_n: { start: 8, min: 1, max: 999, step: 1 },
  top_percent: { start: 75, min: 5, max: 100, step: 5 },
};

// "Who advances" in the round sheets (Phase 9): All, Top N or Top %, with a stepper for the number.
export function QualificationPicker({
  value,
  disabled,
  onChange,
}: {
  value: QualifyRule;
  disabled: boolean;
  onChange: (rule: QualifyRule) => void;
}) {
  const { method, value: amount } = value;

  function choose(next: QualifyMethod) {
    if (next === method) return;
    onChange({ method: next, value: next === "all" ? null : LIMITS[next].start });
  }

  return (
    <View className="gap-2">
      <OptionGroup
        icon="trending-up"
        title="Who advances"
        options={QUALIFY_METHODS}
        value={method}
        disabled={disabled}
        onChange={choose}
      />
      {method !== "all" && amount !== null ? (
        <Stepper
          text={"Top " + amount + (method === "top_percent" ? "%" : "")}
          value={amount}
          min={LIMITS[method].min}
          max={LIMITS[method].max}
          step={LIMITS[method].step}
          lessLabel="Fewer"
          moreLabel="More"
          disabled={disabled}
          onChange={(next) => onChange({ method, value: next })}
        />
      ) : null}
      <Text className="px-1 font-body text-sm text-gray-600">
        Only people with a result can advance.
      </Text>
    </View>
  );
}
