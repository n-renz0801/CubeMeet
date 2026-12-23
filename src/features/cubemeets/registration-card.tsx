import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { AccessibilityInfo, Pressable, Text, View, type DimensionValue } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { registerForCubemeet, withdrawFromCubemeet, type Registration } from "./registration-api";
import { useRegistration } from "./use-registration";
import { EventPickerSheet } from "./event-picker-sheet";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { MyEvents } from "./my-events";
import { WithdrawRegistrationDialog } from "./withdraw-registration-dialog";

// Plain color strings (icons and styles need them): the `error` token, the error box, the green
// of the notification chips and the skeleton color of the Cubemeet page.
const ERROR = "#C62828";
const ERROR_FILL = "#FDECEC";
const OK_TEXT = "#17623A";
const BONE = "#DDE5F7";
// The chevron at the end of the count line (the quiet text color of the Cubemeet page).
const CHEVRON = "#475066";

// A time in the phone's own time zone, for example "24 Dec 2026, 5:00 PM".
function whenText(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

// The quiet one-pixel line between the parts of the card.
function Divider() {
  return <View className="h-px bg-ink/10" />;
}

function countText(registration: Registration): string {
  const count = registration.participantCount;
  return registration.capacity !== null
    ? count + " of " + registration.capacity + " registered"
    : count + " registered";
}

// The second line under the count: when registration closes (or closed), or that the organizers
// closed it by hand.
function detailText(registration: Registration): string | null {
  const { state, deadline } = registration;
  if (state === "closed") return "Closed by the organizers";
  if (deadline === null) return null;
  if (state === "deadline_passed") return "Closed " + whenText(deadline);
  if ((state === "open" || state === "full") && !registration.deadlineInPast) {
    return "Closes " + whenText(deadline);
  }
  return null;
}

function Bone({
  width,
  height,
  radius = 8,
}: {
  width: DimensionValue;
  height: number;
  radius?: number;
}) {
  return <View style={{ width, height, borderRadius: radius, backgroundColor: BONE }} />;
}

function Card({ children }: { children: ReactNode }) {
  return (
    <View style={CARD_SHADOW} className="rounded-2xl bg-card px-4">
      {children}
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

// Registration for the whole Cubemeet (Phase 6 slice 6a): the count, when it closes, and one
// action that depends on the state: Register, or "You're registered" with Withdraw, or a disabled
// reason when it is full or closed. A Concluded Cubemeet shows only the count. The page puts the
// heading above this card and never shows it for a draft. Events are picked in a sheet.
export function RegistrationCard({
  cubemeetId,
  refreshKey,
}: {
  cubemeetId: string;
  // Changes when the page reloads (for example after Edit); reads the state again.
  refreshKey: number;
}) {
  const { load, refresh, retry } = useRegistration(cubemeetId, refreshKey);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [phase, setPhase] = useState<ManagePhase>("ready");
  // The events offered while registering; null while the sheet has not been opened.
  const [pickable, setPickable] = useState<CubemeetEvent[] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerCount, setPickerCount] = useState(0);

  // Returns the message of a failed registration, or null.
  async function register(codes: string[]): Promise<string | null> {
    const result = await registerForCubemeet(cubemeetId, codes);
    if (result.ok) {
      await refresh();
      AccessibilityInfo.announceForAccessibility("You\u2019re registered");
      return null;
    }
    if (result.stale) await refresh();
    return result.message;
  }

  // A Cubemeet with events opens the picker; without events it registers straight away.
  async function onRegister() {
    setBusy(true);
    setNote(null);
    const events = await fetchEvents(cubemeetId);
    if (!events.ok) {
      setNote("Couldn\u2019t load the events. Check your connection and try again.");
    } else if (events.items.length === 0) {
      setNote(await register([]));
    } else {
      setPickable(events.items);
      setPickerCount((count) => count + 1);
      setPickerOpen(true);
    }
    setBusy(false);
  }

  function openWithdraw() {
    setNote(null);
    setPhase("ready");
    setDialogOpen(true);
  }

  function closeWithdraw() {
    setDialogOpen(false);
    setPhase("ready");
  }

  async function onWithdraw() {
    setPhase("working");
    const result = await withdrawFromCubemeet(cubemeetId);
    if (!result.ok && !result.stale) {
      setPhase("error");
      return;
    }
    if (!result.ok) setNote(result.message);
    await refresh();
    setDialogOpen(false);
    setPhase("ready");
    if (result.ok) AccessibilityInfo.announceForAccessibility("You withdrew from this Cubemeet");
  }

  if (load.kind === "loading") {
    return (
      <View style={CARD_SHADOW} className="rounded-2xl bg-card p-4">
        <View
          accessible
          accessibilityLabel="Loading registration"
          accessibilityState={{ busy: true }}
          className="flex-row items-center gap-3"
        >
          <Bone width={48} height={48} radius={11} />
          <View className="flex-1 gap-2">
            <Bone width="55%" height={14} />
            <Bone width="40%" height={12} />
          </View>
        </View>
      </View>
    );
  }

  if (load.kind === "error") {
    return (
      <View style={CARD_SHADOW} className="gap-3 rounded-2xl bg-card p-4">
        <ErrorBox message={"Couldn\u2019t load registration."} />
        <PillButton label="Try again" icon="refresh" variant="tonal" onPress={retry} />
      </View>
    );
  }

  const registration = load.registration;
  const { state } = registration;
  let action: ReactNode = null;
  if (state === "concluded") {
    action = null;
  } else if (registration.isRegistered) {
    action = (
      <>
        <View accessible className="flex-row items-center gap-3">
          <Ionicons name="checkmark-circle" size={24} color={OK_TEXT} />
          <View className="flex-1">
            <Text className="font-body-medium text-base" style={{ color: OK_TEXT }}>
              You&apos;re registered
            </Text>
            {registration.registeredAt ? (
              <Text className="font-body text-sm text-gray-600">
                {"Since " + whenText(registration.registeredAt)}
              </Text>
            ) : null}
          </View>
        </View>
        <MyEvents
          cubemeetId={cubemeetId}
          refreshKey={refreshKey}
          locked={
            state === "closed" ||
            state === "deadline_passed" ||
            (state === "full" &&
              registration.deadlineInPast &&
              registration.manualOverride !== "open")
          }
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Withdraw from this Cubemeet"
          onPress={openWithdraw}
          className="min-h-11 items-center justify-center rounded-full active:bg-error/10"
        >
          <Text className="font-body-medium text-base text-error">Withdraw</Text>
        </Pressable>
      </>
    );
  } else if (state === "open") {
    action = (
      <PillButton
        label="Register"
        icon="person-add"
        variant="primary"
        loading={busy}
        onPress={() => void onRegister()}
      />
    );
  } else {
    action = (
      <PillButton
        label={state === "full" ? "Registration is full" : "Registration closed"}
        icon="lock-closed"
        variant="tonal"
        disabled
        onPress={() => undefined}
      />
    );
  }

  const detail = detailText(registration);
  const { capacity, participantCount } = registration;
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          countText(registration) + (detail ? ", " + detail : "") + ". Opens the participants."
        }
        onPress={() =>
          router.push({ pathname: "/cubemeet-participants", params: { id: cubemeetId } })
        }
        className="gap-3 py-4 active:opacity-80"
      >
        <View className="flex-row items-center gap-2">
          <Text className="font-heading-extrabold text-[32px] leading-9 text-ink">
            {participantCount}
          </Text>
          <Text className="flex-1 font-body text-base text-gray-600">
            {capacity !== null ? "of " + capacity + " registered" : "registered"}
          </Text>
          <Ionicons name="chevron-forward" size={20} color={CHEVRON} />
        </View>
        {capacity !== null && capacity > 0 ? (
          <View className="h-1.5 overflow-hidden rounded-full bg-primary/10">
            <View
              className="h-1.5 rounded-full bg-primary"
              style={{ width: `${Math.min(100, (participantCount / capacity) * 100)}%` }}
            />
          </View>
        ) : null}
        {detail ? (
          <View className="flex-row items-center gap-2">
            <Ionicons name="time" size={16} color={CHEVRON} />
            <Text className="flex-1 font-body text-sm text-gray-600">{detail}</Text>
          </View>
        ) : null}
      </Pressable>
      {action || note ? (
        <>
          <Divider />
          <View className="gap-3 py-4">
            {action}
            {note ? <ErrorBox message={note} /> : null}
          </View>
        </>
      ) : null}
      {registration.canManage ? (
        <>
          <Divider />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Registration settings"
            onPress={() =>
              router.push({
                pathname: "/cubemeet-registration-settings",
                params: { id: cubemeetId },
              })
            }
            className="min-h-[52px] flex-row items-center gap-3 active:opacity-80"
          >
            <Ionicons name="settings" size={20} color={CHEVRON} />
            <Text className="flex-1 font-body-medium text-base text-ink">
              Registration settings
            </Text>
            <Ionicons name="chevron-forward" size={20} color={CHEVRON} />
          </Pressable>
        </>
      ) : null}
      {pickable ? (
        <EventPickerSheet
          key={pickerCount}
          visible={pickerOpen}
          mode="register"
          events={pickable}
          initialCodes={[]}
          onClose={() => setPickerOpen(false)}
          onSubmit={register}
        />
      ) : null}
      <WithdrawRegistrationDialog
        visible={dialogOpen}
        phase={phase}
        onCancel={closeWithdraw}
        onConfirm={() => void onWithdraw()}
      />
    </Card>
  );
}
