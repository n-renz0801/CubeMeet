import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { StateBlock } from "@/features/friends/friends-screen";

import { AddPeopleSheet } from "./add-people-sheet";
import { EntrySheet } from "./entry-sheet";
import { fetchEvents } from "./events-api";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { resetRoundSolves } from "./round-entries-api";
import { fetchRegistration } from "./registration-api";
import { ResetRoundDialog } from "./reset-round-dialog";
import { useRoundLive } from "./round-live";
import { attemptText, fetchRoundResults, formatTime, type ResultRow } from "./round-results-api";
import { fetchRounds, formatName, type Round } from "./rounds-api";
import { StatusChip } from "./rounds-parts";

type Loaded = {
  round: Round | null;
  eventName: string;
  rows: ResultRow[];
  organizer: boolean;
  canEnter: boolean;
};

// `onPress` is set only for people who may enter times.
function Row({
  row,
  isFirst,
  onPress,
}: {
  row: ResultRow;
  isFirst: boolean;
  onPress?: () => void;
}) {
  const single =
    row.singleCs !== null
      ? formatTime(row.singleCs)
      : row.attempts.some((item) => item.kind === "dnf")
        ? "DNF"
        : "";
  const average =
    row.averageKind === "dnf" ? "DNF" : row.averageCs !== null ? formatTime(row.averageCs) : "";
  const times = row.attempts.filter((item) => item.counted).map(attemptText);
  const spoken = [
    row.rank === null ? "Not ranked" : "Rank " + row.rank,
    row.name,
    times.length === 0 ? "no attempts yet" : "attempts " + times.join(", "),
    single === "" ? "" : "single " + single,
    average === "" ? "" : "average " + average,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={onPress ? spoken + ". Opens entry." : spoken}
      onPress={onPress}
      disabled={!onPress}
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
        (isFirst ? "" : " border-t border-ink/[0.08]")
      }
    >
      <Text className="w-6 text-center font-heading-extrabold text-base text-primary">
        {row.rank ?? "\u2013"}
      </Text>
      <Avatar name={row.name} path={row.avatarPath} size={40} />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {row.name}
        </Text>
        <Text className="font-body text-sm text-gray-600">
          {times.length === 0 ? "No attempts yet" : times.join("  ")}
        </Text>
      </View>
      <View className="items-end">
        <Text className="font-heading-extrabold text-base text-ink">{average}</Text>
        {single === "" ? null : (
          <Text className="font-body text-sm text-gray-600">{"Best " + single}</Text>
        )}
      </View>
    </Pressable>
  );
}

