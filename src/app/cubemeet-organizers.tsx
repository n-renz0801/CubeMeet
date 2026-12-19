import { useLocalSearchParams } from "expo-router";

import { OrganizersScreen } from "@/features/cubemeets/organizers-screen";

// The Organizers screen of a Cubemeet. The Cubemeet id is in `?id=` (query parameter, no
// bracket file). The key makes a different Cubemeet a fresh screen.
export default function CubemeetOrganizersRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <OrganizersScreen key={cubemeetId} cubemeetId={cubemeetId} />;
}
