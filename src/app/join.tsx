import { useLocalSearchParams } from "expo-router";

import { useSession } from "@/features/auth/auth-provider";
import { LinkState, OpenLink, PreviewLink } from "@/features/sharing/link-screens";

// A link to something private: `/join?code=`. The key makes another code or account a fresh screen.
export default function JoinRoute() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { session, isLoading } = useSession();
  const code = typeof params.code === "string" ? params.code.trim() : "";

  if (isLoading) return <LinkState kind="loading" />;
  return session === null ? (
    <PreviewLink key={code} code={code} />
  ) : (
    <OpenLink key={session.user.id + ":" + code} code={code} />
  );
}
