import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon, type IconName } from "@/components/ui/icon";
import { Note } from "@/components/ui/note";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { Sheet } from "@/components/ui/sheet";
import { useThumb } from "@/components/ui/use-thumb";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { AddRoundSheet } from "../add-round-sheet";
import { removeEvent, type CubemeetEvent } from "../events-api";
import { resetRoundSolves } from "../round-entries-api";
import { fetchRoundResults } from "../round-results-api";
import {
  changeRoundFormat,
  FORMAT_ATTEMPTS,
  formatName,
  inWords,
  removeRound,
  roundName,
  setRoundQualification,
  type QualifyRule,
  type Round,
  type RoundFormat,
} from "../rounds-api";

import { AdvanceChoice, FormatChoice } from "./round-choices";

type Draft = { format: RoundFormat; rule: QualifyRule };
type Count = { solves: number; people: number };
type Question = { kind: "format" | "reset" | "round" | "event" | "discard"; round: Round };

function changedFormat(round: Round, draft: Draft | undefined): boolean {
  return draft !== undefined && draft.format !== round.format;
}

function changedRule(round: Round, draft: Draft | undefined): boolean {
  return (
    draft !== undefined &&
    (draft.rule.method !== round.rule.method || draft.rule.value !== round.rule.value)
  );
}

function plural(count: number, one: string, many: string): string {
  return count + " " + (count === 1 ? one : many);
}

function formatQuestion(round: Round, name: string, format: RoundFormat) {
  const before = FORMAT_ATTEMPTS[round.format];
  const after = FORMAT_ATTEMPTS[format];
  const word = formatName(format).toLowerCase();
  return {
    title: "Make " + inWords(name) + " " + (word.startsWith("a") ? "an " : "a ") + word + "?",
    message:
      after < before
        ? (after === 1
            ? "Only the first solve counts"
            : "Only the first " + after + " solves count") +
          ", so the ranking may change. The others are kept."
        : after > before
          ? "Everyone then needs " + after + " solves, and the ranking may change."
          : "The solves are kept, but the ranking may change.",
    label: "Change",
  };
}

