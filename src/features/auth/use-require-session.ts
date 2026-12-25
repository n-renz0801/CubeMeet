import { router } from "expo-router";
import { useEffect } from "react";

import { useSession } from "./auth-provider";

// For routes that need an account. Returns the signed-in person's id, or null while the session
// loads or when there is none; without one it leaves the screen, because the reads need a
// logged-in user.
export function useRequireSession(): string | null {
  const { session, isLoading } = useSession();
  const signedOut = !isLoading && !session;

  useEffect(() => {
    if (!signedOut) return;
    if (router.canDismiss()) router.dismissAll();
    else router.replace("/profile");
  }, [signedOut]);

  return session?.user.id ?? null;
}
