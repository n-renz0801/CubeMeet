import { useState } from "react";
import { Text, View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Button } from "@/components/ui/button";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Switch } from "@/components/ui/switch";
import { TextField } from "@/components/ui/text-field";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";

import { PickerPanel } from "./picker-panel";
import type { ManualOverride, Registration } from "./registration-api";
import { updateRegistrationSettings } from "./registration-settings-api";
import { useRegistration } from "./use-registration";
import { clockOf, dayOf } from "./when-text";

type Choices = {
  capacity: number | null;
  deadline: Date | null;
  override: ManualOverride | null;
};
// Answers with what went wrong, or null.
type Save = (change: Partial<Choices>) => Promise<string | null>;

function LimitSheet({
  registration,
  save,
  onClose,
}: {
  registration: Registration;
  save: Save;
  onClose: () => void;
}) {
  const { capacity, participantCount } = registration;
  const [text, setText] = useState(capacity === null ? "" : String(capacity));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const limit = Number(text);
  const valid = text !== "" && limit > 0;

  async function onSave() {
    setSaving(true);
    const message = await save({ capacity: limit });
    setSaving(false);
    if (message === null) onClose();
    else setProblem(message);
  }

  return (
    <Sheet
      visible
      title="Limit"
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <Button
          label="Save"
          large
          loading={saving}
          disabled={!valid || limit === capacity}
          onPress={() => void onSave()}
        />
      }
    >
      <View className="gap-4">
        {problem !== null ? <Note kind="problem" text={problem} /> : null}
        <TextField
          label="People at most"
          value={text}
          onChangeText={(next) => setText(next.replace(/\D/g, ""))}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
          editable={!saving}
          error={text !== "" && limit === 0 ? "At least 1." : null}
          hint={
            valid && limit < participantCount
              ? participantCount + " are going already. They all stay."
              : null
          }
        />
      </View>
    </Sheet>
  );
}

// Tomorrow at 5 PM, when nothing was chosen yet.
function tomorrow(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(17, 0, 0, 0);
  return date;
}

function DeadlineSheet({
  registration,
  save,
  onClose,
}: {
  registration: Registration;
  save: Save;
  onClose: () => void;
}) {
  const [before] = useState(() =>
    registration.deadline === null ? null : new Date(registration.deadline),
  );
  const [value, setValue] = useState(() => before ?? tomorrow());
  const [panel, setPanel] = useState<"date" | "time" | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function pick(mode: "date" | "time", picked: Date) {
    const day = mode === "date" ? picked : value;
    const time = mode === "time" ? picked : value;
    setProblem(null);
    setValue(
      new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        time.getHours(),
        time.getMinutes(),
      ),
    );
  }

  async function onSave() {
    if (value.getTime() <= Date.now()) {
      setProblem("That time has passed. Pick a later one.");
      return;
    }
    setSaving(true);
    const message = await save({ deadline: value });
    setSaving(false);
    if (message === null) onClose();
    else setProblem(message);
  }

  const iso = value.toISOString();
  const open = (next: "date" | "time") => setPanel((current) => (current === next ? null : next));

  return (
    <Sheet
      visible
      title="Close by itself"
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <Button
          label="Save"
          large
          loading={saving}
          disabled={before !== null && value.getTime() === before.getTime()}
          onPress={() => void onSave()}
        />
      }
    >
      {problem !== null ? <Note kind="problem" text={problem} /> : null}
      <ListRow title="Date" value={dayOf(iso)} disabled={saving} onPress={() => open("date")} />
      <ListRow
        title="Time"
        value={clockOf(iso)}
        disabled={saving}
        last
        onPress={() => open("time")}
      />
      {panel !== null ? (
        <PickerPanel
          key={panel}
          mode={panel}
          value={value}
          onPick={(picked) => pick(panel, picked)}
          onClose={() => setPanel(null)}
        />
      ) : null}
      {registration.participantCount > 0 ? (
        <Text className="type-body-small pt-3 text-muted">Everyone going gets a message.</Text>
      ) : null}
    </Sheet>
  );
}

type Part = "open" | "limit" | "deadline";

