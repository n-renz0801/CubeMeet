import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, LoadingBlock, StateBlock } from "@/components/ui/state-block";
import { TextField } from "@/components/ui/text-field";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";
import { colors } from "@/theme/colors";

import { formatDateShort, fromLocalDate } from "./dates-model";
import { PickerPanel } from "./picker-panel";
import type { Registration } from "./registration-api";
import { updateRegistrationSettings } from "./registration-settings-api";
import { formatFieldTime } from "./time-zones";
import { useRegistration } from "./use-registration";

// The time field only needs room for "5:00 PM"; the rest goes to the date.
const TIME_FIELD_WIDTH = 116;

type IoniconName = ComponentProps<typeof Ionicons>["name"];
type Choice = "open" | "closed";
type PanelKey = "date" | "time";

function goBack(cubemeetId: string) {
  goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } });
}

// Tomorrow at 5:00 PM in the phone's time zone: where the pickers start when there is no deadline.
function defaultDeadline(nowMs: number): Date {
  const date = new Date(nowMs);
  date.setDate(date.getDate() + 1);
  date.setHours(17, 0, 0, 0);
  return date;
}

// A tappable field that opens a picker (same look as the fields of the Dates sheet).
function PickerField({
  icon,
  label,
  text,
  placeholder,
  active,
  wide = false,
  onPress,
}: {
  icon: IoniconName;
  label: string;
  text: string | null;
  placeholder: string;
  active: boolean;
  wide?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ", " + (text ?? "not set")}
      accessibilityState={{ expanded: active }}
      onPress={onPress}
      className="active:opacity-70"
      style={{
        ...(wide ? { flex: 1 } : { width: TIME_FIELD_WIDTH }),
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        backgroundColor: colors.tint,
        borderRadius: 10,
        borderCurve: "continuous",
        borderWidth: active ? 2 : 1,
        borderColor: active ? colors.primary : colors.line,
      }}
    >
      <Ionicons name={icon} size={20} color={colors.navy} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.9}
        className="flex-1 font-body-medium text-base"
        style={{ color: text !== null ? colors.ink : colors.muted }}
      >
        {text ?? placeholder}
      </Text>
    </Pressable>
  );
}

