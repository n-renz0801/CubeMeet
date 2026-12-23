import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { PillButton } from "./cubemeet-parts";
import { EventIcon } from "./event-icon";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { EventsCard } from "./events-card";
import type { ManagePhase } from "./manage-cubemeet-dialog";
import { MyEvents } from "./my-events";
import { registerForCubemeet, withdrawFromCubemeet } from "./registration-api";
import { useRegistration } from "./use-registration";
import { WithdrawRegistrationDialog } from "./withdraw-registration-dialog";

// Plain color strings (icons need them).
const PRIMARY = "#2457F5";
const MUTED = "#475066";
const OK_TEXT = "#17623A";

function whenText(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function Heading({ title, icon = "person-add" }: { title: string; icon?: "person-add" | "grid" }) {
  return (
    <View className="mb-2 mt-7 flex-row items-center gap-2 px-1">
      <Ionicons name={icon} size={20} color={PRIMARY} />
      <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
        {title}
      </Text>
    </View>
  );
}

// Registration on an Upcoming Cubemeet: events are picked right on the page, with no sheet.
export function UpcomingSignup({
  cubemeetId,
  refreshKey,
}: {
  cubemeetId: string;
  refreshKey: number;
}) {
  const { load, refresh, retry } = useRegistration(cubemeetId, refreshKey);
  // null until the events arrive.
  const [events, setEvents] = useState<CubemeetEvent[] | null>(null);
  const [eventsFailed, setEventsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [phase, setPhase] = useState<ManagePhase>("ready");

  useEffect(() => {
    let active = true;
    void fetchEvents(cubemeetId).then((result) => {
      if (!active) return;
      if (result.ok) setEvents(result.items);
      setEventsFailed(!result.ok);
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, refreshKey, attempt]);

  if (load.kind === "loading") {
    return (
      <View>
        <Heading title="Registration" />
        <View style={CARD_SHADOW} className="rounded-2xl bg-card p-4">
          <Text className="font-body text-base text-gray-600">{"Loading registration\u2026"}</Text>
        </View>
      </View>
    );
  }

  if (load.kind === "error") {
    return (
      <View>
        <Heading title="Registration" />
        <View style={CARD_SHADOW} className="gap-3 rounded-2xl bg-card p-4">
          <Text className="font-body text-base text-error">
            {"Couldn\u2019t load registration."}
          </Text>
          <PillButton label="Try again" icon="refresh" variant="tonal" onPress={retry} />
        </View>
      </View>
    );
  }

  const registration = load.registration;
  const { state, isRegistered, participantCount, capacity, deadline } = registration;
  const picking = !isRegistered && state === "open";
  const chosen = (events ?? [])
    .filter((event) => !event.isEnded && selected.includes(event.code))
    .map((event) => event.code);

  function toggle(code: string) {
    setNote(null);
    setSelected((previous) =>
      previous.includes(code) ? previous.filter((item) => item !== code) : [...previous, code],
    );
  }

  async function register() {
    setBusy(true);
    setNote(null);
    const result = await registerForCubemeet(cubemeetId, chosen);
    if (result.ok) {
      await refresh();
      AccessibilityInfo.announceForAccessibility("You\u2019re registered");
    } else {
      if (result.stale) await refresh();
      setNote(result.message);
    }
    setBusy(false);
  }

  async function withdraw() {
    setPhase("working");
    const result = await withdrawFromCubemeet(cubemeetId);
    if (!result.ok && !result.stale) {
      setPhase("error");
      return;
    }
    if (!result.ok) setNote(result.message);
    await refresh();
    setSelected([]);
    setDialogOpen(false);
    setPhase("ready");
  }

  const spots = capacity === null ? null : Math.max(0, capacity - participantCount);
  const facts = [
    spots === null ? null : spots + (spots === 1 ? " spot left" : " spots left"),
    deadline && !registration.deadlineInPast ? "closes " + whenText(deadline) : null,
  ]
    .filter(Boolean)
    .join(", ");

  let label = "Register without events";
  if (chosen.length > 0) {
    label = "Register for " + chosen.length + (chosen.length === 1 ? " event" : " events");
  }

  return (
    <View>
      <Heading
        title={picking && events && events.length > 0 ? "Pick your events" : "Registration"}
      />
      <View style={CARD_SHADOW} className="gap-3 rounded-2xl bg-card p-4">
        {isRegistered ? (
          <>
            <View accessible className="flex-row items-center gap-3">
              <Ionicons name="checkmark-circle" size={24} color={OK_TEXT} />
              <Text className="font-body-medium text-base" style={{ color: OK_TEXT }}>
                You&apos;re registered
              </Text>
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
          </>
        ) : null}

        {picking && eventsFailed ? (
          <>
            <Text className="font-body text-base text-error">
              {"Couldn\u2019t load the events."}
            </Text>
            <PillButton
              label="Try again"
              icon="refresh"
              variant="tonal"
              onPress={() => setAttempt((value) => value + 1)}
            />
          </>
        ) : null}

        {picking && events ? (
          <>
            <View className="flex-row flex-wrap gap-2">
              {events.map((event) => {
                const checked = chosen.includes(event.code);
                return (
                  <Pressable
                    key={event.code}
                    accessibilityRole="checkbox"
                    accessibilityLabel={event.name + (event.isEnded ? ", ended" : "")}
                    accessibilityState={{ checked, disabled: busy || event.isEnded }}
                    disabled={busy || event.isEnded}
                    onPress={() => toggle(event.code)}
                    className={
                      "min-h-[44px] flex-row items-center gap-2 rounded-[10px] px-3 active:opacity-80 " +
                      (checked ? "bg-primary/10" : "bg-surface") +
                      (event.isEnded ? " opacity-60" : "")
                    }
                  >
                    <Ionicons
                      name={checked ? "checkbox" : "square-outline"}
                      size={20}
                      color={checked ? PRIMARY : MUTED}
                    />
                    <EventIcon code={event.code} size={18} hidden />
                    <Text className="font-body-medium text-sm text-ink">{event.name}</Text>
                  </Pressable>
                );
              })}
            </View>
            <PillButton
              label={label}
              icon="person-add"
              variant="primary"
              loading={busy}
              onPress={() => void register()}
            />
          </>
        ) : null}

        {!isRegistered && state !== "open" ? (
          <PillButton
            label={state === "full" ? "Registration is full" : "Registration closed"}
            icon="lock-closed"
            variant="tonal"
            disabled
            onPress={() => undefined}
          />
        ) : null}

        {facts ? (
          <Text className="text-center font-body text-sm text-gray-600">{facts}</Text>
        ) : null}
        {note ? (
          <Text accessibilityRole="alert" className="font-body text-sm text-error">
            {note}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={participantCount + " going. Opens the participants."}
          onPress={() =>
            router.push({ pathname: "/cubemeet-participants", params: { id: cubemeetId } })
          }
          className="min-h-[44px] flex-row items-center justify-between border-t border-ink/10 pt-2"
        >
          <Text className="font-body-medium text-base text-ink">{participantCount + " going"}</Text>
          <Ionicons name="chevron-forward" size={20} color={MUTED} />
        </Pressable>

        {registration.canManage ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/cubemeet-registration-settings",
                params: { id: cubemeetId },
              })
            }
            className="min-h-[44px] flex-row items-center justify-between border-t border-ink/10 pt-2"
          >
            <Text className="font-body-medium text-base text-ink">Registration settings</Text>
            <Ionicons name="chevron-forward" size={20} color={MUTED} />
          </Pressable>
        ) : null}

        {isRegistered ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Withdraw from this Cubemeet"
            onPress={() => {
              setPhase("ready");
              setDialogOpen(true);
            }}
            className="min-h-[44px] items-center justify-center"
          >
            <Text className="font-body-medium text-base text-error">Withdraw</Text>
          </Pressable>
        ) : null}
      </View>

      {isRegistered || registration.canManage || state !== "open" ? (
        <View>
          <Heading title="Events" icon="grid" />
          <EventsCard cubemeetId={cubemeetId} refreshKey={refreshKey} />
        </View>
      ) : null}

      <WithdrawRegistrationDialog
        visible={dialogOpen}
        phase={phase}
        onCancel={() => setDialogOpen(false)}
        onConfirm={() => void withdraw()}
      />
    </View>
  );
}
