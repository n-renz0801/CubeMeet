import { View } from "react-native";

import { Card, rowDivider } from "@/components/ui/card";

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

// The shape of a list of ListRows while it loads. Static on purpose: quiet and cheap.
export function LoadingRows({ label, rows = 4 }: { label: string; rows?: number }) {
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

// The same inside a card, for the lists of screens that are not rebuilt yet.
export function RowSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <View accessible accessibilityLabel={label} accessibilityState={{ busy: true }}>
      <Card>
        {Array.from({ length: rows }, (_, index) => (
          <View
            key={index}
            className={
              "min-h-[68px] flex-row items-center gap-3 px-4 py-3" + rowDivider(index === 0)
            }
          >
            <Shape />
          </View>
        ))}
      </Card>
    </View>
  );
}