function GroupHeading({
  title,
  canClear = false,
  onClear,
}: {
  title: string;
  canClear?: boolean;
  onClear?: () => void;
}) {
  return (
    <View className="mb-2 min-h-[28px] flex-row items-center justify-between">
      <Text accessibilityRole="header" className="font-body-semibold text-base text-ink">
        {title}
      </Text>
      {canClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Clear " + title.toLowerCase()}
          onPress={onClear}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="min-h-[44px] justify-center px-1 active:opacity-70"
        >
          <Text className="font-body-medium text-sm text-primary">Clear</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function GroupDivider() {
  return <View className="my-4 h-px bg-line" />;
}

// The Open and Closed switch (same look as the Received and Sent switch of the Friends screen).
function ChoiceSwitch({ value, onChange }: { value: Choice; onChange: (choice: Choice) => void }) {
  const options: { key: Choice; label: string }[] = [
    { key: "open", label: "Open" },
    { key: "closed", label: "Closed" },
  ];
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-2xl bg-primary/10 p-1">
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.key)}
            className={
              "min-h-[44px] flex-1 items-center justify-center rounded-lg" +
              (selected ? " bg-card" : " active:bg-primary/10")
            }
          >
            <Text
              className={
                selected ? "font-body-medium text-base" : "font-body-medium text-base text-muted"
              }
              style={selected ? { color: colors.navy } : undefined}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// The form, shown once the current settings are loaded. It starts from those settings and the Save
// button stays off until something changes.
//
// The Open and Closed switch is the one place that says whether people can register; the deadline
// only sets when it closes by itself. What is sent to the database:
// - Switch not touched: the current manual switch goes back unchanged, so changing only the
//   deadline never reopens a registration that was closed by hand (PRD 6.3), and a registration
//   closed by its deadline stays "following the rules".
// - Switch touched: Closed is closed by hand; Open is "reopened by hand" when the deadline has
//   already passed and simply "following the rules" otherwise.
function SettingsForm({
  cubemeetId,
  registration,
}: {
  cubemeetId: string;
  registration: Registration;
}) {
  const [choice, setChoice] = useState<Choice>(
    registration.manualOverride === "closed" ? "closed" : "open",
  );
  const [touched, setTouched] = useState(false);
  const [capacityText, setCapacityText] = useState(
    registration.capacity === null ? "" : String(registration.capacity),
  );
  const [deadline, setDeadline] = useState<Date | null>(
    registration.deadline === null ? null : new Date(registration.deadline),
  );
  const [panel, setPanel] = useState<PanelKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Fixed once, so rendering stays pure.
  const [nowMs] = useState(() => Date.now());

  const deadlinePast = deadline !== null && deadline.getTime() <= nowMs;
  // A registration closed only by its deadline reads as Closed while that deadline stands and as
  // Open as soon as the deadline moves ahead (until the person touches the switch).
  const autoClosed = !touched && registration.state === "deadline_passed";
  const shown: Choice = autoClosed ? (deadlinePast ? "closed" : "open") : choice;
  const initialShown: Choice =
    registration.state === "closed" || registration.state === "deadline_passed" ? "closed" : "open";

  const trimmed = capacityText.trim();
  const capacityNumber = trimmed === "" ? null : Number(trimmed);
  const capacityInvalid =
    capacityNumber !== null && (!Number.isInteger(capacityNumber) || capacityNumber < 1);
  const deadlineChanged =
    (deadline === null ? null : deadline.getTime()) !==
    (registration.deadline === null ? null : Date.parse(registration.deadline));
  const changed =
    capacityNumber !== registration.capacity ||
    deadlineChanged ||
    (touched && shown !== initialShown);
  const canSave = changed && !capacityInvalid && !saving;
  const { leave, dialog } = useDiscardGuard({ changed, busy: saving });

  let caption: string;
  if (shown === "closed") {
    caption = "Nobody can register while it is closed.";
  } else if (deadlinePast) {
    caption = "Open by hand. The deadline has passed, but people can still register.";
  } else {
    caption = "People can register until the limit is reached or the deadline passes.";
  }

  function chooseSwitch(next: Choice) {
    setTouched(true);
    setChoice(next);
  }

  function pickerValue(): Date {
    return deadline ?? defaultDeadline(nowMs);
  }

  function pick(mode: PanelKey, picked: Date) {
    const base = deadline ?? defaultDeadline(nowMs);
    if (mode === "date") {
      setDeadline(
        new Date(
          picked.getFullYear(),
          picked.getMonth(),
          picked.getDate(),
          base.getHours(),
          base.getMinutes(),
        ),
      );
    } else {
      setDeadline(
        new Date(
          base.getFullYear(),
          base.getMonth(),
          base.getDate(),
          picked.getHours(),
          picked.getMinutes(),
        ),
      );
    }
  }

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    let override: "open" | "closed" | null;
    if (!touched) {
      override = registration.manualOverride;
    } else if (choice === "closed") {
      override = "closed";
    } else {
      override = deadline !== null && deadline.getTime() <= Date.now() ? "open" : null;
    }
    const result = await updateRegistrationSettings(cubemeetId, capacityNumber, deadline, override);
    if (result.ok) {
      leave(() => goBack(cubemeetId));
      return;
    }
    setError(result.message);
    setSaving(false);
  }

  const dateText = deadline ? formatDateShort(fromLocalDate(deadline).date) : null;
  const timeText = deadline ? formatFieldTime(deadline.getHours(), deadline.getMinutes()) : null;
  const activePanel = panel;

  return (
    <View>
      <Card padded>
        <GroupHeading title="Registration" />
        <ChoiceSwitch value={shown} onChange={chooseSwitch} />
        <Text accessibilityLiveRegion="polite" className="mt-2 font-body text-sm text-muted">
          {caption}
        </Text>

        <GroupDivider />

        <GroupHeading title="Limit" />
        <TextField
          label="Participant limit"
          value={capacityText}
          onChangeText={(text) => setCapacityText(text.replace(/\D/g, ""))}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="No limit"
          placeholderTextColor={colors.muted}
          error={capacityInvalid ? "Enter a number of 1 or more." : null}
          hint="Leave empty for no limit. Lowering it never removes anyone who registered."
          counter={registration.participantCount + " registered"}
        />

        <GroupDivider />

        <GroupHeading
          title="Deadline"
          canClear={deadline !== null}
          onClear={() => {
            setPanel(null);
            setDeadline(null);
          }}
        />
        <View className="flex-row gap-2">
          <PickerField
            icon="calendar-outline"
            label="Deadline date"
            text={dateText}
            placeholder="Select date"
            active={panel === "date"}
            wide
            onPress={() => setPanel((current) => (current === "date" ? null : "date"))}
          />
          <PickerField
            icon="time-outline"
            label="Deadline time"
            text={timeText}
            placeholder="Time"
            active={panel === "time"}
            onPress={() => setPanel((current) => (current === "time" ? null : "time"))}
          />
        </View>
        {activePanel !== null ? (
          <PickerPanel
            key={activePanel}
            mode={activePanel}
            value={pickerValue()}
            onPick={(picked) => pick(activePanel, picked)}
            onClose={() => setPanel(null)}
          />
        ) : null}
        <Text className="mt-2 font-body text-sm text-muted">
          {deadlinePast
            ? "This time has already passed. Everyone registered is told when the deadline changes."
            : "Shown in your time zone. Everyone registered is told when the deadline changes."}
        </Text>
      </Card>

      {error ? (
        <View className="mt-4">
          <FormError message={error} />
        </View>
      ) : null}

      <View className="mt-4">
        <Button
          label="Save"
          large
          loading={saving}
          disabled={!canSave && !saving}
          onPress={() => void save()}
        />
      </View>
      {dialog}
    </View>
  );
}

// Registration settings: Open or Closed, the participant limit and the deadline. The creator and
// the organizers of an Upcoming or Ongoing Cubemeet can open it (the database says so with
// `canManage`); anyone else sees a short message.
export function RegistrationSettingsScreen({ cubemeetId }: { cubemeetId: string }) {
  const { load, retry } = useRegistration(cubemeetId, 0);

  return (
    <Screen title="Registration settings" onBack={() => goBack(cubemeetId)}>
      {load.kind === "loading" ? (
        <LoadingBlock label="Loading the registration settings" />
      ) : load.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load the settings"} onRetry={retry} />
      ) : load.registration.canManage ? (
        <SettingsForm cubemeetId={cubemeetId} registration={load.registration} />
      ) : (
        <StateBlock
          icon="lock-closed"
          title={"You can\u2019t change these settings"}
          line="Only the creator and the organizers can, and not after the Cubemeet is concluded."
        />
      )}
    </Screen>
  );
}
