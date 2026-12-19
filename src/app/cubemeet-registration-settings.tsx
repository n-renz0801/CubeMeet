import { useLocalSearchParams } from "expo-router";

import { RegistrationSettingsScreen } from "@/features/cubemeets/registration-settings-screen";

// The Registration settings screen of a Cubemeet. The Cubemeet id is in `?id=` (query parameter,
// no bracket file). The key makes a different Cubemeet a fresh screen.
export default function CubemeetRegistrationSettingsRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <RegistrationSettingsScreen key={cubemeetId} cubemeetId={cubemeetId} />;
}
