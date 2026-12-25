import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PersonTag, type RowPerson } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";
import { PeoplePicker } from "@/features/friends/people-picker";
import { colors } from "@/theme/colors";

import { currentUserId, fetchCubemeet } from "./cubemeets-api";
import { fetchOrganizers } from "./organizers-api";
import { sendOffer } from "./ownership-offers-api";

type LoadState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "denied" }
  | { kind: "ready"; me: string; friends: Person[]; organizerIds: string[] };

// Choosing the new creator of a Cubemeet. Any registered user can be chosen, organizers included
// (PRD 5.4). A tap asks to confirm; after the offer is sent the screen goes back to Organizers,
// which shows it as pending.
export function TransferPickerScreen({ cubemeetId }: { cubemeetId: string }) {
  const [query, setQuery] = useState("");
  const [load, setLoad] = useState<LoadState>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const offer = useConfirmAction<RowPerson>((person) => sendOffer(cubemeetId, person.id), goBack);

  useEffect(() => {
    let cancelled = false;
    Promise.all([currentUserId(), fetchOrganizers(cubemeetId), fetchCubemeet(cubemeetId)])
      .then(async ([me, organizers, cubemeet]) => {
        const overview = me ? await fetchFriendsOverview(me) : null;
        return { me, organizers, overview, cubemeet };
      })
      .catch(() => null)
      .then((result) => {
        if (cancelled) return;
        if (!result || !result.me || !result.organizers.ok || !result.overview) {
          setLoad({ kind: "error" });
          return;
        }
        if (!result.cubemeet.ok) {
          setLoad({ kind: result.cubemeet.notFound ? "denied" : "error" });
          return;
        }
        // The database checks this again when the offer is sent.
        const { creatorId, status } = result.cubemeet.cubemeet;
        if (creatorId !== result.me || (status !== "upcoming" && status !== "ongoing")) {
          setLoad({ kind: "denied" });
          return;
        }
        setLoad({
          kind: "ready",
          me: result.me,
          friends: result.overview.friends,
          organizerIds: result.organizers.items.map((person) => person.id),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [cubemeetId, reloadKey]);

  function goBack() {
    goBackOr({ pathname: "/cubemeet-organizers", params: { id: cubemeetId } });
  }

  function onRetry() {
    setLoad({ kind: "loading" });
    setReloadKey((key) => key + 1);
  }

  const name = offer.target?.name ?? "";

  return (
    <Screen title="Transfer ownership" onBack={goBack}>
      {load.kind === "loading" ? <RowSkeleton label="Loading people" /> : null}
      {load.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load people"} onRetry={onRetry} />
      ) : null}
      {load.kind === "denied" ? (
        <StateBlock
          icon="lock-closed"
          title="Only the creator can transfer ownership"
          line="It is possible until the Cubemeet is concluded."
        />
      ) : null}
      {load.kind === "ready" ? (
        <View className="gap-5">
          <View className="gap-3">
            <Text className="px-1 font-body text-base leading-6 text-muted">
              Choose the new creator. They must accept first.
            </Text>
            <SearchField value={query} onChangeText={setQuery} placeholder="Search people" />
          </View>
          <PeoplePicker
            query={query}
            friends={load.friends}
            excludeId={load.me}
            emptyLine="Search by name to choose anyone."
            onChoose={offer.ask}
            spokenExtra={(person) => (load.organizerIds.includes(person.id) ? ", organizer" : "")}
            renderRight={(person) => (
              <View className="flex-row items-center gap-2">
                {load.organizerIds.includes(person.id) ? <PersonTag label="Organizer" /> : null}
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </View>
            )}
          />
        </View>
      ) : null}

      <ConfirmDialog
        {...offer.dialog}
        tone="primary"
        title={"Transfer ownership to " + name + "?"}
        message={name + " must accept first. After that, you become an organizer."}
        confirmLabel="Send offer"
      />
    </Screen>
  );
}
