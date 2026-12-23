import { router } from "expo-router";
import { useEffect } from "react";

import { GradientScreen } from "@/components/ui/gradient-screen";
import { useSession } from "@/features/auth/auth-provider";
import { Settings } from "@/features/auth/settings";

export default function SettingsScreen() {
  const { session, isLoading } = useSession();
  const signedOut = !isLoading && !session;

  // Without a session there is nothing to show. This also runs right after Log out: the
  // screens above the tabs are closed and the Profile tab shows its signed-out view.
  useEffect(() => {
    if (!signedOut) return;
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace("/profile");
    }
  }, [signedOut]);

  if (isLoading || !session) return null;

  return (
    <GradientScreen title="Settings">
      <Settings />
    </GradientScreen>
  );
}
