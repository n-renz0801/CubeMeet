import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { feel } from "@/lib/feel";

import { EventTile, EventTiles } from "./event-tile";
import { firstNames, listNames } from "./live/names";
import type { Participant } from "./participants-api";
import { removeParticipantEvent } from "./remove-participant-api";
import { countSolvesOf, solvesLost } from "./solve-counts";

// One person, behind the three dots: a tap takes them out of an event, the check saves it. The parent
// gives it a new `key` each time it opens.
export function ParticipantRemovalSheet({
  cubemeetId,
  visible,
  person,
  onClose,
  onDismissed,
  onChanged,
  onRemove,
}: {
  cubemeetId: string;
  visible: boolean;
  person: Participant;
  onClose: () => void;
  // iOS only: the sheet has left the screen, so another modal can open.
  onDismissed: () => void;
  // Some events were taken away, or the page was out of date.
  onChanged: () => void;
  // Out of the whole Cubemeet, with what is lost.
  onRemove: (lost: string | null) => void;
}) {
  const [out, setOut] = useState<ReadonlySet<string>>(new Set());
  const [counts, setCounts] = useState<Map<string, number> | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const { id, name, events } = person;
  const first = firstNames([name], [name])[0];
  const leaving = events.filter((event) => out.has(event.code));
  const lost = solvesLost(
    counts,
    leaving.map((event) => event.code),
    "there",
  );

  useEffect(() => {
    let active = true;
    void countSolvesOf(cubemeetId, id).then((result) => {
      if (active) setCounts(result);
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, id]);

  async function save(): Promise<{ ok: boolean; message?: string }> {
    setProblem(null);
    setSaving(true);
    for (const event of leaving) {
      const result = await removeParticipantEvent(cubemeetId, id, event.code);
      if (!result.ok) {
        setSaving(false);
        // Some of it may be saved already.
        onChanged();
        return result;
      }
    }
    setSaving(false);
    return { ok: true };
  }

  function saved() {
    onChanged();
    onClose();
  }

  const ask = useConfirmAction<"save" | "discard">(
    (kind) => (kind === "save" ? save() : { ok: true }),
    (kind) => (kind === "save" ? saved() : onClose()),
  );

  function onSave() {
    if (lost !== null) {
      ask.ask("save");
      return;
    }
    void save().then((result) => {
      if (result.ok) {
        feel.done();
        saved();
      } else setProblem(result.message ?? null);
    });
  }

  function toggle(code: string) {
    setOut((old) => {
      const next = new Set(old);
      if (!next.delete(code)) next.add(code);
      return next;
    });
  }

  const discards = ask.target === "discard";

  return (
    <Sheet
      visible={visible}
      title={name}
      onDismiss={onDismissed}
      onClose={() => {
        if (saving) return;
        if (leaving.length > 0) ask.ask("discard");
        else onClose();
      }}
      save={
        events.length > 0
          ? { onPress: onSave, disabled: leaving.length === 0, loading: saving }
          : undefined
      }
      footer={
        <Button
          label="Remove from Cubemeet"
          variant="danger"
          large
          disabled={saving}
          onPress={() => onRemove(solvesLost(counts, null, "here"))}
        />
      }
    >
      <View className="gap-4">
        {problem !== null ? <Note kind="problem" text={problem} /> : null}
        <Text className="type-body-regular text-muted">
          {events.length > 0
            ? "Tap an event to take " + first + " out of it."
            : first + " is in no event."}
        </Text>
        {events.length > 0 ? (
          <EventTiles>
            {events.map((event) => (
              <EventTile
                key={event.code}
                event={{ ...event, sortOrder: 0, isActive: true, isEnded: false }}
                on={!out.has(event.code)}
                picks
                disabled={saving}
                onPress={() => toggle(event.code)}
              />
            ))}
          </EventTiles>
        ) : null}
      </View>
      <ConfirmDialog
        {...ask.dialog}
        title={
          discards
            ? "Discard changes?"
            : "Take " + first + " out of " + listNames(leaving.map((event) => event.name)) + "?"
        }
        message={discards ? "Your changes are not saved yet." : (lost ?? undefined)}
        confirmLabel={discards ? "Discard" : "Take out"}
        cancelLabel={discards ? "Keep editing" : "Cancel"}
      />
    </Sheet>
  );
}
