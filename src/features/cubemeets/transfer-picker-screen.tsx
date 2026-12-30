import { useCallback, useState } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { feel } from "@/lib/feel";
import type { RowPerson } from "@/types/person";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, NotAvailable, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";
import { PeoplePicker } from "@/features/friends/people-picker";

import { firstNames } from "./live/names";
import {
  fetchPendingOffer,
  sendOffer,
  withdrawOffer,
  type PendingOffer,
} from "./ownership-offers-api";
import { fetchCrew, usePageLoad, type Crew, type PageLoad } from "./page-load";

type HandOver = Crew & {
  friends: Person[] | "error";
  // The person who was asked and has not answered.
  offer: PendingOffer | null;
};

async function loadHandOver(cubemeetId: string): Promise<PageLoad<HandOver>> {
  const [crew, pending] = await Promise.all([fetchCrew(cubemeetId), fetchPendingOffer(cubemeetId)]);
  if (crew.kind !== "ready") return crew;
  if (!pending.ok) return { kind: "error" };
  const overview =
    crew.myId === null ? null : await fetchFriendsOverview(crew.myId).catch(() => null);
  return { ...crew, friends: overview?.friends ?? "error", offer: pending.offer };
}

// Handing a Cubemeet to someone else. Anyone with an account can be asked, organizers first
// (PRD 5.4). Until they accept the page shows who was asked, and it can be taken back.
export function TransferPickerScreen({ cubemeetId }: { cubemeetId: string }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => loadHandOver(cubemeetId), [cubemeetId]),
  );
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);
  const [query, setQuery] = useState("");
  const [takingBack, setTakingBack] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const ask = useConfirmAction<RowPerson>(async (person) => {
    const result = await sendOffer(cubemeetId, person.id);
    if (result.ok) await refresh();
    return result;
  });

  async function takeBack() {
    setProblem(null);
    setTakingBack(true);
    const result = await withdrawOffer(cubemeetId);
    if (result.ok) {
      feel.done();
      await refresh();
    } else setProblem("Couldn\u2019t take it back. Check your connection and try again.");
    setTakingBack(false);
  }

  const back = () => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } });
  const name = ask.target?.name ?? "";
  const mine =
    state.kind === "ready" && state.role === "creator" && state.cubemeet.status !== "concluded";
  const asked = mine ? state.offer : null;

  return (
    <Page toolbar={<Toolbar title="Hand over" onBack={back} />} outOfDate={outOfDate} {...pull}>
      {state.kind === "loading" ? <LoadingRows label="Loading people" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load people"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? <NotAvailable onBack={back} /> : null}
      {state.kind === "ready" && !mine ? (
        <StateBlock
          art="search"
          title="Only the creator can do this"
          line="And only until the Cubemeet is finished."
        />
      ) : null}
      {asked !== null ? (
        <Arrive>
          <View className="gap-4">
            {problem !== null ? <Note kind="problem" text={problem} /> : null}
            <ListRow
              title={asked.to.name}
              detail="No answer yet"
              picture={<Avatar name={asked.to.name} path={asked.to.avatarPath} size={44} />}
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
      {mine && asked === null ? (
        <Arrive>
          <View className="gap-2.5">
            <SearchField value={query} onChangeText={setQuery} placeholder="Name or username" />
            <PeoplePicker
              query={query}
              friends={state.friends}
              first={state.organizers}
              excludeId={state.creator.id}
              emptyLine="Search by name to choose anyone."
              onChoose={ask.ask}
              detailOf={(person) =>
                state.organizers.some((item) => item.id === person.id) ? "Organizer" : undefined
              }
            />
          </View>
        </Arrive>
      ) : null}

      <ConfirmDialog
        {...ask.dialog}
        tone="primary"
        title={"Hand over to " + name + "?"}
        message={
          firstNames([name], [name])[0] +
          " becomes the creator after accepting. You stay an organizer."
        }
        confirmLabel="Hand over"
      />
    </Page>
  );
}
