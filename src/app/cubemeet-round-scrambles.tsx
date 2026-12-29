import { useLocalSearchParams } from "expo-router";

import { RoundScramblesScreen } from "@/features/cubemeets/round-scrambles-screen";

// The scrambles of one round: the Cubemeet id is in `?id=`, the round in `&round=`. The key makes a
// different round a fresh screen.
export default function CubemeetRoundScramblesRoute() {
  const { id, round } = useLocalSearchParams<{ id?: string; round?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";
  const roundId = typeof round === "string" ? round : "";

  return <RoundScramblesScreen key={roundId} cubemeetId={cubemeetId} roundId={roundId} />;
}
