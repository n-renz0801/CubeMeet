import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { ActionMenu, MenuButton, type MenuItem } from "@/components/ui/action-menu";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { StatusChip } from "@/components/ui/status-chip";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { AddPeopleSheet } from "./add-people-sheet";
import type { AdvancementRow } from "./advancement-api";
import { AdvancementSheet } from "./advancement-sheet";
import { EditRoundSheet } from "./edit-round-sheet";
import { EntrySheet } from "./entry-sheet";
import { resetRoundSolves } from "./round-entries-api";
import { useRoundLive } from "./round-live";
import { attemptText, formatTime, resultText, type ResultRow } from "./round-results-api";
import {
  FORMAT_ATTEMPTS,
  formatName,
  hasAverage,
  removeRound,
  ruleText,
  setRoundStatus,
  type Round,
  type RoundStatus,
} from "./rounds-api";
import type { ScrambleData } from "./scrambles-api";
import { ScramblesSheet } from "./scrambles-sheet";
import { useRound } from "./use-round";

type OpenSheet = "people" | "edit" | "review" | "scrambles";
type Question = "complete" | "reset" | "remove";

// One person: rank, name and the result that decides the rank, big. Under them the attempts in equal
// columns, so they line up down the list and never wrap. `onPress` is set only for people who may
// enter times.
function Row({
  row,
  averaged,
  qualifying,
  onPress,
}: {
  row: ResultRow;
  // The format has an average; else the best single is the result.
  averaged: boolean;
  qualifying: boolean;
  onPress?: () => void;
}) {
  const result = resultText(row, averaged);
  const single = row.singleCs === null ? "" : formatTime(row.singleCs);
  const times = row.attempts.filter((item) => item.counted).map(attemptText);
  // With one attempt the big result already is that attempt.
  const columns = row.required > 1 && times.length > 0 ? Math.max(row.required, times.length) : 0;
  const spoken = [
    row.rank === null ? "Not ranked" : "Rank " + row.rank,
    row.name,
    times.length === 0 ? "no attempts yet" : "attempts " + times.join(", "),
    single === "" ? "" : "single " + single,
    averaged && row.averageKind !== null ? "average " + result : "",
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
      className="min-h-[68px] justify-center gap-1 border-t border-line px-4 py-3 active:bg-ink/5"
    >
      <View className="flex-row items-center gap-3">
        <View
          className={
            "h-8 w-8 items-center justify-center rounded-md" + (qualifying ? " bg-go" : "")
          }
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={TABULAR}
            className={
              "font-heading-extrabold text-base " + (qualifying ? "text-on-primary" : "text-ink")
            }
          >
            {row.rank ?? "\u2013"}
          </Text>
        </View>
        <Avatar name={row.name} path={row.avatarPath} size={40} />
        <View className="flex-1">
          <Text numberOfLines={2} className="font-body-medium text-base text-ink">
            {row.name}
          </Text>
          {times.length === 0 ? (
            <Text className="font-body text-sm text-muted">No attempts yet</Text>
          ) : averaged && single !== "" ? (
            <Text style={TABULAR} className="font-body text-sm text-muted">
              {"Best " + single}
            </Text>
          ) : null}
        </View>
        <Text
          maxFontSizeMultiplier={1.2}
          style={TABULAR}
          className={
            "font-heading-extrabold text-xl " + (result === "\u2013" ? "text-faint" : "text-ink")
          }
        >
          {result}
        </Text>
      </View>
      {columns > 0 ? (
        <View className="flex-row gap-2 pl-11">
          {Array.from({ length: columns }, (_, index) => (
            <Text
              key={index}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.2}
              style={TABULAR}
              className="flex-1 font-body text-sm text-muted"
            >
              {times[index] ?? "\u2013"}
            </Text>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

// "3 of 5, 2 spares": how many attempts of the round have their scramble.
function scramblesText(data: ScrambleData, attempts: number): string {
  const ready = data.items.filter(
    (item) => item.profileId === null && item.attempt !== null && item.attempt <= attempts,
  ).length;
  const spares = data.items.filter((item) => item.attempt === null).length;
  return ready + " of " + attempts + ", " + spares + (spares === 1 ? " spare" : " spares");
}

// Where the advancement of a Completed round stands, above its Review button.
function AdvancementNote({ round, review }: { round: Round; review: AdvancementRow[] }) {
  if (!round.advancementConfirmed) return null;
  const changed = review.some((row) => row.suggested !== row.inNext);
  return (
    <View className="flex-row items-center justify-center gap-2">
      <Ionicons
        name={changed ? "alert-circle" : "checkmark-circle"}
        size={20}
        color={changed ? colors.error : colors.success}
      />
      <Text className="font-body-medium text-base text-ink">
        {changed ? "Results changed" : "Advancement confirmed"}
      </Text>
    </View>
  );
}

// One round and its live results (route `/cubemeet-round?id=&round=`). Organizers get one main
// action that follows the round (Start, Complete, Review advancement), the scrambles, and a More
// menu for the rest. It reads again when it comes into view and when the database reports a change.
export function RoundScreen({ cubemeetId, roundId }: { cubemeetId: string; roundId: string }) {
  const { data, failed, load, retry } = useRound(cubemeetId, roundId);
  const [entry, setEntry] = useState<ResultRow | null>(null);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const pull = usePullRefresh(load);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useRoundLive(roundId, load);

  function goBack() {
    goBackOr({ pathname: "/cubemeet-events", params: { id: cubemeetId } });
  }

  async function changeStatus(status: RoundStatus) {
    const result = await setRoundStatus(roundId, status);
    if (result.ok || result.stale) load();
    return result;
  }

  async function start() {
    setStarting(true);
    setStartError(null);
    const result = await changeStatus("ongoing");
    setStarting(false);
    if (!result.ok) setStartError(result.message);
  }

  const confirm = useConfirmAction<Question>(
    async (question) => {
      if (question === "complete") return changeStatus("completed");
      const result =
        question === "reset" ? await resetRoundSolves(roundId) : await removeRound(roundId);
      if (!result.ok && result.stale) load();
      return result;
    },
    (question) => {
      if (question === "remove") goBack();
      else load();
    },
  );

  const round = data?.round ?? null;
  const solves = data?.rows.reduce((sum, row) => sum + row.attempts.length, 0) ?? 0;
  const solvers = data?.rows.filter((row) => row.attempts.length > 0).length ?? 0;

  let body: ReactNode;
  let footer: ReactNode = null;
  const items: MenuItem[] = [];
  if (failed && data === null) {
    body = <ErrorBlock title={"Couldn\u2019t load results"} onRetry={retry} />;
  } else if (data === null) {
    body = <RowSkeleton label="Loading results" rows={4} />;
  } else if (round === null) {
    body = (
      <StateBlock
        icon="layers"
        title="This round was removed"
        line={"It isn\u2019t on this Cubemeet any more."}
      />
    );
  } else {
    if (data.organizer) {
      items.push(
        { label: "Add people", icon: "person-add", onPress: () => setSheet("people") },
        {
          label: "Edit round",
          icon: "pencil",
          detail: "Status, solve format and who advances.",
          onPress: () => setSheet("edit"),
        },
      );
      if (solves > 0) {
        items.push({
          label: "Reset round",
          icon: "refresh",
          danger: true,
          onPress: () => confirm.ask("reset"),
        });
      }
      if (data.isLast) {
        items.push({
          label: "Remove round",
          icon: "trash",
          danger: true,
          onPress: () => confirm.ask("remove"),
        });
      }
      if (round.status === "upcoming") {
        footer = (
          <View className="gap-2">
            {startError ? <FormError message={startError} /> : null}
            <Button
              label="Start round"
              icon="play"
              loading={starting}
              onPress={() => void start()}
            />
          </View>
        );
      } else if (round.status === "ongoing") {
        footer = <Button label="Complete round" onPress={() => confirm.ask("complete")} />;
      } else if (data.review !== null) {
        footer = (
          <View className="gap-2">
            <AdvancementNote round={round} review={data.review} />
            <Button
              label="Review advancement"
              variant={round.advancementConfirmed ? "tonal" : "primary"}
              large
              onPress={() => setSheet("review")}
            />
          </View>
        );
      }
    }

    body = (
      <View className="gap-4">
        {data.scrambles !== null ? (
          <Card>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                "Scrambles, " + scramblesText(data.scrambles, FORMAT_ATTEMPTS[round.format])
              }
              onPress={() => setSheet("scrambles")}
              className="min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:bg-ink/5"
            >
              <Ionicons name="shuffle" size={22} color={colors.primary} />
              <View className="flex-1">
                <Text className="font-body-medium text-base text-primary">Scrambles</Text>
                <Text className="font-body text-sm text-muted">
                  {scramblesText(data.scrambles, FORMAT_ATTEMPTS[round.format])}
                </Text>
              </View>
            </Pressable>
          </Card>
        ) : null}
        <View className="gap-2">
          {data.canEnter && data.rows.length > 0 ? (
            <Text className="px-1 font-body text-sm text-muted">
              Tap a person to enter their times.
            </Text>
          ) : null}
          {data.showRule ? (
            <View className="flex-row items-center gap-2 px-1">
              <View className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: colors.go }} />
              <Text className="flex-1 font-body text-sm text-muted">
                {ruleText(round.rule) + (round.status === "ongoing" ? " \u00b7 live" : "")}
              </Text>
            </View>
          ) : null}
          {data.rows.length === 0 ? (
            <StateBlock
              icon="people"
              title="No one in this round yet"
              line="People appear here once they are in the round."
            />
          ) : null}
        </View>
      </View>
    );
  }

  const question = confirm.target ?? "complete";
  const questions = {
    complete: {
      title: "Complete this round?",
      message:
        "Participants can no longer enter times. You can still correct results or change the status in Edit round.",
      label: "Complete round",
    },
    reset: {
      title: "Reset all solves in this round?",
      message:
        "This permanently deletes " +
        (solves === 1 ? "1 solve" : solves + " solves") +
        " from " +
        (solvers === 1 ? "1 person. That person stays" : solvers + " people. They stay") +
        " in the round. This can\u2019t be undone.",
      label: "Reset",
    },
    remove: {
      title: "Remove round " + (round?.number ?? "") + "?",
      message:
        "The solves of this round will be permanently deleted. You can add a round again later, but nothing is restored.",
      label: "Remove",
    },
  }[question];

  return (
    <Screen
      title={round === null ? "Round" : data?.eventName + " round " + round.number}
      onBack={goBack}
      headerRight={
        items.length > 0 ? (
          <MenuButton label="More" onHeader onPress={() => setMenuOpen(true)} />
        ) : null
      }
      headerContent={
        round ? (
          <View className="mt-1 flex-row items-center gap-3">
            <StatusChip status={round.status} />
            <Text className="font-body-medium text-base text-muted">
              {formatName(round.format)}
            </Text>
          </View>
        ) : null
      }
      footer={footer}
      outOfDate={failed && data !== null}
      list={
        data !== null && round !== null && data.rows.length > 0
          ? {
              items: data.rows,
              keyOf: (row) => row.profileId,
              row: (row) => (
                <Row
                  row={row}
                  averaged={hasAverage(round.format)}
                  qualifying={data.qualifying.has(row.profileId)}
                  onPress={data.canEnter ? () => setEntry(row) : undefined}
                />
              ),
            }
          : undefined
      }
      {...pull}
    >
      {body}

      <ActionMenu
        visible={menuOpen}
        title="More"
        items={items}
        onClose={() => setMenuOpen(false)}
      />
      {sheet === "people" && round !== null ? (
        <AddPeopleSheet
          cubemeetId={cubemeetId}
          roundId={roundId}
          eventCode={round.eventCode}
          onClose={() => setSheet(null)}
          onChanged={load}
        />
      ) : null}
      {sheet === "edit" && round !== null ? (
        <EditRoundSheet
          round={round}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            load();
          }}
          onReload={load}
        />
      ) : null}
      {sheet === "review" && round !== null && data?.review ? (
        <AdvancementSheet
          roundId={roundId}
          nextNumber={round.number + 1}
          people={data.rows}
          rows={data.review}
          onClose={() => setSheet(null)}
          onChanged={load}
        />
      ) : null}
      {sheet === "scrambles" && round !== null && data?.scrambles ? (
        <ScramblesSheet
          roundId={roundId}
          eventCode={round.eventCode}
          attempts={FORMAT_ATTEMPTS[round.format]}
          data={data.scrambles}
          people={data.rows}
          onClose={() => setSheet(null)}
          onChanged={load}
        />
      ) : null}
      <ConfirmDialog
        {...confirm.dialog}
        tone={question === "complete" ? "primary" : "danger"}
        title={questions.title}
        message={questions.message}
        confirmLabel={questions.label}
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
    </Screen>
  );
}
