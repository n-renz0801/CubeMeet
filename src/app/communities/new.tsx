import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityForm } from "@/features/communities/community-form";

export default function NewCommunityRoute() {
  // Creating a community needs a logged-in person.
  return useRequireSession() ? <CommunityForm /> : null;
}
