import { router } from "expo-router";
import type { ComponentProps } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { StateBlock } from "@/components/ui/state-block";

type StateBlockProps = ComponentProps<typeof StateBlock>;

// What a signed-out person sees on a screen that needs an account.
export function LogInPrompt({
  art = "first",
  title,
  line,
}: Pick<StateBlockProps, "art" | "title" | "line">) {
  return (
    <StateBlock art={art} title={title} line={line}>
      <View className="mt-4 min-w-[160px]">
        <Button label="Log in" onPress={() => router.push("/login")} />
      </View>
    </StateBlock>
  );
}
