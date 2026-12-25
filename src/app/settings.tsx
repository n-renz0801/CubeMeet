import { goBackOr, Screen } from "@/components/ui/screen";
import { Settings } from "@/features/auth/settings";
import { useRequireSession } from "@/features/auth/use-require-session";

export default function SettingsRoute() {
  const userId = useRequireSession();
  if (!userId) return null;

  return (
    <Screen title="Settings" onBack={() => goBackOr("/profile")}>
      <Settings userId={userId} />
    </Screen>
  );
}
