import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";

import { ActionMenu, MenuButton } from "@/components/ui/action-menu";
import { AnswerButtons } from "@/components/ui/answer-buttons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { PersonRow as PersonLine, type RowPerson } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import type { ScreenList } from "@/components/ui/screen";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";

import type { CommunityDetail } from "./community-detail-api";
import { loadPendingInvitations, withdrawCommunityInvitation } from "./community-invitations-api";
import {
  removeCommunityMember,
  respondToJoinRequest,
  type MembershipResult,
} from "./community-membership-api";
import {
  loadCommunityPeople,
  type CommunityPeopleData,
  type PersonRow,
} from "./community-people-api";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; people: CommunityPeopleData; invited: PersonRow[] };

// The owner action that is running, and on whom. While one runs, every control is disabled.
type BusyAction = { userId: string; kind: "accept" | "decline" | "withdraw" };

// A tap on a member opens that person's profile.
function openProfile(userId: string) {
  router.push({ pathname: "/users/[id]", params: { id: userId } });
}

function toRowPerson(person: PersonRow): RowPerson {
  return {
    id: person.userId,
    name: person.displayName,
    username: person.username,
    avatarPath: person.avatarPath,
  };
}

// The people of a community: `above` holds the join requests and the invitations (owner only) and
// the heading of the members, `list` the members as the long list of the `Screen`, `dialogs` the
// menu and the question before a removal.
export function useCommunityPeople({
  communityId,
  detail,
  reloadKey,
  onChanged,
}: {
  communityId: string;
  // Null until the community is loaded.
  detail: CommunityDetail | null;
  // Changes when the screen reloads (for example after coming back from the edit form).
  reloadKey: number;
  // Called after an owner action worked: the screen reloads, so the header's member count and the
  // groups show the new state.
  onChanged: () => void;
}): { above: ReactNode; list?: ScreenList<PersonRow>; dialogs: ReactNode } {
  const ready = detail !== null;
  const ownerId = detail?.ownerId ?? null;
  const isOwner = detail?.relation === "owner";
  const memberCount = detail?.memberCount ?? 0;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  // The member whose "..." was tapped. They stay set while the menu slides away.
  const [menuFor, setMenuFor] = useState<PersonRow | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState<BusyAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    // Only the owner can read the invitations, so everyone else skips that query.
    const noInvitations = Promise.resolve({ ok: true as const, invited: [] as PersonRow[] });
    Promise.all([
      loadCommunityPeople(communityId),
      isOwner ? loadPendingInvitations(communityId) : noInvitations,
    ]).then(([result, invitations]) => {
      if (cancelled) return;
      setState((previous) => {
        if (result.ok && invitations.ok) {
          return { status: "ready", people: result.people, invited: invitations.invited };
        }
        // A failed quiet reload keeps the groups that are already on screen.
        return previous.status === "ready" ? previous : { status: "error" };
      });
      // A finished reload ends a running action: the row has moved or gone.
      setBusy(null);
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, ready, isOwner, reloadKey, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  // After a success the busy state stays on until the reload finishes (see the effect above).
  async function perform(action: BusyAction, run: () => Promise<MembershipResult>) {
    setActionError(null);
    setBusy(action);
    const result = await run();
    if (result.ok) {
      onChanged();
      return;
    }
    setBusy(null);
    setActionError(result.message);
  }

  const remove = useConfirmAction<PersonRow>(
    (person) => removeCommunityMember(communityId, person.userId),
    onChanged,
  );

  const heading = <SectionHeading title="Members" count={memberCount} icon="people" />;
  if (state.status === "loading") {
    return {
      above: (
        <View>
          {heading}
          <RowSkeleton label="Loading members" />
        </View>
      ),
      dialogs: null,
    };
  }
  if (state.status === "error") {
    return {
      above: (
        <View>
          {heading}
          <ErrorBlock title={"Couldn\u2019t load members"} onRetry={retry} />
        </View>
      ),
      dialogs: null,
    };
  }

  const { requests, members } = state.people;
  const invited = state.invited;
  const anyBusy = busy !== null;

  const above = (
    <View className="gap-6">
      {actionError ? <FormError message={actionError} /> : null}

      {requests.length > 0 ? (
        <View>
          <SectionHeading title="Join requests" count={requests.length} icon="person-add" />
          <Card>
            {requests.map((person, index) => {
              const kind = busy?.userId === person.userId ? busy.kind : null;
              const answer = (accept: boolean) =>
                void perform({ userId: person.userId, kind: accept ? "accept" : "decline" }, () =>
                  respondToJoinRequest(communityId, person.userId, accept),
                );
              return (
                <PersonLine
                  key={person.userId}
                  person={toRowPerson(person)}
                  isFirst={index === 0}
                  right={
                    isOwner ? (
                      <AnswerButtons
                        acceptLabel={"Approve request from " + person.displayName}
                        declineLabel={"Decline request from " + person.displayName}
                        busy={kind === "withdraw" ? null : kind}
                        locked={anyBusy}
                        onAccept={() => answer(true)}
                        onDecline={() => answer(false)}
                      />
                    ) : null
                  }
                />
              );
            })}
          </Card>
        </View>
      ) : null}

      {invited.length > 0 ? (
        <View>
          <SectionHeading title="Invited" count={invited.length} icon="send" />
          <Card>
            {invited.map((person, index) => {
              const withdrawing = busy?.userId === person.userId && busy.kind === "withdraw";
              return (
                <PersonLine
                  key={person.userId}
                  person={toRowPerson(person)}
                  isFirst={index === 0}
                  right={
                    <Button
                      label="Withdraw"
                      variant="tonal"
                      accessibilityLabel={"Withdraw the invitation to " + person.displayName}
                      loading={withdrawing}
                      disabled={anyBusy && !withdrawing}
                      onPress={() =>
                        void perform({ userId: person.userId, kind: "withdraw" }, () =>
                          withdrawCommunityInvitation(communityId, person.userId),
                        )
                      }
                    />
                  }
                />
              );
            })}
          </Card>
        </View>
      ) : null}

      {heading}
    </View>
  );

  const list: ScreenList<PersonRow> = {
    // The owner first, then everyone else in the order they joined.
    items: [
      ...members.filter((person) => person.userId === ownerId),
      ...members.filter((person) => person.userId !== ownerId),
    ],
    keyOf: (person) => person.userId,
    row: (person) => (
      <PersonLine
        person={toRowPerson(person)}
        isFirst={false}
        tag={person.userId === ownerId ? "Owner" : undefined}
        right={
          isOwner && person.userId !== ownerId ? (
            <MenuButton
              label={"More options for " + person.displayName}
              onPress={() => {
                setActionError(null);
                setMenuFor(person);
                setMenuOpen(true);
              }}
            />
          ) : null
        }
        onPress={() => openProfile(person.userId)}
      />
    ),
  };

  const dialogs = (
    <>
      <ActionMenu
        visible={menuOpen}
        title={menuFor?.displayName ?? ""}
        onClose={() => setMenuOpen(false)}
        items={[
          {
            label: "Remove from community",
            icon: "person-remove",
            danger: true,
            onPress: () => menuFor && remove.ask(menuFor),
          },
        ]}
      />
      <ConfirmDialog
        {...remove.dialog}
        title={"Remove " + (remove.target?.displayName ?? "") + " from this community?"}
        message="They will no longer be a member."
        confirmLabel="Remove"
      />
    </>
  );

  return { above, list, dialogs };
}
