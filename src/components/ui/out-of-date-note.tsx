import { View } from "react-native";

import { Note } from "@/components/ui/note";

// The last refresh failed and the screen still shows what it had.
export function OutOfDateNote() {
  return (
    <View className="w-full max-w-[640px] self-center px-5 py-2">
      <Note icon="offline" text={"Couldn\u2019t refresh. This may be out of date."} />
    </View>
  );
}
