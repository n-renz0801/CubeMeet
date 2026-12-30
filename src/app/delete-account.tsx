import { DeleteAccountScreen } from "@/features/auth/delete-account";
import { useRequireSession } from "@/features/auth/use-require-session";

export default function DeleteAccountRoute() {
  const userId = useRequireSession();
  return userId ? <DeleteAccountScreen userId={userId} /> : null;
}
