import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { Fill } from "@/components/ui/fill";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Stepper } from "@/components/ui/stepper";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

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
  // Equal parts would cut "Average of 5" on a very small phone or in large text.
  const { width, fontScale } = useWindowDimensions();
  const even = width >= 350 && fontScale <= 1.15;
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
                onPress={() => {
                  if (!on) feel.tick();
                  onChange(code);
                }}
                style={even ? { flex: 1 } : { flexGrow: 1, flexShrink: 1 }}
                className="min-h-[46px] items-center justify-center rounded-chip bg-tint px-1 active:bg-line"
              >
                <Fill on={on} color={colors.primary} radius={16} />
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
        <Stepper
          text={"Top " + amount + (method === "top_percent" ? "%" : "")}
          lessLabel="Fewer"
          moreLabel="More"
          canLess={!disabled && amount > limits.min}
          canMore={!disabled && amount < limits.max}
          onLess={() => onChange({ method, value: Math.max(limits.min, amount - limits.step) })}
          onMore={() => onChange({ method, value: Math.min(limits.max, amount + limits.step) })}
        />
      ) : null}
    </View>
  );
}
