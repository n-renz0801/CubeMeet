import { useEffect, useState, useSyncExternalStore } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, LoadingBlock, StateBlock } from "@/components/ui/state-block";

import { CreateCubemeetForm } from "./create-cubemeet-form";
import { currentUserId, fetchCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { EditCubemeetForm } from "./edit-cubemeet-form";
import { fetchEvents } from "./events-api";
import type { EventPlan } from "./events-rounds-step";
import { fetchOrganizers } from "./organizers-api";
import { fetchRounds } from "./rounds-api";
import { DEFAULT_SPARES, fetchSpareCounts } from "./spares-api";

type LoadState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "notFound" }
  | { kind: "notEditable" }
  | { kind: "draft"; cubemeet: CubemeetRecord; events: EventPlan[] }
  | { kind: "edit"; cubemeet: CubemeetRecord; isCreator: boolean };

const neverChanges = () => () => undefined;

// The route's screen: a new Cubemeet when there is no id, otherwise the draft with that id, or
// the edit form when it is already live.
export function CreateCubemeetScreen({ draftId = null }: { draftId?: string | null }) {
  // On the web the page is built without its id. That copy shows the loading state, so a reload of
  // an edit link never flashes an empty create form.
  const isPrebuiltCopy = useSyncExternalStore(
    neverChanges,
    () => false,
    () => true,
  );
  if (isPrebuiltCopy) {
    return (
      <Screen title="Create Cubemeet" onBack={() => goBackOr("/")}>
        <LoadingBlock label="Opening the form" />
      </Screen>
    );
  }
  if (draftId === null) return <CreateCubemeetForm draft={null} />;
  return <SavedCubemeet cubemeetId={draftId} />;
}

async function load(cubemeetId: string): Promise<LoadState> {
  const [result, viewerId, people, events, rounds, spares] = await Promise.all([
    fetchCubemeet(cubemeetId),
    currentUserId(),
    fetchOrganizers(cubemeetId),
    fetchEvents(cubemeetId),
    fetchRounds(cubemeetId),
    fetchSpareCounts(cubemeetId),
  ]);
  if (!result.ok) return { kind: result.notFound ? "notFound" : "error" };
  const { cubemeet } = result;

  if (cubemeet.status === "draft") {
    // Without the saved events a save would remove them, so this is a load error.
    if (!events.ok || !rounds.ok || !spares.ok) return { kind: "error" };
    const plan = events.items.map((event) => ({
      code: event.code,
      name: event.name,
      sortOrder: event.sortOrder,
      rounds: rounds.items
        .filter((round) => round.eventCode === event.code)
        .map((round) => ({
          format: round.format,
          rule: round.rule,
          spares: spares.byRound.get(round.id) ?? DEFAULT_SPARES,
        })),
    }));
    return { kind: "draft", cubemeet, events: plan };
  }

  // The creator also has an organizer row, so the list alone would do; the extra check keeps the
  // creator working when that list could not be read.
  const isCreator = viewerId !== null && viewerId === cubemeet.creatorId;
  const isOrganizer =
    isCreator ||
    (viewerId !== null && people.ok && people.items.some((person) => person.id === viewerId));
  if (cubemeet.status === "concluded" || !isOrganizer) return { kind: "notEditable" };
  return { kind: "edit", cubemeet, isCreator };
}

function SavedCubemeet({ cubemeetId }: { cubemeetId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void load(cubemeetId).then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, attempt]);

  if (state.kind === "draft") {
    return <CreateCubemeetForm draft={state.cubemeet} draftEvents={state.events} />;
  }
  if (state.kind === "edit") {
    return <EditCubemeetForm cubemeet={state.cubemeet} isCreator={state.isCreator} />;
  }

  const back = () => goBackOr("/");
  return (
    <Screen title="Edit Cubemeet" onBack={back}>
      {state.kind === "loading" ? (
        <LoadingBlock label="Opening the Cubemeet" />
      ) : state.kind === "error" ? (
        <ErrorBlock
          title={"Couldn\u2019t open the Cubemeet"}
          onRetry={() => {
            setState({ kind: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      ) : (
        <StateBlock
          icon={state.kind === "notEditable" ? "lock-closed" : "document-text"}
          title={state.kind === "notEditable" ? "Can\u2019t edit this Cubemeet" : "Draft not found"}
          line={
            state.kind === "notEditable"
              ? "Only the creator and the organizers can edit a Cubemeet that is Upcoming or Ongoing."
              : "This draft may have been deleted. Go back to your Cubemeets."
          }
        >
          <View className="mt-4 min-w-[160px]">
            <Button label="Back" variant="tonal" onPress={back} />
          </View>
        </StateBlock>
      )}
    </Screen>
  );
}
