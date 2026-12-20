import { useLocalSearchParams } from "expo-router";

import { EventsScreen } from "@/features/cubemeets/events-screen";

// The Events screen of a Cubemeet. The Cubemeet id is in `?id=` (query parameter, no bracket
// file). The key makes a different Cubemeet a fresh screen.
export default function CubemeetEventsRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <EventsScreen key={cubemeetId} cubemeetId={cubemeetId} />;
}
