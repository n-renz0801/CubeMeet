import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { ActionBar, type BarAction } from "@/components/ui/action-bar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import type { ScreenList } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { StatusChip } from "@/components/ui/status-chip";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { colors } from "@/theme/colors";

import { AddPeopleSheet } from "./add-people-sheet";
import { EditRoundSheet } from "./edit-round-sheet";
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
  type Round,
} from "./rounds-api";
import type { ScrambleData } from "./scrambles-api";
import { ScramblesSheet } from "./scrambles-sheet";
import { useRound } from "./use-round";

type SheetKind = "people" | "edit" | "scrambles";
type Question = { kind: "reset" | "remove"; round: Round };

// How many attempts of the round have their scramble.
function scramblesReady(data: ScrambleData, attempts: number): number {
  return data.items.filter(
    (item) => item.profileId === null && item.attempt !== null && item.attempt <= attempts,
  ).length;
}

// One round of a Cubemeet that has not started yet or is finished, for its own screen (`RoundScreen`).
// A live one has its rounds on the Cubemeet page (`live/live-cubemeet.tsx`). `summary` is its status and
// format, `body` what stands above the people, `list` the people, and `overlays` its sheets and dialogs.
export function useRoundPanel({
  cubemeetId,
  roundId,
  onRemoved,
}: {
  cubemeetId: string;
  roundId: string;
  onRemoved: () => void;
}) {
  const { frame, data, failed, load, retry } = useRound(cubemeetId, roundId);
  // What is open, with the round it is about: a switch to another round closes it.
  const [sheet, setSheet] = useState<{ kind: SheetKind; roundId: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useRoundLive(cubemeetId, roundId, load);

  const confirm = useConfirmAction<Question>(
    async ({ kind, round }) => {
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
  let summary: ReactNode = null;
  let list: ScreenList<ResultRow> | undefined;

  if (data === null) {
    body = failed ? (
      <ErrorBlock title={"Couldn\u2019t load results"} onRetry={retry} />
    ) : (
      <RowSkeleton label="Loading results" rows={4} />
    );
  } else if (round === null) {
    body = (
      <StateBlock
        icon="layers"
        title="This round was removed"
        line={"It isn\u2019t on this Cubemeet any more."}
      />
    );
  } else if (round !== null) {
    const open = (kind: SheetKind) => setSheet({ kind, roundId: round.id });
    const name = "round " + round.number;
    const required = FORMAT_ATTEMPTS[round.format];
    const ready = data.scrambles ? scramblesReady(data.scrambles, required) : required;
    const averaged = hasAverage(round.format);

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
            <Text className="flex-1 font-body text-sm text-muted">{ruleText(round.rule)}</Text>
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
          />
        ),
      };
    }
  }

  const asked = confirm.target?.kind ?? "reset";
  const question = {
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
        </>
      ) : null}
      <ConfirmDialog
        {...confirm.dialog}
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
    overlays,
    outOfDate: failed && data !== null,
    load,
  };
}
