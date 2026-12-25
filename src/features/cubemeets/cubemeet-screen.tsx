import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, Text, View } from "react-native";

import { ActionMenu, MenuButton, type MenuItem } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { StatusChip } from "@/components/ui/status-chip";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { colors } from "@/theme/colors";

import { accessOf } from "./cubemeet-access";
import { FrostedSquares } from "./cubemeet-cube-art";
import { concludeCubemeet, deleteCubemeet, startCubemeet } from "./cubemeets-api";
import { DetailsCard } from "./details-card";
import { EventsSection, openEvents, openRound } from "./events-section";
import { HostsCard } from "./hosts-card";
import { RegisterAction } from "./register-action";
import { RegistrationCard } from "./registration-card";
import { useCubemeetPage, type CubemeetPage } from "./use-cubemeet-page";

type ManageKind = "start" | "conclude" | "delete";

const QUESTIONS: Record<
  ManageKind,
  { title: string; message: string; confirm: string; icon: "play" | "checkmark" | "trash" }
> = {
  start: {
    title: "Start Cubemeet?",
    message: "This changes the Cubemeet from Upcoming to Ongoing.",
    confirm: "Start",
    icon: "play",
  },
  conclude: {
    title: "Conclude Cubemeet?",
    message: "The Cubemeet becomes read-only and can\u2019t be reopened.",
    confirm: "Conclude",
    icon: "checkmark",
  },
  delete: {
    title: "Delete Cubemeet?",
    message:
      "This can\u2019t be undone. It removes the events, rounds, registrations and solves, and notifies the participants.",
    confirm: "Delete",
    icon: "trash",
  },
};

const DELETE_CONCLUDED =
  "This can\u2019t be undone. Everyone\u2019s results from this Cubemeet are permanently removed, including from their records and statistics.";

const RUN: Record<ManageKind, typeof startCubemeet> = {
  start: startCubemeet,
  conclude: concludeCubemeet,
  delete: deleteCubemeet,
};

function nameOf(page: CubemeetPage): string {
  return page.cubemeet.name.trim() || "Untitled Cubemeet";
}

// The one main action of the page, or null. Organizers move the Cubemeet along; everyone else
// registers.
function mainActionOf(
  page: CubemeetPage,
  onStart: () => void,
  onChanged: () => Promise<void>,
): ReactNode {
  const { cubemeet, role, registration, events, rounds } = page;
  if (accessOf(cubemeet.status, role).canStart) {
    return <Button label="Start Cubemeet" icon="play" onPress={onStart} />;
  }
  if (role !== "visitor" && cubemeet.status === "ongoing") {
    const current = rounds.find((round) => round.status === "ongoing");
    if (!current) {
      return <Button label="Open events and rounds" onPress={() => openEvents(cubemeet.id)} />;
    }
    const name = events?.find((event) => event.code === current.eventCode)?.name ?? "";
    return (
      <Button
        label={("Open " + name).trim() + " round " + current.number}
        onPress={() => openRound(cubemeet.id, current.id)}
      />
    );
  }
  if (role === "visitor" && registration?.state === "open" && !registration.isRegistered) {
    return (
      <RegisterAction
        cubemeetId={cubemeet.id}
        events={events}
        variant="primary"
        onChanged={onChanged}
      />
    );
  }
  return null;
}

