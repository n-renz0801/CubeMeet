import { View } from "react-native";

export const CREATE_STEPS = ["Details", "Events", "Review"] as const;

// Where you are while making a Cubemeet: one bar for each step. It is not tappable, the flow moves
// with Next and Back.
export function CreateStepIndicator({ current }: { current: number }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={
        "Step " + (current + 1) + " of " + CREATE_STEPS.length + ", " + CREATE_STEPS[current]
      }
      accessibilityValue={{ min: 1, max: CREATE_STEPS.length, now: current + 1 }}
      className="flex-row gap-1.5"
    >
      {CREATE_STEPS.map((step, index) => (
        <View
          key={step}
          className={"h-1.5 flex-1 rounded-full " + (index <= current ? "bg-primary" : "bg-bone")}
        />
      ))}
    </View>
  );
}
