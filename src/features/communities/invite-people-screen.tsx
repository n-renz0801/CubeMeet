import { useEffect, useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import type { RowPerson } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { PeoplePicker } from "@/features/friends/people-picker";

import { inviteToCommunity } from "./community-invitations-api";
import { respondToJoinRequest } from "./community-membership-api";
import { loadInviteData, loadInviteSets, type InviteData } from "./invite-people-api";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "ready"; data: InviteData };

type Busy = { id: string; kind: "invite" | "accept" };

// Inviting people to a community, owner only. Each person has Invite, Invited, Member, or Accept
// (for someone who already asked to join).
export function InvitePeopleScreen({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<Busy | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadInviteData(communityId, userId).then((result) => {
      if (cancelled) return;
      if (result.status === "ok") setState({ status: "ready", data: result.data });
      else setState({ status: result.status });
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  // Runs one action. Only one runs at a time. On success the row changes at once; either way the
  // groups are then reloaded quietly, so the row shows how things really stand.
  async function runAction(kind: Busy["kind"], person: RowPerson) {
    if (busy || state.status !== "ready") return;
    setActionError(null);
    setBusy({ id: person.id, kind });
    const result =
      kind === "invite"
        ? await inviteToCommunity(communityId, person.id)
        : await respondToJoinRequest(communityId, person.id, true);
    setBusy(null);
    if (result.ok) {
      setState((previous) => {
        if (previous.status !== "ready") return previous;
        const data = previous.data;
        return {
          status: "ready",
          data:
            kind === "invite"
              ? { ...data, invitedIds: [...data.invitedIds, person.id] }
              : {
                  ...data,
                  memberIds: [...data.memberIds, person.id],
                  requestIds: data.requestIds.filter((id) => id !== person.id),
                },
        };
      });
    } else {
      setActionError(result.message);
    }
    loadInviteSets(communityId).then((reloaded) => {
      if (!reloaded.ok) return;
      setState((previous) =>
        previous.status === "ready"
          ? { status: "ready", data: { ...previous.data, ...reloaded.sets } }
          : previous,
      );
    });
  }

  function tagOf(person: RowPerson, data: InviteData): string | undefined {
    if (data.memberIds.includes(person.id)) return "Member";
    if (data.requestIds.includes(person.id)) return undefined;
    return data.invitedIds.includes(person.id) ? "Invited" : undefined;
  }

  function rightOf(person: RowPerson, data: InviteData): ReactNode {
    if (tagOf(person, data)) return null;
    const requested = data.requestIds.includes(person.id);
    const mine = busy !== null && busy.id === person.id;
    return (
      <Button
        label={requested ? "Accept" : "Invite"}
        variant={requested ? "primary" : "tonal"}
        accessibilityLabel={
          requested
            ? "Accept the join request from " + person.name
            : "Invite " + person.name + " to this community"
        }
        loading={mine}
        disabled={busy !== null && !mine}
        onPress={() => void runAction(requested ? "accept" : "invite", person)}
      />
    );
  }

  let body: ReactNode;
  if (state.status === "loading") {
    body = <RowSkeleton label="Loading people" />;
  } else if (state.status === "error") {
    body = <ErrorBlock onRetry={retry} />;
  } else if (state.status === "not_found") {
    body = (
      <StateBlock
        icon="alert-circle"
        title="Community not found"
        line="It may have been deleted."
      />
    );
  } else if (!state.data.isOwner) {
    body = (
      <StateBlock
        icon="lock-closed"
        title="Only the owner can invite"
        line="Ask the owner of this community to invite people."
      />
    );
  } else {
    const data = state.data;
    body = (
      <View className="gap-5">
        <SearchField
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            setActionError(null);
          }}
          placeholder="Search people"
        />
        {actionError ? <FormError message={actionError} /> : null}
        <PeoplePicker
          query={query}
          friends={data.friends}
          excludeId={userId}
          emptyLine="Search by name to invite anyone."
          tagOf={(person) => tagOf(person, data)}
          renderRight={(person) => rightOf(person, data)}
        />
      </View>
    );
  }

  return (
    <Screen
      title="Invite people"
      onBack={() => goBackOr("/communities")}
      headerContent={
        state.status === "ready" ? (
          <Text numberOfLines={2} className="font-body text-base text-muted">
            {"to " + state.data.communityName}
          </Text>
        ) : null
      }
    >
      {body}
    </Screen>
  );
}
