import { useLocalSearchParams } from "expo-router";

import { ManageScreen } from "@/features/cubemeets/manage-screen";

// Manage a Cubemeet, for its organizers. The id is in `?id=`. The key makes a different Cubemeet a fresh
// screen.
export default function CubemeetManageRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <ManageScreen key={cubemeetId} cubemeetId={cubemeetId} />;
}
