import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/features/auth/auth-provider";
import { LogInPrompt } from "@/features/auth/log-in-prompt";
import { CommunitiesList } from "@/features/communities/communities-list";

export default function CommunitiesScreen() {
  const { session, isLoading } = useSession();
  // A new key rebuilds the screen, so nothing loaded for one account is shown to another.
  if (session) return <CommunitiesList key={session.user.id} userId={session.user.id} />;
  return (
    <Screen title="Communities" large>
      {isLoading ? (
        <RowSkeleton label="Loading communities" />
      ) : (
        <LogInPrompt
          icon="people"
          title="Log in to see communities"
          line="Log in to find communities, join them and start your own."
        />
      )}
    </Screen>
  );
}
