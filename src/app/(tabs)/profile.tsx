import { useSession } from "@/features/auth/auth-provider";
import { OwnProfile } from "@/features/profile/own-profile";
import { VisitorProfile } from "@/features/profile/visitor-profile";

// The key makes another account a fresh screen.
export default function ProfileScreen() {
  const { session, isLoading } = useSession();
  if (session) return <OwnProfile key={session.user.id} userId={session.user.id} />;
  return <VisitorProfile loading={isLoading} />;
}
