import { useLocalSearchParams } from "expo-router";

import { RoundsScreen } from "@/features/cubemeets/rounds-screen";

// The Rounds screen of one event of a Cubemeet. The Cubemeet id is in `?id=` and the event code in
// `?event=` (query parameters, no bracket file). The key makes a different Cubemeet or event a
// fresh screen.
export default function CubemeetRoundsRoute() {
  const { id, event } = useLocalSearchParams<{ id?: string; event?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";
  const eventCode = typeof event === "string" ? event : "";

  return (
    <RoundsScreen
      key={cubemeetId + ":" + eventCode}
      cubemeetId={cubemeetId}
      eventCode={eventCode}
    />
  );
}