// The rounds of the event as a switch on white. From four the names get short, from six it slides.
function RoundTabs({
  rounds,
  selected,
  onSelect,
}: {
  rounds: Round[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const short = rounds.length > 3;
  // Equal parts would cut a name on a very small phone or in large text.
  const { width, fontScale } = useWindowDimensions();
  const even = !short && width >= 350 && fontScale <= 1.15;
  const thumb = useThumb(selected);
  return (
    <View
      accessibilityRole="tablist"
      className="flex-1 overflow-hidden rounded-full bg-bone p-[3px]"
    >
      <ScrollView
        horizontal
        scrollEnabled={rounds.length > 5}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {thumb.place ? (
          <Animated.View
            style={[
              { borderRadius: 20, backgroundColor: colors.primary, pointerEvents: "none" },
              thumb.style,
            ]}
          />
        ) : null}
        {rounds.map((round) => {
          const on = round.id === selected;
          const name = roundName(round, rounds);
          const named = !short || on || name === "Final";
          const done = round.status === "completed";
          return (
            <Pressable
              key={round.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={name + (done ? ", finished" : "")}
              onPress={() => {
                if (!on) feel.tick();
                onSelect(round.id);
              }}
              onLayout={thumb.measure(round.id)}
              hitSlop={{ top: 3, bottom: 3 }}
              style={[
                even ? { flex: 1 } : { flexGrow: 1, minWidth: 44 },
                on && !thumb.ready && { backgroundColor: colors.primary },
              ]}
              className={
                "h-10 flex-row items-center justify-center gap-[5px] rounded-full px-1 " +
                (on ? "" : "active:bg-line")
              }
            >
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                textBreakStrategy="simple"
                className={
                  "type-label-control shrink px-px " + (on ? "text-on-primary" : "text-neutral")
                }
              >
                {named ? name : String(round.number)}
              </Text>
              {done && named ? (
                <Icon name="check" size={14} color={on ? colors.onPrimary : colors.neutral} />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function RedRow({
  icon,
  label,
  line,
  onPress,
}: {
  icon: IconName;
  label: string;
  line: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[60px] flex-row items-center gap-3.5 px-4 active:bg-line"
    >
      <Icon name={icon} size={26} color={colors.error} />
      <Text className="type-body-name flex-1 text-error">{label}</Text>
      {line ? <View className="absolute bottom-0 left-14 right-0 h-px bg-line" /> : null}
    </Pressable>
  );
}

// Everything about the rounds of one event, behind the pencil: format, who advances, reset and remove.
// Changes wait for the check at the top; whatever deletes something asks first.
export function RoundsSheet({
  cubemeetId,
  event,
  rounds,
  roundId,
  onClose,
  onChanged,
  onSaved,
}: {
  cubemeetId: string;
  event: CubemeetEvent;
  // The rounds of this event, in order.
  rounds: Round[];
  // The round to open on.
  roundId: string;
  onClose: () => void;
  // Read everything again; the sheet stays open.
  onChanged: () => void;
  // The same, and the sheet is done.
  onSaved: () => void;
}) {
  const [chosen, setChosen] = useState(roundId);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [counts, setCounts] = useState<Record<string, Count>>({});
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const round = rounds.find((item) => item.id === chosen) ?? rounds[rounds.length - 1];
  const openId = round?.id;

  // How much a reset or another format touches.
  useEffect(() => {
    if (!openId) return;
    let active = true;
    void fetchRoundResults(openId).then((results) => {
      if (!active || !results.ok) return;
      const solved = results.rows.filter((row) => row.attempts.length > 0);
      const solves = solved.reduce((sum, row) => sum + row.attempts.length, 0);
      setCounts((old) => ({ ...old, [openId]: { solves, people: solved.length } }));
    });
    return () => {
      active = false;
    };
  }, [openId]);

  const changed = rounds.filter(
    (item) => changedFormat(item, drafts[item.id]) || changedRule(item, drafts[item.id]),
  );

  async function save(): Promise<{ ok: boolean; message: string }> {
    setMessage(null);
    setSaving(true);
    for (const item of changed) {
      const draft = drafts[item.id];
      let result: { ok: true } | { ok: false; message: string } = { ok: true };
      if (changedFormat(item, draft)) result = await changeRoundFormat(item.id, draft.format);
      if (result.ok && changedRule(item, draft)) {
        result = await setRoundQualification(item.id, draft.rule);
      }
      if (!result.ok) {
        setSaving(false);
        setMessage(result.message);
        // Some of it may be saved already.
        onChanged();
        return result;
      }
    }
    setSaving(false);
    return { ok: true, message: "" };
  }

  async function act({ kind, round: target }: Question) {
    if (kind === "format") return save();
    const result =
      kind === "reset"
        ? await resetRoundSolves(target.id)
        : kind === "round"
          ? await removeRound(target.id)
          : await removeEvent(cubemeetId, event.code);
    if (!result.ok && result.stale) onChanged();
    return result;
  }

  const ask = useConfirmAction<Question>(
    (question) => (question.kind === "discard" ? { ok: true } : act(question)),
    ({ kind, round: target }) => {
      if (kind === "discard") onClose();
      else if (kind === "reset") {
        setCounts((old) => ({ ...old, [target.id]: { solves: 0, people: 0 } }));
        onChanged();
      } else if (kind === "round" && rounds.length > 1) {
        setDrafts((old) => ({ ...old, [target.id]: { format: target.format, rule: target.rule } }));
        onChanged();
      } else onSaved();
    },
  );

  if (!round) return null;

  const name = roundName(round, rounds);
  const isLast = name === "Final";
  const draft = drafts[round.id] ?? { format: round.format, rule: round.rule };
  const count = counts[round.id];
  const edit = (part: Partial<Draft>) =>
    setDrafts((old) => ({ ...old, [round.id]: { ...draft, ...part } }));

  function onSave() {
    // Another format for a round with solves asks first, for the first such round.
    const risky = changed.find(
      (item) =>
        changedFormat(item, drafts[item.id]) &&
        item.status !== "upcoming" &&
        (counts[item.id]?.solves ?? 1) > 0,
    );
    if (risky) ask.ask({ kind: "format", round: risky });
    else
      void save().then((result) => {
        if (!result.ok) return;
        feel.done();
        onSaved();
      });
  }

  const target = ask.target?.round ?? round;
  const targetName = roundName(target, rounds);
  const lost = counts[target.id] ?? { solves: 0, people: 0 };
  const questions: Record<Question["kind"], { title: string; message: string; label: string }> = {
    format: formatQuestion(target, targetName, drafts[target.id]?.format ?? target.format),
    reset: {
      title: "Reset " + inWords(targetName) + "?",
      message:
        "This deletes " +
        plural(lost.solves, "solve", "solves") +
        " from " +
        plural(lost.people, "person", "people") +
        " for good. Everyone stays in the round.",
      label: "Reset",
    },
    round: {
      title: "Remove " + inWords(targetName) + "?",
      message: "Any solves in it are deleted for good. You can add a round again later.",
      label: "Remove",
    },
    event: {
      title: "Remove " + event.name + "?",
      message:
        "This deletes " +
        (rounds.length === 1 ? "its round" : "its " + rounds.length + " rounds") +
        " and every solve in " +
        (rounds.length === 1 ? "it" : "them") +
        " for good. The people stay in the Cubemeet.",
      label: "Remove",
    },
    discard: {
      title: "Discard changes?",
      message: "Your changes are not saved yet.",
      label: "Discard",
    },
  };
  const kind = ask.target?.kind ?? "reset";
  const question = questions[kind];

  return (
    <Sheet
      visible
      title="Rounds"
      tall
      onClose={() => {
        if (saving) return;
        if (changed.length > 0) ask.ask({ kind: "discard", round });
        else onClose();
      }}
      save={{
        label: "Save",
        onPress: onSave,
        disabled: changed.length === 0,
        loading: saving,
      }}
    >
      <View className="gap-6 pb-2">
        {message ? <Note kind="problem" text={message} /> : null}
        <View className="flex-row items-center gap-2">
          <RoundTabs rounds={rounds} selected={round.id} onSelect={setChosen} />
          <RoundButton
            icon="plus"
            size={46}
            label="Add a round"
            disabled={saving}
            onPress={() => setAdding(true)}
          />
        </View>
        <FormatChoice
          value={draft.format}
          disabled={saving}
          onChange={(format) => edit({ format })}
        />
        {isLast ? null : (
          <AdvanceChoice value={draft.rule} disabled={saving} onChange={(rule) => edit({ rule })} />
        )}
        <View className="overflow-hidden rounded-card bg-tint">
          {count !== undefined && count.solves > 0 ? (
            <RedRow
              icon="reset"
              label={"Reset " + name}
              line
              onPress={() => ask.ask({ kind: "reset", round })}
            />
          ) : null}
          {isLast ? (
            <RedRow
              icon="minus"
              label={"Remove " + name}
              line
              onPress={() => ask.ask({ kind: "round", round })}
            />
          ) : null}
          <RedRow
            icon="trash"
            label={"Remove " + event.name}
            line={false}
            onPress={() => ask.ask({ kind: "event", round })}
          />
        </View>
      </View>
      <Presence>
        {adding ? (
          <AddRoundSheet
            cubemeetId={cubemeetId}
            eventCode={event.code}
            nextNumber={rounds[rounds.length - 1].number + 1}
            onClose={() => setAdding(false)}
            onAdded={(id) => {
              setChosen(id);
              onChanged();
            }}
            onStale={onChanged}
          />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...ask.dialog}
        tone={kind === "format" ? "primary" : "danger"}
        title={question.title}
        message={question.message}
        confirmLabel={question.label}
        cancelLabel={kind === "discard" ? "Keep editing" : "Cancel"}
      />
    </Sheet>
  );
}
