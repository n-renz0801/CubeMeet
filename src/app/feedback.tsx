import { useRequireSession } from "@/features/auth/use-require-session";
import { FeedbackForm } from "@/features/feedback/feedback-form";

export default function FeedbackRoute() {
  const userId = useRequireSession();
  return userId ? <FeedbackForm userId={userId} /> : null;
}
