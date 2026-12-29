import { useLocalSearchParams } from "expo-router";

import { ScramblesScreen } from "@/features/cubemeets/scrambles-screen";

// The scrambles of every round of a Cubemeet, for its organizers. The Cubemeet id is in `?id=`
// (query parameter, no bracket file). The key makes a different Cubemeet a fresh screen.
export default function CubemeetScramblesRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <ScramblesScreen key={cubemeetId} cubemeetId={cubemeetId} />;
}
