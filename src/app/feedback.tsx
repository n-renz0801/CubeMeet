import { goBackOr, Screen } from "@/components/ui/screen";
import { useRequireSession } from "@/features/auth/use-require-session";
import { FeedbackForm } from "@/features/feedback/feedback-form";

export default function FeedbackRoute() {
  const userId = useRequireSession();
  if (!userId) return null;

  return (
    <Screen title="Send feedback" onBack={() => goBackOr("/profile")}>
      <FeedbackForm userId={userId} />
    </Screen>
  );
}
