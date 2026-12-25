import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { ActionBar, type BarAction } from "@/components/ui/action-bar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import type { ScreenList } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { StatusChip } from "@/components/ui/status-chip";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { colors } from "@/theme/colors";

import { AddPeopleSheet } from "./add-people-sheet";
import type { AdvancementRow } from "./advancement-api";
import { AdvancementSheet } from "./advancement-sheet";
import { EditRoundSheet } from "./edit-round-sheet";
import { EntrySheet } from "./entry-sheet";
import { ResultLine } from "./result-line";
import { resetRoundSolves } from "./round-entries-api";
import { useRoundLive } from "./round-live";
import type { ResultRow } from "./round-results-api";
import {
  allowedStatuses,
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
import { useRound, type RoundFrame } from "./use-round";

type SheetKind = "people" | "edit" | "review" | "scrambles";
type Question = { kind: "complete" | "reset" | "remove"; round: Round };

// How many attempts of the round have their scramble.
function scramblesReady(data: ScrambleData, attempts: number): number {
  return data.items.filter(
    (item) => item.profileId === null && item.attempt !== null && item.attempt <= attempts,
  ).length;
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

// One round, ready to be placed on a screen: the round's own screen and the page of an Ongoing
// Cubemeet both draw it. `summary` is its status and format, `body` what stands above the people,
// `list` the people, `footer` the one main action that follows the round (Start, Complete, Review
// advancement, or the times of the person looking), and `overlays` its sheets and dialogs. It reads
// again when the screen comes into view and when the database reports a change.
export function useRoundPanel({
  cubemeetId,
  roundId,
  onFrame,
  onAdvanced,
  onRemoved,
}: {
  cubemeetId: string;
  // Null while the event has no round.
  roundId: string | null;
  // The events and rounds around it, each time they were read. Pass a stable function.
  onFrame?: (frame: RoundFrame) => void;
  // Who goes on to the next round was confirmed.
  onAdvanced?: () => void;
  onRemoved: () => void;
}) {
  const { frame, data, failed, load, retry } = useRound(cubemeetId, roundId, onFrame);
  // What is open, with the round it is about: a switch to another round closes it.
  const [sheet, setSheet] = useState<{ kind: SheetKind; roundId: string } | null>(null);
  const [entry, setEntry] = useState<{ row: ResultRow; roundId: string } | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [startError, setStartError] = useState<{ roundId: string; text: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useRoundLive(cubemeetId, roundId, load);

  async function changeStatus(id: string, status: RoundStatus) {
    const result = await setRoundStatus(id, status);
    if (result.ok || result.stale) void load();
    return result;
  }

  async function start(id: string) {
    setStartingId(id);
    setStartError(null);
    const result = await changeStatus(id, "ongoing");
    setStartingId(null);
    if (!result.ok) setStartError({ roundId: id, text: result.message });
  }

  const confirm = useConfirmAction<Question>(
    async ({ kind, round }) => {
      if (kind === "complete") return changeStatus(round.id, "completed");
      const result =
        kind === "reset" ? await resetRoundSolves(round.id) : await removeRound(round.id);
      if (!result.ok && result.stale) void load();
      return result;
    },
    ({ kind }) => {
      if (kind === "remove") onRemoved();
      else void load();
    },
  );

  const round = data?.round ?? null;
  const solves = data?.rows.reduce((sum, row) => sum + row.attempts.length, 0) ?? 0;
  const solvers = data?.rows.filter((row) => row.attempts.length > 0).length ?? 0;

  let body: ReactNode = null;
  let footer: ReactNode = null;
  let summary: ReactNode = null;
  let list: ScreenList<ResultRow> | undefined;

  if (roundId !== null && data === null) {
    body = failed ? (
      <ErrorBlock title={"Couldn\u2019t load results"} onRetry={retry} />
    ) : (
      <RowSkeleton label="Loading results" rows={4} />
    );
  } else if (roundId !== null && round === null) {
    body = (
      <StateBlock
        icon="layers"
        title="This round was removed"
        line={"It isn\u2019t on this Cubemeet any more."}
      />
    );
  } else if (data !== null && round !== null) {
    const open = (kind: SheetKind) => setSheet({ kind, roundId: round.id });
    const name = "round " + round.number;
    const required = FORMAT_ATTEMPTS[round.format];
    const ready = data.scrambles ? scramblesReady(data.scrambles, required) : required;
    const averaged = hasAverage(round.format);
    const canEnter = data.canEnter;

    const actions: BarAction[] = [];
    if (data.organizer) {
      if (data.scrambles !== null) {
        actions.push({ label: "Scrambles", icon: "shuffle", onPress: () => open("scrambles") });
      }
      actions.push(
        {
          label: "Add people",
          accessibilityLabel: "Add people to " + name,
          icon: "person-add",
          onPress: () => open("people"),
        },
        {
          label: "Edit",
          accessibilityLabel: "Edit " + name,
          icon: "pencil",
          onPress: () => open("edit"),
        },
      );
      if (solves > 0) {
        actions.push({
          label: "Reset",
          accessibilityLabel: "Reset " + name,
          icon: "refresh",
          danger: true,
          onPress: () => confirm.ask({ kind: "reset", round }),
        });
      }
      if (data.isLast) {
        actions.push({
          label: "Remove",
          accessibilityLabel: "Remove " + name,
          icon: "trash",
          danger: true,
          onPress: () => confirm.ask({ kind: "remove", round }),
        });
      }
    }

    const everyoneDone = data.rows.every(
      (row) => row.attempts.filter((item) => item.counted).length >= row.required,
    );
    const mine = data.rows.find((row) => row.profileId === data.myId);
    if (data.organizer && round.status === "upcoming" && data.lock === null) {
      footer = (
        <View className="gap-2">
          {startError?.roundId === round.id ? <FormError message={startError.text} /> : null}
          <Button
            label={"Start " + name}
            icon="play"
            loading={startingId === round.id}
            onPress={() => void start(round.id)}
          />
        </View>
      );
    } else if (data.organizer && round.status === "ongoing") {
      footer = (
        <Button
          label={"Complete " + name}
          // Quiet until everyone has all their attempts.
          variant={everyoneDone ? "primary" : "tonal"}
          large
          onPress={() => confirm.ask({ kind: "complete", round })}
        />
      );
    } else if (data.review !== null) {
      footer = (
        <View className="gap-2">
          <AdvancementNote round={round} review={data.review} />
          <Button
            label="Review advancement"
            variant={round.advancementConfirmed ? "tonal" : "primary"}
            large
            onPress={() => open("review")}
          />
        </View>
      );
    } else if (canEnter && mine && round.status === "ongoing") {
      // A completed round leaves the place to the next step. Organizers still correct it in the list.
      const done = mine.attempts.filter((item) => item.counted).length >= mine.required;
      footer = (
        <Button
          label={done ? "Change my times" : "Enter my times"}
          icon="stopwatch"
          variant={done ? "tonal" : "primary"}
          large
          onPress={() => setEntry({ row: mine, roundId: round.id })}
        />
      );
    }

    summary = (
      <View className="flex-row items-center gap-3">
        <StatusChip status={round.status} />
        <Text className="flex-1 font-body-medium text-base text-muted">
          {formatName(round.format)}
        </Text>
      </View>
    );

    body = (
      <View className="gap-3">
        <ActionBar actions={actions} />
        {data.lock !== null ? (
          <View className="flex-row items-center gap-2 px-1">
            <Ionicons name="lock-closed" size={16} color={colors.muted} />
            <Text className="flex-1 font-body text-sm text-muted">{data.lock}</Text>
          </View>
        ) : null}
        {ready < required && round.status !== "completed" ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => open("scrambles")}
            className="min-h-[44px] flex-row items-center gap-2 px-1 active:opacity-70"
          >
            <Ionicons name="alert-circle" size={20} color={colors.warning} />
            <Text className="flex-1 font-body-medium text-sm text-ink">
              {ready === 0
                ? "No scrambles yet"
                : "Only " + ready + " of " + required + " scrambles ready"}
            </Text>
            <Text className="font-body-medium text-sm text-primary">Add</Text>
          </Pressable>
        ) : null}
        {data.showRule ? (
          <View className="flex-row items-center gap-2 px-1">
            <View className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: colors.go }} />
            <Text className="flex-1 font-body text-sm text-muted">
              {ruleText(round.rule) + (round.status === "ongoing" ? " \u00b7 live" : "")}
            </Text>
          </View>
        ) : null}
        {canEnter && data.rows.length > 0 && solves === 0 ? (
          <Text className="px-1 font-body text-sm text-muted">
            Tap a person to enter their times.
          </Text>
        ) : null}
        {data.rows.length === 0 ? (
          <StateBlock
            icon="people"
            title="No one in this round yet"
            line="People appear here once they are in the round."
          />
        ) : null}
      </View>
    );

    if (data.rows.length > 0) {
      list = {
        items: data.rows,
        keyOf: (row) => row.profileId,
        row: (row) => (
          <ResultLine
            row={row}
            averaged={averaged}
            qualifying={data.qualifying.has(row.profileId)}
            onPress={canEnter ? () => setEntry({ row, roundId: round.id }) : undefined}
          />
        ),
      };
    }
  }

  const asked = confirm.target?.kind ?? "complete";
  const question = {
    complete: {
      title: "Complete round " + (confirm.target?.round.number ?? "") + "?",
      message:
        "Participants can no longer enter times. You can still correct results, and reopen it in Edit until the next round starts.",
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
      title: "Remove round " + (confirm.target?.round.number ?? "") + "?",
      message:
        "The solves of this round will be permanently deleted. You can add a round again later, but nothing is restored.",
      label: "Remove",
    },
  }[asked];

  const shown = sheet !== null && sheet.roundId === round?.id ? sheet.kind : null;
  const closeSheet = () => setSheet(null);

  const overlays = (
    <>
      {data !== null && round !== null ? (
        <>
          {shown === "people" ? (
            <AddPeopleSheet
              cubemeetId={cubemeetId}
              roundId={round.id}
              eventCode={round.eventCode}
              onClose={closeSheet}
              onChanged={load}
            />
          ) : null}
          {shown === "edit" ? (
            <EditRoundSheet
              round={round}
              statuses={allowedStatuses(round, frame?.rounds ?? [], frame?.status ?? "ongoing")}
              onClose={closeSheet}
              onSaved={() => {
                closeSheet();
                void load();
              }}
              onReload={load}
            />
          ) : null}
          {shown === "review" && data.review ? (
            <AdvancementSheet
              roundId={round.id}
              nextNumber={round.number + 1}
              people={data.rows}
              rows={data.review}
              onClose={closeSheet}
              onChanged={() => {
                void load();
                onAdvanced?.();
              }}
            />
          ) : null}
          {shown === "scrambles" && data.scrambles ? (
            <ScramblesSheet
              roundId={round.id}
              eventCode={round.eventCode}
              attempts={FORMAT_ATTEMPTS[round.format]}
              hidden={round.status === "upcoming" || frame?.status === "upcoming"}
              data={data.scrambles}
              people={data.rows}
              onClose={closeSheet}
              onChanged={load}
            />
          ) : null}
          {entry !== null && entry.roundId === round.id ? (
            <EntrySheet
              key={entry.row.profileId}
              roundId={round.id}
              profileId={entry.row.profileId}
              eventCode={round.eventCode}
              name={entry.row.name}
              required={entry.row.required}
              organizer={data.organizer}
              completed={round.status === "completed"}
              onClose={() => setEntry(null)}
              onChanged={load}
            />
          ) : null}
        </>
      ) : null}
      <ConfirmDialog
        {...confirm.dialog}
        tone={asked === "complete" ? "primary" : "danger"}
        title={question.title}
        message={question.message}
        confirmLabel={question.label}
      />
    </>
  );

  return {
    frame,
    data,
    round,
    summary,
    body,
    list,
    footer,
    overlays,
    outOfDate: failed && data !== null,
    load,
  };
}
