import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState, type ComponentProps } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { TextField } from "@/components/ui/text-field";
import { StateBlock } from "@/features/friends/friends-screen";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import { PillButton } from "./cubemeet-parts";
import { formatDateShort, fromLocalDate } from "./dates-model";
import { PickerPanel } from "./picker-panel";
import type { Registration } from "./registration-api";
import { updateRegistrationSettings } from "./registration-settings-api";
import { formatFieldTime } from "./time-zones";
import { useRegistration } from "./use-registration";

// Plain color strings (icons and styles need them): the `primary`, `ink` and `error` tokens, the
// header navy and the field look of the Dates sheet.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const INK = "#151A24";
const GRAY = "#5B6478";
const ERROR = "#C62828";
const ERROR_FILL = "#FDECEC";
const BONE = "#DDE5F7";
const FIELD_FILL = "#EEF2FF";
const FIELD_BORDER = "#C3CDEE";
// The time field only needs room for "5:00 PM"; the rest goes to the date.
const TIME_FIELD_WIDTH = 116;

type IoniconName = ComponentProps<typeof Ionicons>["name"];
type Choice = "open" | "closed";
type PanelKey = "date" | "time";

function goBack(cubemeetId: string) {
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: "/cubemeet", params: { id: cubemeetId } });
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
      style={{
        ...(wide ? { flex: 1 } : { width: TIME_FIELD_WIDTH }),
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        backgroundColor: FIELD_FILL,
        borderRadius: 10,
        borderCurve: "continuous",
        borderWidth: active ? 2 : 1,
        borderColor: active ? PRIMARY : FIELD_BORDER,
      }}
    >
      <Ionicons name={icon} size={20} color={NAVY} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.9}
        className="flex-1 font-body-medium text-base"
        style={{ color: text !== null ? INK : GRAY }}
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
          className="min-h-[44px] justify-center px-1"
        >
          <Text className="font-body-medium text-sm text-primary">Clear</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function GroupDivider() {
  return <View className="my-4 h-px bg-ink/10" />;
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
              "min-h-[44px] flex-1 items-center justify-center rounded-xl" +
              (selected ? " bg-card" : "")
            }
          >
            <Text
              className={
                selected ? "font-body-medium text-base" : "font-body-medium text-base text-gray-600"
              }
              style={selected ? { color: NAVY } : undefined}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <View
      accessibilityRole="alert"
      style={{ backgroundColor: ERROR_FILL, borderRadius: 10, borderCurve: "continuous" }}
      className="flex-row items-center gap-3 px-3 py-3"
    >
      <Ionicons name="alert-circle" size={22} color={ERROR} />
      <Text className="flex-1 font-body-medium text-[15px] leading-5 text-error">{message}</Text>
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
      goBack(cubemeetId);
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
      <View style={CARD_SHADOW} className="rounded-2xl bg-card p-4">
        <GroupHeading title="Registration" />
        <ChoiceSwitch value={shown} onChange={chooseSwitch} />
        <Text accessibilityLiveRegion="polite" className="mt-2 font-body text-sm text-gray-600">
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
          placeholderTextColor={GRAY}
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
        <Text className="mt-2 font-body text-sm text-gray-600">
          {deadlinePast
            ? "This time has already passed. Everyone registered is told when the deadline changes."
            : "Shown in your time zone. Everyone registered is told when the deadline changes."}
        </Text>
      </View>

      {error ? (
        <View className="mt-4">
          <ErrorBox message={error} />
        </View>
      ) : null}

      <View className="mt-4">
        <PillButton
          label="Save"
          variant="primary"
          loading={saving}
          disabled={!canSave && !saving}
          onPress={() => void save()}
        />
      </View>
    </View>
  );
}

function FormSkeleton() {
  return (
    <View
      accessible
      accessibilityLabel="Loading the registration settings"
      accessibilityState={{ busy: true }}
      style={CARD_SHADOW}
      className="gap-4 rounded-2xl bg-card p-4"
    >
      {[0, 1, 2].map((row) => (
        <View key={row} className="gap-2">
          <View style={{ width: "35%", height: 14, borderRadius: 8, backgroundColor: BONE }} />
          <View style={{ width: "100%", height: 48, borderRadius: 10, backgroundColor: BONE }} />
        </View>
      ))}
    </View>
  );
}

// The Registration settings screen (Phase 6 slice 6c, route `/cubemeet-registration-settings?id=`):
// gradient header like the Organizers screen, then one card with the Open and Closed switch, the
// participant limit and the deadline, and a Save button. The creator and the organizers of an
// Upcoming or Ongoing Cubemeet can open it (the database says so with `canManage`); anyone else
// sees a short message. Going back to the Cubemeet page reads the Registration card again.
export function RegistrationSettingsScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const { load, retry } = useRegistration(cubemeetId, 0);

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  let body;
  if (load.kind === "loading") {
    body = <FormSkeleton />;
  } else if (load.kind === "error") {
    body = (
      <StateBlock
        icon="cloud-offline-outline"
        title="Couldn't load the settings"
        line="Check your connection and try again."
      >
        <View className="mt-4 w-40">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </StateBlock>
    );
  } else if (!load.registration.canManage) {
    body = (
      <StateBlock
        icon="lock-closed-outline"
        title="You can't change these settings"
        line="Only the creator and the organizers can, and not after the Cubemeet is concluded."
      />
    );
  } else {
    body = <SettingsForm cubemeetId={cubemeetId} registration={load.registration} />;
  }

  return (
    <View className="flex-1" style={{ backgroundColor: CREATE_PAGE_BG }}>
      <GradientHeader
        title="Registration settings"
        onBack={() => goBack(cubemeetId)}
        solidBack
        showBell={false}
      />

      <ScrollView
        className="flex-1"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
          backgroundColor: CREATE_PAGE_BG,
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>
    </View>
  );
}
