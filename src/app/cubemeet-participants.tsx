import { useLocalSearchParams } from "expo-router";

import { ParticipantsScreen } from "@/features/cubemeets/participants-screen";

// The Participants screen of a Cubemeet. The Cubemeet id is in `?id=` (query parameter, no
// bracket file). The key makes a different Cubemeet a fresh screen.
export default function CubemeetParticipantsRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <ParticipantsScreen key={cubemeetId} cubemeetId={cubemeetId} />;
}
