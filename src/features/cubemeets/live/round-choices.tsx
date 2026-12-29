import { Pressable, Text, View } from "react-native";

import { RoundButton } from "@/components/ui/round-button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TABULAR } from "@/theme/tabular";

import {
  QUALIFY_METHODS,
  ROUND_FORMATS,
  type QualifyMethod,
  type QualifyRule,
  type RoundFormat,
} from "../rounds-api";

const LIMITS = {
  top_n: { start: 8, min: 1, max: 999, step: 1 },
  top_percent: { start: 75, min: 5, max: 100, step: 5 },
};

function Heading({ text }: { text: string }) {
  return (
    <Text accessibilityRole="header" className="type-heading-group text-ink">
      {text}
    </Text>
  );
}

// The six solve formats, three beside each other.
export function FormatChoice({
  value,
  disabled = false,
  onChange,
}: {
  value: RoundFormat;
  disabled?: boolean;
  onChange: (format: RoundFormat) => void;
}) {
  return (
    <View className="gap-2">
      <Heading text="Format" />
      {[ROUND_FORMATS.slice(0, 3), ROUND_FORMATS.slice(3)].map((line) => (
        <View key={line[0].code} accessibilityRole="radiogroup" className="flex-row gap-2">
          {line.map(({ code, name }) => {
            const on = code === value;
            return (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityState={{ checked: on, disabled }}
                accessibilityLabel={name}
                disabled={disabled}
                onPress={() => onChange(code)}
                className={
                  "min-h-[46px] flex-1 items-center justify-center rounded-chip px-1 " +
                  (on ? "bg-primary" : "bg-tint active:bg-line")
                }
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={1.3}
                  className={
                    "type-label-control " +
                    (on ? "text-on-primary" : disabled ? "text-off" : "text-neutral")
                  }
                >
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// Who goes on to the next round: everyone with a result, or the first of them.
export function AdvanceChoice({
  value,
  disabled = false,
  onChange,
}: {
  value: QualifyRule;
  disabled?: boolean;
  onChange: (rule: QualifyRule) => void;
}) {
  const { method, value: amount } = value;
  const limits = method === "all" ? null : LIMITS[method];

  function choose(next: QualifyMethod) {
    if (next !== method)
      onChange({ method: next, value: next === "all" ? null : LIMITS[next].start });
  }

  return (
    <View className="gap-2">
      <Heading text="Who advances" />
      <SegmentedControl
        options={QUALIFY_METHODS.map(({ code, name }) => ({ key: code, label: name }))}
        value={method}
        disabled={disabled}
        onChange={choose}
      />
      {limits && amount !== null ? (
        <View className="min-h-[54px] flex-row items-center justify-between rounded-full bg-tint px-[5px]">
          <RoundButton
            icon="minus"
            label="Fewer"
            disabled={disabled || amount <= limits.min}
            onPress={() => onChange({ method, value: Math.max(limits.min, amount - limits.step) })}
          />
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.4}
            style={TABULAR}
            className="type-heading-section text-ink"
          >
            {"Top " + amount + (method === "top_percent" ? "%" : "")}
          </Text>
          <RoundButton
            icon="plus"
            label="More"
            disabled={disabled || amount >= limits.max}
            onPress={() => onChange({ method, value: Math.min(limits.max, amount + limits.step) })}
          />
        </View>
      ) : null}
    </View>
  );
}
