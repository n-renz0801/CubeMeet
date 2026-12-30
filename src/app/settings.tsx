import { useRequireSession } from "@/features/auth/use-require-session";
import { SettingsScreen } from "@/features/auth/settings";

export default function SettingsRoute() {
  const userId = useRequireSession();
  // Another account is another screen: nothing of the one before stays.
  return userId ? <SettingsScreen key={userId} userId={userId} /> : null;
}
