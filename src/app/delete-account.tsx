import { goBackOr, Screen } from "@/components/ui/screen";
import { DeleteAccount } from "@/features/auth/delete-account";
import { useRequireSession } from "@/features/auth/use-require-session";

export default function DeleteAccountRoute() {
  const userId = useRequireSession();
  if (!userId) return null;

  return (
    <Screen title="Delete account" onBack={() => goBackOr("/profile")}>
      <DeleteAccount />
    </Screen>
  );
}
