import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListRow } from "@/components/ui/list-row";
import { Presence } from "@/components/ui/presence";
import { Sheet } from "@/components/ui/sheet";
import { Stepper } from "@/components/ui/stepper";
import { useConfirmAction } from "@/components/ui/use-confirm-action";

import { EventIcon } from "./event-icon";
import { newRound, roundCount, type EventPlan, type PlannedRound } from "./event-plan";
import { AdvanceChoice, FormatChoice } from "./live/round-choices";
import { formatName, type QualifyRule } from "./rounds-api";
import { colors } from "@/theme/colors";

function goesOn({ method, value }: QualifyRule): string {
  if (method === "all") return "everyone goes on";
  return (
    "top " + value + (method === "top_percent" ? "%" : "") + (value === 1 ? " goes on" : " go on")
  );
}

// The format of one round and who goes on from it. From the last round nobody does.
function PlannedRoundSheet({
  name,
  round,
  isLast,
  onClose,
  onDone,
}: {
  name: string;
  round: PlannedRound;
  isLast: boolean;
  onClose: () => void;
  onDone: (round: PlannedRound) => void;
}) {
  const [draft, setDraft] = useState(round);
  return (
    <Sheet
      visible
      title={name}
      onClose={onClose}
      save={{ label: "Done", onPress: () => onDone(draft) }}
    >
      <View className="gap-6">
        <FormatChoice
          value={draft.format}
          onChange={(format) => setDraft((old) => ({ ...old, format }))}
        />
        {isLast ? null : (
          <AdvanceChoice
            value={draft.rule}
            onChange={(rule) => setDraft((old) => ({ ...old, rule }))}
          />
        )}
      </View>
    </Sheet>
  );
}

// How many rounds a planned event has, and each of them. Only the check hands the changes back.
export function PlannedRoundsSheet({
  event,
  onClose,
  onChange,
  onRemove,
}: {
  event: EventPlan;
  onClose: () => void;
  onChange: (rounds: PlannedRound[]) => void;
  onRemove: () => void;
}) {
  const [rounds, setRounds] = useState(event.rounds);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const remove = useConfirmAction<true>(() => ({ ok: true }), onRemove);
  const count = rounds.length;
  const nameOf = (index: number) => (index === count - 1 ? "Final" : "Round " + (index + 1));

  return (
    <Sheet
      visible
      title={event.name}
      onClose={onClose}
      save={{
        label: "Done",
        onPress: () => {
          onChange(rounds);
          onClose();
        },
      }}
    >
      <View className="gap-3.5">
        <Stepper
          text={roundCount(count)}
          lessLabel="Fewer rounds"
          moreLabel="More rounds"
          canLess={count > 1}
          onLess={() => setRounds((old) => old.slice(0, -1))}
          onMore={() => setRounds((old) => [...old, newRound(event.code)])}
        />
        <View>
          {rounds.map((round, index) => (
            <ListRow
              key={index}
              symbol={<EventIcon code={event.code} size={24} color={colors.primary} hidden />}
              title={nameOf(index)}
              detail={
                formatName(round.format) + (index === count - 1 ? "" : ", " + goesOn(round.rule))
              }
              onPress={() => setOpenIndex(index)}
              last={index === count - 1}
            />
          ))}
        </View>
        <Button
          label={"Remove " + event.name}
          variant="danger"
          large
          onPress={() => remove.ask(true)}
        />
      </View>

      <Presence>
        {openIndex !== null ? (
          <PlannedRoundSheet
            name={nameOf(openIndex)}
            round={rounds[openIndex]}
            isLast={openIndex === count - 1}
            onClose={() => setOpenIndex(null)}
            onDone={(round) => {
              setRounds((old) => old.map((item, index) => (index === openIndex ? round : item)));
              setOpenIndex(null);
            }}
          />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...remove.dialog}
        title={"Remove " + event.name + "?"}
        message="Its rounds go too. You can add it again."
        confirmLabel="Remove"
      />
    </Sheet>
  );
}
