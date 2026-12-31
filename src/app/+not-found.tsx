import { router } from "expo-router";
import { useSyncExternalStore } from "react";
import { View } from "react-native";

import { Page } from "@/components/ui/page";
import { StateBlock } from "@/components/ui/state-block";

const never = () => () => undefined;

// An address that leads nowhere. The host also sends this page, made at export, when someone reloads
// `/users/<id>` or `/communities/<id>`; the app then draws the right page over it. So it stays empty
// until it runs in the browser.
export default function NotFoundRoute() {
  const running = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  if (!running) return <View className="flex-1 bg-card" />;

  return (
    <Page>
      <StateBlock
        art="search"
        title="Page not found"
        line="Check the address, or go to Home."
        action={{ label: "Home", onPress: () => router.replace("/") }}
      />
    </Page>
  );
}
