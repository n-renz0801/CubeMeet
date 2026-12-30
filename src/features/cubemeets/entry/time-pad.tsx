import { Pressable, Text, View } from "react-native";

import { Fill } from "@/components/ui/fill";
import { Icon } from "@/components/ui/icon";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

const KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", ":"],
];
const KEY_NAMES: Record<string, string> = { ".": "Period", ":": "Colon, for minutes" };

// The typed time, the +2 beside it, and the sheet's own number pad: the keyboard of the phone would
// cover the sheet.
export function TimePad({
  attempt,
  time,
  invalid,
  plus2,
  disabled,
  onKey,
  onClear,
  onPlus2,
}: {
  attempt: number;
  // What the keys stand for, empty before the first one.
  time: string;
  invalid: boolean;
  plus2: boolean;
  disabled: boolean;
  onKey: (key: string) => void;
  onClear: () => void;
  onPlus2: () => void;
}) {
  return (
    <>
      <View className="flex-row gap-2">
        <View
          className="h-[76px] flex-1 flex-row items-center gap-1 rounded-card bg-card"
          style={{
            borderWidth: invalid ? 2 : 1.5,
            borderColor: invalid ? colors.error : colors.off,
            paddingLeft: invalid ? 18 : 18.5,
            paddingRight: invalid ? 8 : 8.5,
          }}
        >
          <Text
            accessibilityLabel={
              "Time of attempt " + attempt + ", " + (time === "" ? "empty" : time)
            }
            accessibilityLiveRegion="polite"
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={TABULAR}
            className={"type-time-entry flex-1 " + (time === "" ? "text-off" : "text-ink")}
          >
            {time === "" ? "0.00" : time}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete last digit"
            accessibilityHint="Hold to delete all"
            disabled={disabled}
            onPress={() => onKey("delete")}
            onLongPress={onClear}
            className="h-[46px] w-[46px] items-center justify-center rounded-full active:bg-bone"
          >
            <Icon name="backspace" size={22} color={colors.navy} />
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Plus 2 seconds"
          accessibilityState={{ selected: plus2, disabled }}
          disabled={disabled}
          onPress={() => {
            feel.tick();
            onPlus2();
          }}
          className={
            "h-[76px] w-[76px] items-center justify-center rounded-card bg-bone active:bg-line"
          }
        >
          <Fill on={plus2} color={colors.primary} radius={24} />
          <Text
            maxFontSizeMultiplier={1.3}
            className={"type-heading-section " + (plus2 ? "text-on-primary" : "text-primary")}
          >
            +2
          </Text>
        </Pressable>
      </View>
      {invalid ? (
        <Text accessibilityRole="alert" className="type-label-caption text-error">
          {"That isn\u2019t a valid time."}
        </Text>
      ) : null}
      <View className="gap-2">
        {KEYS.map((row) => (
          <View key={row[0]} className="flex-row gap-2">
            {row.map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={KEY_NAMES[key] ?? key}
                accessibilityState={{ disabled }}
                disabled={disabled}
                onPress={() => onKey(key)}
                className="h-[52px] flex-1 items-center justify-center rounded-tile bg-tint active:bg-line"
              >
                <Text maxFontSizeMultiplier={1.3} className="type-heading-section text-ink">
                  {key}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </>
  );
}
