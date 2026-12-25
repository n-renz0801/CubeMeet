import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { AccessibilityInfo, Pressable, Text, View } from "react-native";

import { ActionMenu, type MenuItem } from "@/components/ui/action-menu";
import { Card, rowDivider } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { colors } from "@/theme/colors";

import { EventPickerSheet } from "./event-picker-sheet";
import type { CubemeetEvent } from "./events-api";
import { saveMyEvents } from "./my-events-api";
import { RegisterAction } from "./register-action";
import { withdrawFromCubemeet, type Registration } from "./registration-api";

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

function countText({ participantCount, capacity }: Registration): string {
  return capacity === null
    ? participantCount + " registered"
    : participantCount + " of " + capacity + " registered";
}

// How registration stands, in one line. Null when there is nothing to add to the count.
function stateText(registration: Registration): string | null {
  const { state, deadline, deadlineInPast } = registration;
  const closes = deadline !== null && !deadlineInPast ? "Closes " + whenText(deadline) : null;
  if (state === "closed") return "Closed by the organizers";
  if (state === "deadline_passed") {
    return deadline === null ? "Registration closed" : "Closed " + whenText(deadline);
  }
  if (state === "full") return "Registration is full";
  if (state === "open") return closes ?? "Registration is open";
  return null;
}

// A registered person can't change events while registration is closed. A full Cubemeet is not
// closed, unless its deadline passed too (and nobody reopened it by hand).
function eventsLocked(registration: Registration): boolean {
  const { state, deadlineInPast, manualOverride } = registration;
  return (
    state === "closed" ||
    state === "deadline_passed" ||
    (state === "full" && deadlineInPast && manualOverride !== "open")
  );
}

// Registration on the Cubemeet page: how many are in (opens the participants), how it stands, and
// my own registration with Change (events, withdraw). The Register button is here only when the
// page's main action is something else (`offerRegister`).
export function RegistrationCard({
  cubemeetId,
  registration,
  events,
  myEventCodes,
  offerRegister,
  onChanged,
}: {
  cubemeetId: string;
  // Null when it could not be read.
  registration: Registration | null;
  events: CubemeetEvent[] | null;
  myEventCodes: string[];
  offerRegister: boolean;
  onChanged: () => Promise<void>;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const withdraw = useConfirmAction<string>(
    async () => {
      const result = await withdrawFromCubemeet(cubemeetId);
      if (!result.ok && result.stale) await onChanged();
      return result;
    },
    () => {
      AccessibilityInfo.announceForAccessibility("You withdrew from this Cubemeet");
      void onChanged();
    },
  );

  if (registration === null) {
    return (
      <View>
        <SectionHeading icon="people" title="Registration" />
        <Card>
          <ErrorBlock title={"Couldn\u2019t load registration"} onRetry={() => void onChanged()} />
        </Card>
      </View>
    );
  }

  const concluded = registration.state === "concluded";
  const detail = stateText(registration);
  const mine = (events ?? []).filter((event) => myEventCodes.includes(event.code));
  const locked = eventsLocked(registration);
  const items: MenuItem[] = [];
  if ((events ?? []).length > 0) {
    items.push({
      label: "Change events",
      icon: "grid",
      detail: locked ? "Not while registration is closed." : undefined,
      disabled: locked,
      onPress: () => setPicking(true),
    });
  }
  items.push({
    label: "Withdraw",
    icon: "exit",
    danger: true,
    onPress: () => withdraw.ask(cubemeetId),
  });

  return (
    <View>
      <SectionHeading icon="people" title={concluded ? "Participants" : "Registration"} />
      <Card>
        {registration.isRegistered && !concluded ? (
          <View className="min-h-[68px] flex-row items-center gap-3 px-4 py-3">
            <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            <View className="flex-1">
              <Text className="font-body-medium text-base text-ink">You&apos;re registered</Text>
              {(events ?? []).length > 0 ? (
                <Text className="font-body text-sm text-gray-600">
                  {mine.length === 0 ? "No events yet" : mine.map((event) => event.name).join(", ")}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change your registration"
              onPress={() => setMenuOpen(true)}
              className="min-h-[44px] justify-center pl-2 active:opacity-70"
            >
              <Text className="font-body-medium text-base text-primary">Change</Text>
            </Pressable>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            countText(registration) + (detail ? ". " + detail : "") + ". Opens the participants."
          }
          onPress={() =>
            router.push({ pathname: "/cubemeet-participants", params: { id: cubemeetId } })
          }
          className={
            "min-h-[60px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5" +
            rowDivider(!registration.isRegistered || concluded)
          }
        >
          <View className="flex-1">
            <Text className="font-body-medium text-base text-ink">{countText(registration)}</Text>
            {detail ? <Text className="font-body text-sm text-gray-600">{detail}</Text> : null}
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
        {offerRegister && registration.state === "open" && !registration.isRegistered ? (
          <View className="px-4 pb-4 pt-1">
            <RegisterAction
              cubemeetId={cubemeetId}
              events={events}
              variant="tonal"
              onChanged={onChanged}
            />
          </View>
        ) : null}
      </Card>

      <ActionMenu
        visible={menuOpen}
        title="Your registration"
        items={items}
        onClose={() => setMenuOpen(false)}
      />
      {picking && events ? (
        <EventPickerSheet
          mode="change"
          events={events}
          initialCodes={myEventCodes}
          onClose={() => setPicking(false)}
          onSubmit={async (codes) => {
            const message = await saveMyEvents(cubemeetId, codes);
            await onChanged();
            return message;
          }}
        />
      ) : null}
      <ConfirmDialog
        {...withdraw.dialog}
        title="Withdraw from this Cubemeet?"
        message="Your registrations, round assignments and solves will be permanently deleted. You can register again while registration is open."
        confirmLabel="Withdraw"
      />
    </View>
  );
}
