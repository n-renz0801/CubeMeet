import { View } from "react-native";

import { useCountAsLoading } from "@/components/ui/arrive";

function Shape() {
  return (
    <>
      <View className="h-11 w-11 rounded-full bg-bone" />
      <View className="flex-1 gap-2.5">
        <View className="h-3.5 w-[148px] rounded-full bg-bone" />
        <View className="h-3 w-24 rounded-full bg-tint" />
      </View>
    </>
  );
}

// The shape of a list of ListRows while it loads. Static on purpose: quiet and cheap. What
// takes its place fades in (`Arrive`, and the rows of a Page `list` by themselves).
export function LoadingRows({ label, rows = 4 }: { label: string; rows?: number }) {
  useCountAsLoading();
  return (
    <View accessible accessibilityLabel={label} accessibilityState={{ busy: true }}>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} className="h-[68px] flex-row items-center gap-3.5">
          <Shape />
        </View>
      ))}
    </View>
  );
}
