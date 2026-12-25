import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { colors } from "@/theme/colors";

const CIRCLE = 32;

// The three creation steps. The indicator is not tappable: the flow moves with Next and Back only.
export const CREATE_STEPS = [
  { key: "details", label: "Details" },
  { key: "events", label: "Events" },
  { key: "review", label: "Review" },
] as const;

// `current` is the index of the active step, 0 to 2.
export function CreateStepIndicator({ current }: { current: number }) {
  const step = CREATE_STEPS[current];
  const spoken = "Step " + (current + 1) + " of " + CREATE_STEPS.length + ", " + step.label;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={spoken}
      accessibilityValue={{ min: 1, max: CREATE_STEPS.length, now: current + 1 }}
      className="flex-row"
    >
      {CREATE_STEPS.map((item, index) => {
        const isActive = index === current;
        const isDone = index < current;
        const isLast = index === CREATE_STEPS.length - 1;
        return (
          <View key={item.key} className="flex-1 items-center">
            {!isLast ? (
              <View
                style={{
                  position: "absolute",
                  top: CIRCLE / 2 - 1,
                  left: "50%",
                  right: "-50%",
                  marginLeft: CIRCLE / 2 + 6,
                  marginRight: CIRCLE / 2 + 6,
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: isDone ? colors.primary : colors.bone,
                }}
              />
            ) : null}
            <View
              style={{
                width: CIRCLE,
                height: CIRCLE,
                borderRadius: CIRCLE / 2,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isActive || isDone ? colors.primary : colors.onPrimary,
                borderWidth: isActive || isDone ? 0 : 1.5,
                borderColor: colors.bone,
              }}
            >
              {isDone ? (
                <Ionicons name="checkmark" size={18} color={colors.onPrimary} />
              ) : (
                <Text
                  className="font-body-semibold text-sm"
                  style={{ color: isActive ? colors.onPrimary : colors.muted }}
                >
                  {index + 1}
                </Text>
              )}
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              className={
                isActive ? "mt-1.5 font-body-semibold text-sm" : "mt-1.5 font-body text-sm"
              }
              style={{ color: isActive ? colors.navy : colors.muted }}
            >
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
