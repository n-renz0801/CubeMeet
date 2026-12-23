import { router } from "expo-router";
import { useEffect } from "react";

import { GradientScreen } from "@/components/ui/gradient-screen";
import { useSession } from "@/features/auth/auth-provider";
import { FeedbackForm } from "@/features/feedback/feedback-form";

export default function FeedbackScreen() {
  const { session, isLoading } = useSession();
  const signedOut = !isLoading && !session;

  // Opened on its own without a session. When Settings is underneath, it closes the screens.
  useEffect(() => {
    if (signedOut && !router.canDismiss()) router.replace("/profile");
  }, [signedOut]);

  if (isLoading || !session) return null;

  return (
    <GradientScreen title="Send feedback">
      <FeedbackForm userId={session.user.id} />
    </GradientScreen>
  );
}
