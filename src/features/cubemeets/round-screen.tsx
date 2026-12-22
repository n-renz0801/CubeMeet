import { Ionicons } from "@expo/vector-icons";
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
import { fetchAdvancement, fetchStanding, type AdvancementRow } from "./advancement-api";
import { AdvancementSheet } from "./advancement-sheet";
import { EntrySheet } from "./entry-sheet";
import { fetchEvents } from "./events-api";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { resetRoundSolves } from "./round-entries-api";
import { fetchRegistration } from "./registration-api";
import { ResetRoundDialog } from "./reset-round-dialog";
import { useRoundLive } from "./round-live";
import { attemptText, fetchRoundResults, formatTime, type ResultRow } from "./round-results-api";
import { FORMAT_ATTEMPTS, fetchRounds, formatName, ruleText, type Round } from "./rounds-api";
import { StatusChip } from "./rounds-parts";
import { fetchScrambles, type ScrambleData } from "./scrambles-api";
import { ScramblesSheet } from "./scrambles-sheet";

// Qualifying rows: a filled green rank box (white number, a shape as well as a color) on a pale
// green row. The rule line above the card carries the same box as its key.
const QUALIFY = "#166534";
const QUALIFY_ROW = "#ECFDF3";

type Loaded = {
  round: Round | null;
  eventName: string;
  rows: ResultRow[];
  // Round 1 always shows who advances; a later round once it has a next round or its own rule.
  showRule: boolean;
  qualifying: Set<string>;
  // Set only for organizers on a Completed round that has a next round.
  review: AdvancementRow[] | null;
  organizer: boolean;
  // Organizers only.
  scrambles: ScrambleData | null;
  canEnter: boolean;
};

