import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { Fill } from "@/components/ui/fill";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";
import { webFit } from "@/theme/web-fit";

import { formatTime } from "../round-results-api";
import type { Solve } from "../solves-api";

// As the list shows it: with the 2 seconds in it and a plus behind it.
export function solveText(solve: Solve): string {
  if (solve.kind !== "time" || solve.cs === null) return solve.kind.toUpperCase();
  return solve.plus2 ? formatTime(solve.cs + 200) + "+" : formatTime(solve.cs);
}

// The attempts of one person side by side. The open one is blue, one without a time is only an outline.
export function AttemptsRow({
  count,
  solves,
  selected,
  disabled,
  onSelect,
}: {
  count: number;
  solves: Solve[];
  selected: number;
  disabled: boolean;
  onSelect: (attempt: number) => void;
}) {
  const { width } = useWindowDimensions();
  return (
    <View accessibilityRole="tablist" className="flex-row justify-center gap-2">
      {Array.from({ length: count }, (_, index) => index + 1).map((number) => {
        const solve = solves.find((item) => item.attempt === number);
        const on = number === selected;
        const text = solve ? solveText(solve) : null;
        return (
          <Pressable
            key={number}
            accessibilityRole="tab"
            accessibilityLabel={"Attempt " + number + ", " + (text ?? "no time yet")}
            accessibilityState={{ selected: on, disabled }}
            disabled={disabled}
            onPress={() => {
              if (!on) feel.tick();
              onSelect(number);
            }}
            className={
              "h-[60px] max-w-[112px] flex-1 items-center justify-center gap-1 rounded-tile px-0.5 " +
              (solve ? "bg-tint active:bg-line" : "border-[1.5px] border-line active:bg-tint")
            }
          >
            <Fill on={on} color={colors.primary} radius={18} edge={solve ? 0 : 1.5} />
            <Text
              maxFontSizeMultiplier={1.2}
              className={
                (text === null ? "type-label-control " : "type-label-caption ") +
                (on ? (text === null ? "text-on-primary" : "text-on-stage") : "text-muted")
              }
            >
              {number}
            </Text>
            {text === null ? null : (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                maxFontSizeMultiplier={1.2}
                style={{ ...TABULAR, ...webFit(text, 14, (width - 32) / count - 12) }}
                className={"type-number-solve-record " + (on ? "text-on-primary" : "text-ink")}
              >
                {text}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
