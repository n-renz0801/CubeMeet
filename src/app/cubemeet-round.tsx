import { useLocalSearchParams } from "expo-router";

import { useSession } from "@/features/auth/auth-provider";
import { RoundScreen } from "@/features/cubemeets/round-screen";

// One round of an event and its results: `?id=` is the Cubemeet, `?round=` the round. The key makes
// a different round, or another account, a fresh screen.
export default function CubemeetRoundRoute() {
  const { id, round } = useLocalSearchParams<{ id?: string; round?: string }>();
  const { session } = useSession();
  const cubemeetId = typeof id === "string" ? id : "";
  const roundId = typeof round === "string" ? round : "";

  return (
    <RoundScreen
      key={cubemeetId + ":" + roundId + ":" + (session?.user.id ?? "")}
      cubemeetId={cubemeetId}
      roundId={roundId}
    />
  );
}