// `onPress` is set only for people who may enter times.
function Row({
  row,
  isFirst,
  qualifying,
  onPress,
}: {
  row: ResultRow;
  isFirst: boolean;
  qualifying: boolean;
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
    qualifying ? "qualifying" : "",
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
      style={qualifying ? { backgroundColor: QUALIFY_ROW } : undefined}
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
        (isFirst ? "" : " border-t border-ink/[0.08]")
      }
    >
      <View
        className="h-8 w-8 items-center justify-center rounded-[10px]"
        style={qualifying ? { backgroundColor: QUALIFY } : undefined}
      >
        <Text
          className={
            "font-heading-extrabold text-base " + (qualifying ? "text-white" : "text-primary")
          }
        >
          {row.rank ?? "\u2013"}
        </Text>
      </View>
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
  const [reviewing, setReviewing] = useState(false);
  const [scrambling, setScrambling] = useState(false);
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
      fetchAdvancement(roundId),
      fetchStanding(roundId),
      fetchScrambles(roundId),
    ]).then(([rounds, events, results, registration, advancement, standing, scrambles]) => {
      if (call !== latest.current) return;
      if (!rounds.ok || !events.ok) {
        setFailed(true);
        return;
      }
      const round = rounds.items.find((item) => item.id === roundId) ?? null;
      // A removed round is "gone", not a failed load.
      if (round !== null && (!results.ok || !advancement.ok || !standing.ok)) {
        setFailed(true);
        return;
      }
      const event = events.items.find((item) => item.code === round?.eventCode);
      // The database decides again on every write.
      const mine = registration.ok ? registration.registration : null;
      const open = event !== undefined && !event.isEnded && mine?.state !== "concluded";
      const organizer = open && mine?.canManage === true;
      const showRule =
        round !== null &&
        (round.number === 1 ||
          round.rule.method !== "all" ||
          rounds.items.some(
            (item) => item.eventCode === round.eventCode && item.number === round.number + 1,
          ));
      let rows = results.ok ? results.rows : [];
      let qualifying = new Set<string>();
      if (round !== null && round.status !== "completed" && standing.ok) {
        // Until the round is Completed, unfinished results are numbered and marked too.
        const place = standing.byProfile;
        rows = rows
          .map((row) => ({ ...row, rank: place.get(row.profileId)?.rank ?? null }))
          .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
        if (showRule) {
          qualifying = new Set(
            rows.filter((row) => place.get(row.profileId)?.qualifies).map((row) => row.profileId),
          );
        }
      } else if (showRule && round?.status === "completed" && advancement.ok) {
        qualifying = new Set(
          advancement.rows
            .filter((row) => (round.advancementConfirmed ? row.suggested : row.qualifies))
            .map((row) => row.profileId),
        );
      }
      // A Completed round with a next round is numbered like the live standing, so missing solves
      // don't remove anyone from the order.
      if (
        round?.status === "completed" &&
        standing.ok &&
        rounds.items.some(
          (item) => item.eventCode === round.eventCode && item.number === round.number + 1,
        )
      ) {
        rows = rows
          .map((row) => ({ ...row, rank: standing.byProfile.get(row.profileId)?.rank ?? null }))
          .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
      }
      setData({
        round,
        eventName: event?.name ?? "",
        rows,
        showRule,
        qualifying,
        review:
          organizer &&
          round?.status === "completed" &&
          advancement.ok &&
          rounds.items.some(
            (item) => item.eventCode === round.eventCode && item.number === round.number + 1,
          )
            ? advancement.rows
            : null,
        organizer,
        scrambles: organizer && scrambles.ok ? scrambles.data : null,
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
        {data.showRule ? (
          <View className="mb-3 flex-row items-center gap-2 px-1">
            <View className="h-3.5 w-3.5 rounded-[4px]" style={{ backgroundColor: QUALIFY }} />
            <Text className="font-body text-sm text-gray-600">
              {ruleText(round.rule) + (round.status === "ongoing" ? " \u00b7 live" : "")}
            </Text>
          </View>
        ) : null}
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
                qualifying={data.qualifying.has(row.profileId)}
                onPress={data.canEnter ? () => setEntry(row) : undefined}
              />
            ))}
          </View>
        )}
        {data.organizer ? (
          <View className="mt-4 gap-2">
            {data.review !== null ? (
              <View className="gap-2">
                {round.advancementConfirmed ? (
                  <View className="flex-row items-center justify-center gap-2">
                    {data.review.some((row) => row.suggested !== row.inNext) ? (
                      <>
                        <Ionicons name="alert-circle" size={20} color="#C62828" />
                        <Text className="font-body-medium text-base text-ink">Results changed</Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle" size={20} color={QUALIFY} />
                        <Text className="font-body-medium text-base text-ink">
                          Advancement confirmed
                        </Text>
                      </>
                    )}
                  </View>
                ) : null}
                <Button label="Review advancement" onPress={() => setReviewing(true)} />
              </View>
            ) : null}
            {data.scrambles !== null ? (
              <Button
                label={
                  "Scrambles (" +
                  data.scrambles.items.filter(
                    (item) =>
                      item.profileId === null &&
                      item.attempt !== null &&
                      item.attempt <= FORMAT_ATTEMPTS[round.format],
                  ).length +
                  " of " +
                  FORMAT_ATTEMPTS[round.format] +
                  ")"
                }
                variant="tonal"
                onPress={() => setScrambling(true)}
              />
            ) : null}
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
      {reviewing && round !== null && data?.review ? (
        <AdvancementSheet
          roundId={roundId}
          nextNumber={round.number + 1}
          people={data.rows}
          rows={data.review}
          onClose={() => setReviewing(false)}
          onChanged={load}
        />
      ) : null}
      {scrambling && round !== null && data?.scrambles ? (
        <ScramblesSheet
          roundId={roundId}
          eventCode={round.eventCode}
          attempts={FORMAT_ATTEMPTS[round.format]}
          data={data.scrambles}
          people={data.rows}
          onClose={() => setScrambling(false)}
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
          eventCode={round?.eventCode ?? ""}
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