// The Round screen (route `/cubemeet-round?id=&round=`): everyone sees the ranked results. It reads
// again each time the screen comes into view and when the database reports a change.
export function RoundScreen({ cubemeetId, roundId }: { cubemeetId: string; roundId: string }) {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  // Only the newest read may change the screen.
  const latest = useRef(0);
  const [entry, setEntry] = useState<ResultRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetPhase, setResetPhase] = useState<ManagePhase>("ready");
  const [resetError, setResetError] = useState<string | undefined>(undefined);

  // Called directly after every change (the React Compiler is on, so a counter in an effect's
  // dependencies is not a reliable trigger). State is set inside the promise callback.
  const load = useCallback(() => {
    const call = ++latest.current;
    void Promise.all([
      fetchRounds(cubemeetId),
      fetchEvents(cubemeetId),
      fetchRoundResults(roundId),
      fetchRegistration(cubemeetId),
    ]).then(([rounds, events, results, registration]) => {
      if (call !== latest.current) return;
      if (!rounds.ok || !events.ok) {
        setFailed(true);
        return;
      }
      const round = rounds.items.find((item) => item.id === roundId) ?? null;
      // A removed round is "gone", not a failed load.
      if (round !== null && !results.ok) {
        setFailed(true);
        return;
      }
      const event = events.items.find((item) => item.code === round?.eventCode);
      // The database decides again on every write.
      const mine = registration.ok ? registration.registration : null;
      const open = event !== undefined && !event.isEnded && mine?.state !== "concluded";
      const organizer = open && mine?.canManage === true;
      setData({
        round,
        eventName: event?.name ?? "",
        rows: results.ok ? results.rows : [],
        organizer,
        canEnter: organizer || (open && mine?.isRegistered === true && round?.status === "ongoing"),
      });
      setFailed(false);
    });
  }, [cubemeetId, roundId]);

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      load();
      return () => setStatusBarStyle("dark");
    }, [load]),
  );

  // Reads again when the database reports a change to this round.
  useRoundLive(roundId, load);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/cubemeet-events", params: { id: cubemeetId } });
  }

  function confirmReset() {
    setResetPhase("working");
    void resetRoundSolves(roundId).then((result) => {
      if (result.ok) {
        setResetOpen(false);
      } else {
        setResetPhase("error");
        setResetError(result.message);
      }
      if (result.ok || result.stale) load();
    });
  }

  const round = data?.round ?? null;
  const solveCount = data?.rows.reduce((sum, row) => sum + row.attempts.length, 0) ?? 0;
  const solvers = data?.rows.filter((row) => row.attempts.length > 0).length ?? 0;
  const title = round === null ? "Round" : data?.eventName + " round " + round.number;

  let body: ReactNode;
  if (failed) {
    body = (
      <StateBlock
        icon="cloud-offline-outline"
        title="Couldn't load results"
        line="Check your connection and try again."
      >
        <View className="mt-4 w-40">
          <Button
            label="Try again"
            variant="tonal"
            onPress={() => {
              setFailed(false);
              setData(null);
              load();
            }}
          />
        </View>
      </StateBlock>
    );
  } else if (data === null) {
    body = (
      <Text accessibilityLiveRegion="polite" className="text-center font-body text-gray-600">
        {"Loading results\u2026"}
      </Text>
    );
  } else if (round === null) {
    body = (
      <StateBlock
        icon="layers-outline"
        title="This round was removed"
        line="It isn't on this Cubemeet any more."
      />
    );
  } else {
    body = (
      <View>
        <View className="mb-3 flex-row items-center justify-between px-1">
          <Text className="font-body-medium text-base text-ink">{formatName(round.format)}</Text>
          <StatusChip status={round.status} />
        </View>
        {data.rows.length === 0 ? (
          <StateBlock
            icon="people-outline"
            title="No one in this round yet"
            line="People appear here once they are in the round."
          />
        ) : (
          <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
            {data.rows.map((row, index) => (
              <Row
                key={row.profileId}
                row={row}
                isFirst={index === 0}
                onPress={data.canEnter ? () => setEntry(row) : undefined}
              />
            ))}
          </View>
        )}
        {data.organizer ? (
          <View className="mt-4 gap-2">
            <Button label="Add people" variant="tonal" onPress={() => setAdding(true)} />
            {solveCount > 0 ? (
              <Button
                label="Reset round"
                variant="tonal"
                onPress={() => {
                  setResetPhase("ready");
                  setResetOpen(true);
                }}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title={title} onBack={goBack} showBell={false} />
      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>
      {adding && round !== null ? (
        <AddPeopleSheet
          cubemeetId={cubemeetId}
          roundId={roundId}
          eventCode={round.eventCode}
          onClose={() => setAdding(false)}
          onChanged={load}
        />
      ) : null}
      <ResetRoundDialog
        visible={resetOpen}
        solves={solveCount}
        people={solvers}
        phase={resetPhase}
        failedText={resetError}
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
      />
      {entry !== null ? (
        <EntrySheet
          key={entry.profileId}
          roundId={roundId}
          profileId={entry.profileId}
          name={entry.name}
          required={entry.required}
          organizer={data?.organizer === true}
          completed={round?.status === "completed"}
          onClose={() => setEntry(null)}
          onChanged={load}
        />
      ) : null}
    </View>
  );
}
