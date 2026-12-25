import { Text, View } from "react-native";

import { Button } from "./button";

export type MoreState = "idle" | "loading" | "error";

// The end of a paged list: one quiet button, which also offers to try again.
export function LoadMore({ state, onPress }: { state: MoreState; onPress: () => void }) {
  return (
    <View className="mt-4 items-center">
      {state === "error" ? (
        <Text className="mb-2 text-center font-body text-base text-gray-600">
          Couldn&apos;t load more.
        </Text>
      ) : null}
      <View className="min-w-[160px]">
        <Button
          label={state === "error" ? "Try again" : "Load more"}
          variant="tonal"
          loading={state === "loading"}
          onPress={onPress}
        />
      </View>
    </View>
  );
}
