import { router } from "expo-router";
import { useCallback, useState, type ReactElement } from "react";
import { View } from "react-native";

import { AnswerButtons } from "@/components/ui/answer-buttons";
import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { feel } from "@/lib/feel";
import type { RowPerson } from "@/types/person";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock, NoMatches, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { usePageLoad } from "@/features/cubemeets/page-load";

import { withdrawCommunityInvitation } from "./community-invitations-api";
import { removeCommunityMember, respondToJoinRequest } from "./community-membership-api";
import { fetchCommunityPeople } from "./community-people-api";
import { InvitePeopleSheet } from "./invite-people-sheet";

type Answer = { id: string; kind: "accept" | "decline" };
type Removal = { person: RowPerson; invited: boolean };

// Everyone in a community; a row opens the profile. The owner also answers the people who want to join,
// invites, takes invitations back and removes members. `invite` opens the sheet with the page.
export function CommunityMembersScreen({
  communityId,
  userId,
  invite,
}: {
  communityId: string;
  userId: string;
  invite: boolean;
}) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchCommunityPeople(communityId, userId), [communityId, userId]),
  );
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);
  const [query, setQuery] = useState("");
  const [inviting, setInviting] = useState(invite);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const remove = useConfirmAction<Removal>(
    ({ person, invited }) =>
      invited
        ? withdrawCommunityInvitation(communityId, person.id)
        : removeCommunityMember(communityId, person.id),
    () => void refresh(),
  );
  const back = () => goBackOr({ pathname: "/communities/[id]", params: { id: communityId } });

  if (state.kind !== "ready") {
    return (
      <Page toolbar={<Toolbar title="Members" onBack={back} />}>
        {state.kind === "loading" ? <LoadingRows label="Loading the members" /> : null}
        {state.kind === "error" ? (
          <ErrorBlock title={"Couldn\u2019t load the members"} onRetry={retry} />
        ) : null}
        {state.kind === "notFound" ? (
          <NotAvailable
            onBack={() => router.dismissTo("/communities")}
            backLabel="Back to Communities"
          />
        ) : null}
      </Page>
    );
  }

  const { isOwner, ownerId, requests, invited, members } = state;

  // The buttons stay busy until the list is read again, so the row goes away under them.
  async function respond(person: RowPerson, kind: Answer["kind"]) {
    if (answer !== null) return;
    setProblem(null);
    setAnswer({ id: person.id, kind });
    const result = await respondToJoinRequest(communityId, person.id, kind === "accept");
    if (result.ok) {
      feel.done();
      await refresh();
    } else {
      setProblem(result.message);
      void refresh();
    }
    setAnswer(null);
  }

  const personRow = (
    person: RowPerson,
    last: boolean,
    { value, right }: { value?: string; right?: ReactElement } = {},
  ) => (
    <ListRow
      key={person.id}
      title={person.name}
      detail={"@" + person.username}
      picture={<Avatar name={person.name} path={person.avatarPath} size={44} />}
      value={value}
      right={right}
      arrow={false}
      last={last}
      onPress={() => router.push({ pathname: "/users/[id]", params: { id: person.id } })}
    />
  );

  const term = query.trim().toLowerCase().replace(/^@/, "");
  const shown = members.filter(
    ({ name, username }) => name.toLowerCase().includes(term) || username.includes(term),
  );
  const leaving = remove.target;

  return (
    <Page
      arrives="afterLoading"
      toolbar={
        <Toolbar
          title="Members"
          onBack={back}
          right={
            isOwner ? (
              <RoundButton
                icon="addperson"
                label="Invite people"
                onPress={() => setInviting(true)}
              />
            ) : undefined
          }
        />
      }
      outOfDate={outOfDate}
      {...pull}
      list={{
        items: shown,
        keyOf: (person) => person.id,
        row: (person, index) => (
          <View className="px-5">
            {personRow(person, index === shown.length - 1, {
              value: person.id === ownerId ? "Owner" : undefined,
              right:
                isOwner && person.id !== ownerId ? (
                  <RoundButton
                    icon="minus"
                    size={44}
                    label={"Remove " + person.name}
                    onPress={() => remove.ask({ person, invited: false })}
                  />
                ) : undefined,
            })}
          </View>
        ),
      }}
    >
      <View className="gap-[26px]">
        {problem !== null ? <Note kind="problem" text={problem} /> : null}
        {requests.length > 0 ? (
          <View>
            <SectionHeading title="Want to join" />
            {requests.map((person, index) =>
              personRow(person, index === requests.length - 1, {
                right: isOwner ? (
                  <AnswerButtons
                    acceptLabel={"Let " + person.name + " in"}
                    declineLabel={"Decline " + person.name}
                    busy={answer?.id === person.id ? answer.kind : null}
                    locked={answer !== null}
                    onAccept={() => void respond(person, "accept")}
                    onDecline={() => void respond(person, "decline")}
                  />
                ) : undefined,
              }),
            )}
          </View>
        ) : null}
        {invited.length > 0 ? (
          <View>
            <SectionHeading title="Invited" />
            {invited.map((person, index) =>
              personRow(person, index === invited.length - 1, {
                right: (
                  <RoundButton
                    icon="minus"
                    size={44}
                    label={"Withdraw the invitation to " + person.name}
                    onPress={() => remove.ask({ person, invited: true })}
                  />
                ),
              }),
            )}
          </View>
        ) : null}
        <View className="mb-2.5">
          <SectionHeading title="Members" />
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={
              members.length < 2 ? "Search members" : "Search " + members.length + " members"
            }
          />
        </View>
      </View>
      {shown.length === 0 ? <NoMatches /> : null}

      <Presence>
        {inviting && isOwner ? (
          <InvitePeopleSheet
            communityId={communityId}
            myId={userId}
            people={state}
            onClose={() => setInviting(false)}
            onChanged={refresh}
          />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...remove.dialog}
        title={
          leaving?.invited
            ? "Withdraw the invitation?"
            : "Remove " + (leaving?.person.name ?? "") + "?"
        }
        message={
          leaving?.invited
            ? leaving.person.name + " can no longer accept it."
            : state.membershipType === "open"
              ? "They can join again any time."
              : state.membershipType === "private"
                ? "To come back, they need the link."
                : "To come back, they ask to join again."
        }
        confirmLabel={leaving?.invited ? "Withdraw" : "Remove"}
      />
    </Page>
  );
}
