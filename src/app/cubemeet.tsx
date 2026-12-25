import { useLocalSearchParams } from "expo-router";

import { CubemeetScreen } from "@/features/cubemeets/cubemeet-screen";

// The page of one Cubemeet. Its id is in `?id=`; `?created=1` comes from the create flow. The key
// makes a different Cubemeet a fresh screen.
export default function CubemeetRoute() {
  const { id, created } = useLocalSearchParams<{ id?: string; created?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <CubemeetScreen key={cubemeetId} cubemeetId={cubemeetId} justCreated={created === "1"} />;
}
