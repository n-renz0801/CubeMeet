import { Text, View } from "react-native";

export default function NotificationsScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-white px-8">
      <Text className="text-center text-base text-gray-600">You have no notifications yet.</Text>
    </View>
  );
}
