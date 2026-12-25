import { View } from "react-native";

import { colors } from "@/theme/colors";

import { Card, rowDivider } from "./card";

// The loading shape of a card with rows (people, events). Static on purpose: quiet and cheap.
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
            <View
              style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: colors.bone }}
            />
            <View className="flex-1 gap-2">
              <View
                style={{ width: "55%", height: 14, borderRadius: 6, backgroundColor: colors.bone }}
              />
              <View
                style={{ width: "35%", height: 12, borderRadius: 6, backgroundColor: colors.bone }}
              />
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
}
