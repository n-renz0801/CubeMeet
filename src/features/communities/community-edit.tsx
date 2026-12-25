import { useEffect, useState } from "react";

import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, LoadingBlock, StateBlock } from "@/components/ui/state-block";

import { loadCommunityDetail, type CommunityDetail } from "./community-detail-api";
import { CommunityForm } from "./community-form";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "not_owner" }
  | { status: "ready"; detail: CommunityDetail };

// Edit community: loads it, checks that the person owns it, and shows the form with the current
// values. The database checks ownership again when the person saves.
export function EditCommunity({ communityId, userId }: { communityId: string; userId: string }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void loadCommunityDetail(communityId, userId).then((result) => {
      if (cancelled) return;
      if (result.status !== "ok") setState({ status: result.status });
      else if (result.detail.relation !== "owner") setState({ status: "not_owner" });
      else setState({ status: "ready", detail: result.detail });
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  if (state.status === "ready") return <CommunityForm community={state.detail} />;

  return (
    <Screen
      title="Edit community"
      onBack={() => goBackOr({ pathname: "/communities/[id]", params: { id: communityId } })}
    >
      {state.status === "loading" ? (
        <LoadingBlock label="Loading community" />
      ) : state.status === "error" ? (
        <ErrorBlock
          onRetry={() => {
            setState({ status: "loading" });
            setAttempt((n) => n + 1);
          }}
        />
      ) : state.status === "not_found" ? (
        <StateBlock
          icon="alert-circle"
          title="Community not found"
          line="It may have been deleted. Go back to the list to find another one."
        />
      ) : (
        <StateBlock
          icon="lock-closed"
          title="Only the owner can edit"
          line="You can see this community, but only its owner can change it."
        />
      )}
    </Screen>
  );
}
