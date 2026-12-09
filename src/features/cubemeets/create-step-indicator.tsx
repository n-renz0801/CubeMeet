import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

// Same values as the `primary` token and the header navy (icons need plain color strings).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
// Dimmed steps: gray text about 5.7 to 1 on the pale part of the header, a pale blue outline.
const DIM_TEXT = "#475066";
const DIM_BORDER = "#C3D2F5";

const CIRCLE = 32;

// The four creation steps of the PRD. Events and Rounds are built in Phase 7, so in Phase 5 they
// are "later" placeholders. The indicator is not tappable: the flow moves with Next and Back only
// (Claude's design choice, session 43, not yet confirmed by the owner).
export const CREATE_STEPS = [
  { key: "details", label: "Basic details", later: false },
  { key: "events", label: "Events", later: true },
  { key: "rounds", label: "Rounds", later: true },
  { key: "review", label: "Review", later: false },
] as const;

// `current` is the index of the active step, 0 to 3.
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
                  backgroundColor: isDone ? PRIMARY : DIM_BORDER,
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
                backgroundColor: isActive || isDone ? PRIMARY : "#FFFFFF",
                borderWidth: isActive || isDone ? 0 : 1.5,
                borderColor: DIM_BORDER,
              }}
            >
              {isDone ? (
                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              ) : (
                <Text
                  className="font-body-semibold text-sm"
                  style={{ color: isActive ? "#FFFFFF" : DIM_TEXT }}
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
              style={{ color: isActive ? NAVY : DIM_TEXT }}
            >
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