// Three switches that save at once. The deadline only says when it closes by itself: "Open" is the
// one place that says whether people can join now.
function Settings({
  cubemeetId,
  registration,
  refresh,
}: {
  cubemeetId: string;
  registration: Registration;
  refresh: () => Promise<void>;
}) {
  // The switch that was just turned and where to, until the page has it.
  const [turning, setTurning] = useState<{ part: Part; on: boolean } | null>(null);
  const [sheet, setSheet] = useState<"limit" | "deadline" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { state, capacity, deadline, participantCount, manualOverride } = registration;

  // Whatever is not changed goes back as it was, so another deadline never opens a registration that
  // was closed by hand.
  const save: Save = async (change) => {
    const next: Choices = {
      capacity,
      deadline: deadline === null ? null : new Date(deadline),
      override: manualOverride,
      ...change,
    };
    const result = await updateRegistrationSettings(
      cubemeetId,
      next.capacity,
      next.deadline,
      next.override,
    );
    await refresh();
    return result.ok ? null : result.message;
  };

  async function turn(part: Part, on: boolean) {
    setProblem(null);
    if (on && part !== "open") {
      setSheet(part);
      return;
    }
    setTurning({ part, on });
    const change: Partial<Choices> =
      part === "open"
        ? { override: on ? "open" : "closed" }
        : part === "limit"
          ? { capacity: null }
          : { deadline: null };
    setProblem(await save(change));
    setTurning(null);
  }

  const isOn = (part: Part, now: boolean) => (turning?.part === part ? turning.on : now);
  const right = (part: Part, label: string, now: boolean) => (
    <Switch
      label={label}
      on={isOn(part, now)}
      locked={turning !== null}
      onChange={(on) => void turn(part, on)}
    />
  );
  const isOpen = state === "open" || state === "full";

  return (
    <>
      {problem !== null ? (
        <View className="pb-2">
          <Note kind="problem" text={problem} />
        </View>
      ) : null}
      <ListRow
        icon="addperson"
        title="Open"
        detail={participantCount + " going" + (state === "full" ? ", full" : "")}
        on={isOn("open", isOpen)}
        disabled={turning !== null}
        onPress={() => void turn("open", !isOpen)}
      />
      <ListRow
        icon="people"
        title="Limit"
        detail={
          capacity === null
            ? "No limit"
            : capacity + (capacity === 1 ? " person at most" : " people at most")
        }
        onPress={() => setSheet("limit")}
        right={right("limit", "Limit", capacity !== null)}
      />
      <ListRow
        icon="watch"
        title="Close by itself"
        detail={
          deadline === null
            ? "No date yet"
            : (registration.deadlineInPast ? "Was " : "") +
              dayOf(deadline) +
              ", " +
              clockOf(deadline)
        }
        onPress={() => setSheet("deadline")}
        right={right("deadline", "Close by itself", deadline !== null)}
        last
      />
      <Presence>
        {sheet === "limit" ? (
          <LimitSheet registration={registration} save={save} onClose={() => setSheet(null)} />
        ) : null}
      </Presence>
      <Presence>
        {sheet === "deadline" ? (
          <DeadlineSheet registration={registration} save={save} onClose={() => setSheet(null)} />
        ) : null}
      </Presence>
    </>
  );
}

// Who may join, how many and until when. The creator and the organizers can change it until the
// Cubemeet is finished (the database says so with `canManage`).
export function RegistrationSettingsScreen({ cubemeetId }: { cubemeetId: string }) {
  const { load, refresh, retry } = useRegistration(cubemeetId, 0);
  const pull = usePullRefresh(refresh);

  return (
    <Page
      toolbar={
        <Toolbar
          title="Registration"
          onBack={() => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } })}
        />
      }
      {...pull}
    >
      {load.kind === "loading" ? (
        <LoadingRows label="Loading the registration" rows={3} />
      ) : load.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load the registration"} onRetry={retry} />
      ) : load.registration.canManage ? (
        <Arrive>
          <Settings cubemeetId={cubemeetId} registration={load.registration} refresh={refresh} />
        </Arrive>
      ) : (
        <StateBlock
          art="search"
          title={"You can\u2019t change this"}
          line="Only organizers can, until the Cubemeet is finished."
        />
      )}
    </Page>
  );
}
