import { router } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { feel } from "@/lib/feel";
import type { RowPerson } from "@/types/person";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, NotAvailable, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { usePageLoad, type PageLoad } from "@/features/cubemeets/page-load";
import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";
import { PeoplePicker } from "@/features/friends/people-picker";

import { fetchCommunityPeople } from "./community-people-api";
import {
  loadPendingTransfer,
  withdrawOwnershipTransfer,
  type PendingTransfer,
} from "./community-transfers-api";
import { HandOverSheet } from "./hand-over-sheet";

// Rows drawn at once; typing finds the others.
const MOST_MEMBERS = 50;

type HandOver = {
  isOwner: boolean;
  // Everyone in it except the owner.
  members: RowPerson[];
  friends: Person[] | "error";
  // The person who was asked and has not answered.
  asked: PendingTransfer | null;
};

async function loadHandOver(communityId: string, userId: string): Promise<PageLoad<HandOver>> {
  const [people, pending, overview] = await Promise.all([
    fetchCommunityPeople(communityId, userId),
    loadPendingTransfer(communityId),
    fetchFriendsOverview(userId).catch(() => null),
  ]);
  if (people.kind !== "ready") return people;
  if (!pending.ok) return { kind: "error" };
  return {
    kind: "ready",
    isOwner: people.isOwner,
    members: people.members.filter(({ id }) => id !== people.ownerId),
    friends: overview?.friends ?? "error",
    asked: pending.transfer,
  };
}

// Handing a community to someone else. Anyone with an account can be asked, members first. Until they
// accept the page shows who was asked, and it can be taken back.
export function TransferOwnershipScreen({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => loadHandOver(communityId, userId), [communityId, userId]),
  );
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<RowPerson | null>(null);
  const [takingBack, setTakingBack] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const back = () => goBackOr({ pathname: "/community-manage", params: { id: communityId } });

  async function takeBack() {
    setProblem(null);
    setTakingBack(true);
    const result = await withdrawOwnershipTransfer(communityId);
    if (result.ok) {
      feel.done();
      await refresh();
    } else setProblem(result.message);
    setTakingBack(false);
  }

  const mine = state.kind === "ready" && state.isOwner ? state : null;
  const asked = mine?.asked ?? null;
  // A deleted account has no name any more.
  const askedName = asked?.person?.displayName ?? "Someone";
  const term = query.trim().toLowerCase().replace(/^@/, "");

  return (
    <Page toolbar={<Toolbar title="Hand over" onBack={back} />} outOfDate={outOfDate} {...pull}>
      {state.kind === "loading" ? <LoadingRows label="Loading people" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load people"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? (
        <NotAvailable
          onBack={() => router.dismissTo("/communities")}
          backLabel="Back to Communities"
        />
      ) : null}
      {state.kind === "ready" && mine === null ? (
        <StateBlock art="search" title="Only the owner can do this" />
      ) : null}
      {asked !== null ? (
        <Arrive>
          <View className="gap-4">
            {problem !== null ? <Note kind="problem" text={problem} /> : null}
            <ListRow
              title={askedName}
              detail="No answer yet"
              picture={
                <Avatar name={askedName} path={asked.person?.avatarPath ?? null} size={44} />
              }
              last
            />
            <Button
              label="Take it back"
              variant="secondary"
              large
              loading={takingBack}
              onPress={() => void takeBack()}
            />
          </View>
        </Arrive>
      ) : null}
      {mine !== null && asked === null ? (
        <Arrive>
          <View className="gap-2.5">
            <SearchField value={query} onChangeText={setQuery} placeholder="Name or username" />
            <PeoplePicker
              query={query}
              friends={mine.friends}
              first={mine.members
                .filter(
                  ({ name, username }) =>
                    name.toLowerCase().includes(term) || username.includes(term),
                )
                .slice(0, MOST_MEMBERS)}
              excludeId={userId}
              emptyLine="Search by name to choose anyone."
              onChoose={setChosen}
            />
          </View>
        </Arrive>
      ) : null}

      <Presence>
        {chosen !== null ? (
          <HandOverSheet
            communityId={communityId}
            person={chosen}
            onClose={() => setChosen(null)}
            onChanged={refresh}
          />
        ) : null}
      </Presence>
    </Page>
  );
}
