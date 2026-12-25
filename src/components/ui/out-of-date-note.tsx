import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { colors } from "@/theme/colors";

// One quiet line under the header: the last refresh failed and the screen still shows what it had.
export function OutOfDateNote() {
  return (
    <View accessibilityLiveRegion="polite" className="border-b border-line bg-surface">
      <View className="w-full max-w-[560px] flex-row items-center gap-2 self-center px-4 py-2">
        <Ionicons name="cloud-offline" size={16} color={colors.muted} />
        <Text className="flex-1 font-body text-sm text-muted">
          {"Couldn\u2019t refresh. This may be out of date."}
        </Text>
      </View>
    </View>
  );
}
