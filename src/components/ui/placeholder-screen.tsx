import { Text, View } from "react-native";

import { ScreenHeader } from "@/components/ui/screen-header";

type PlaceholderScreenProps = {
  title: string;
  description: string;
};

export function PlaceholderScreen({ title, description }: PlaceholderScreenProps) {
  return (
    <View className="flex-1 bg-white">
      <ScreenHeader title={title} />
      <View className="flex-1 items-center justify-center px-8">
        <Text className="text-center text-base text-gray-600">{description}</Text>
      </View>
    </View>
  );
}