// The Cubemeet page (route `/cubemeet?id=`): what it is, then the one thing to do next, which stays
// in view at the bottom. Everything else an organizer can do is in Manage. `justCreated` shows a
// short message after the create flow.
export function CubemeetScreen({
  cubemeetId,
  justCreated,
}: {
  cubemeetId: string;
  justCreated: boolean;
}) {
  const { state, refresh, retry } = useCubemeetPage(cubemeetId);
  const [refreshing, setRefreshing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const manage = useConfirmAction<ManageKind>(
    async (kind) => {
      const result = await RUN[kind](cubemeetId);
      return { ok: result.ok, message: "Couldn\u2019t " + kind + " this Cubemeet. Try again." };
    },
    (kind) => {
      if (kind === "delete") goBackOr("/");
      else void refresh();
    },
  );
  useRefreshOnReturn(refresh);

  useEffect(() => {
    if (justCreated) AccessibilityInfo.announceForAccessibility("Cubemeet created");
  }, [justCreated]);

  const back = () => goBackOr("/");

  if (state.kind !== "ready") {
    return (
      <Screen title="Cubemeet" onBack={back} headerDecoration={<FrostedSquares />}>
        {state.kind === "loading" ? <RowSkeleton label="Loading this Cubemeet" /> : null}
        {state.kind === "error" ? (
          <ErrorBlock title={"Couldn\u2019t load this Cubemeet"} onRetry={retry} />
        ) : null}
        {state.kind === "notFound" ? (
          <StateBlock
            icon="alert-circle"
            title={"This Cubemeet isn\u2019t available"}
            line="It may have been deleted."
          />
        ) : null}
      </Screen>
    );
  }

  const { cubemeet, role, registration, events, rounds } = state;
  const access = accessOf(cubemeet.status, role);
  const concluded = cubemeet.status === "concluded";
  const kind = manage.target ?? "start";
  const question = QUESTIONS[kind];

  const items: MenuItem[] = [];
  if (access.canEdit) {
    items.push(
      {
        label: "Edit details",
        icon: "pencil",
        onPress: () => router.push({ pathname: "/create-cubemeet", params: { id: cubemeetId } }),
      },
      {
        label: "Registration settings",
        icon: "settings",
        onPress: () =>
          router.push({
            pathname: "/cubemeet-registration-settings",
            params: { id: cubemeetId },
          }),
      },
      {
        label: "Organizers",
        icon: "people",
        onPress: () =>
          router.push({ pathname: "/cubemeet-organizers", params: { id: cubemeetId } }),
      },
    );
  }
  if (access.canConclude) {
    items.push({
      label: "Conclude Cubemeet",
      icon: "checkmark-circle",
      detail: "Makes it read-only for good.",
      onPress: () => manage.ask("conclude"),
    });
  }
  if (access.canDelete) {
    items.push({
      label: "Delete Cubemeet",
      icon: "trash",
      danger: true,
      onPress: () => manage.ask("delete"),
    });
  }

  const eventsSection = (
    <EventsSection
      cubemeetId={cubemeetId}
      status={cubemeet.status}
      events={events}
      rounds={rounds}
    />
  );
  const registrationCard = (
    <RegistrationCard
      cubemeetId={cubemeetId}
      registration={registration}
      events={events}
      myEventCodes={state.myEventCodes}
      offerRegister={role !== "visitor"}
      onChanged={refresh}
    />
  );

  return (
    <Screen
      onBack={back}
      headerDecoration={<FrostedSquares />}
      headerRight={
        items.length > 0 ? (
          <MenuButton label="Manage" onHeader onPress={() => setMenuOpen(true)} />
        ) : null
      }
      headerContent={
        <View className="mt-4 gap-3">
          <Text
            accessibilityRole="header"
            className="font-heading-extrabold text-[26px] leading-8 text-on-primary"
          >
            {nameOf(state)}
          </Text>
          <View className="self-start">
            <StatusChip status={cubemeet.status} />
          </View>
        </View>
      }
      footer={mainActionOf(state, () => manage.ask("start"), refresh)}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void refresh().finally(() => setRefreshing(false));
      }}
    >
      <View className="gap-6">
        {justCreated && cubemeet?.status === "upcoming" ? (
          <View accessible className="flex-row items-center gap-2 px-1">
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text className="flex-1 font-body-medium text-base text-ink">Cubemeet created</Text>
          </View>
        ) : null}
        {concluded ? eventsSection : null}
        <DetailsCard cubemeet={cubemeet} />
        {registrationCard}
        {concluded ? null : eventsSection}
        <HostsCard cubemeet={cubemeet} organizers={state.organizers} />
      </View>

      <ActionMenu
        visible={menuOpen}
        title="Manage"
        items={items}
        onClose={() => setMenuOpen(false)}
      />
      <ConfirmDialog
        {...manage.dialog}
        tone={kind === "delete" ? "danger" : "primary"}
        icon={question.icon}
        title={question.title}
        message={kind === "delete" && concluded ? DELETE_CONCLUDED : question.message}
        confirmLabel={question.confirm}
        confirmText={kind === "delete" && concluded ? nameOf(state) : undefined}
      />
    </Screen>
  );
}
