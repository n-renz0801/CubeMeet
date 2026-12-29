import { router, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon, type IconName } from "@/components/ui/icon";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { goBackOr } from "@/components/ui/screen";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Switch } from "@/components/ui/switch";
import { Title } from "@/components/ui/title";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { accessOf } from "./cubemeet-access";
import { concludeCubemeet } from "./cubemeets-api";
import { DeleteCubemeetSheet } from "./delete-cubemeet-sheet";
import { Faces } from "./faces";
import { StageCube } from "./live/live-header";
import { fetchPendingOffer } from "./ownership-offers-api";
import type { Registration } from "./registration-api";
import { updateRegistrationSettings } from "./registration-settings-api";
import { cubemeetName, useCubemeetPage, type CubemeetPage } from "./use-cubemeet-page";
import { dayOf } from "./when-text";

// A quiet tile that opens something. What lies on it stays outside the button, so a switch on it works
// by itself.
function Tile({
  label,
  className,
  onPress,
  children,
}: {
  // Spoken: everything the tile says.
  label: string;
  className: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  return (
    <View className={"overflow-hidden rounded-card bg-tint " + className}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          className="absolute bottom-0 left-0 right-0 top-0 active:bg-line"
        />
      ) : null}
      {children}
    </View>
  );
}

function PeopleTile({ page, onPress }: { page: CubemeetPage; onPress: () => void }) {
  const count = page.registration?.participantCount ?? 0;
  const capacity = page.registration?.capacity ?? null;
  return (
    <Tile
      label={"People, " + count + (capacity === null ? "" : " of " + capacity)}
      className="gap-4 p-[18px]"
      onPress={onPress}
    >
      <View pointerEvents="none" className="min-h-[44px] flex-row items-center justify-between">
        <Text className="type-heading-group text-ink">People</Text>
        <Icon name="next" size={17} color={colors.primary} />
      </View>
      <View pointerEvents="none" className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-baseline gap-2">
          <Text style={TABULAR} maxFontSizeMultiplier={1.3} className="type-time-entry text-ink">
            {count}
          </Text>
          {capacity !== null ? (
            <Text className="type-body-regular text-muted">{"of " + capacity}</Text>
          ) : null}
        </View>
        <Faces people={page.faces} on="tile" />
      </View>
      {capacity !== null ? (
        <View pointerEvents="none" className="h-2 overflow-hidden rounded-full bg-line">
          <View
            className="h-2 rounded-full bg-primary"
            style={{ width: `${Math.min(100, (count / capacity) * 100)}%` }}
          />
        </View>
      ) : null}
    </Tile>
  );
}

function registrationLine({ state, deadline, deadlineInPast }: Registration): string {
  if (state === "closed" || state === "deadline_passed") return "Closed";
  if (state === "full") return "Full";
  return deadline !== null && !deadlineInPast ? "Until " + dayOf(deadline) : "Open";
}

// Opens and closes at once; the limit and the deadline stay as they are.
function RegistrationTile({
  cubemeetId,
  registration,
  onChanged,
  onProblem,
}: {
  cubemeetId: string;
  registration: Registration;
  onChanged: () => Promise<void>;
  onProblem: (message: string | null) => void;
}) {
  // What was just chosen, until the page has it.
  const [wanted, setWanted] = useState<boolean | null>(null);
  const { state, capacity, deadline } = registration;
  const isOpen = state === "open" || state === "full";
  const line = registrationLine(registration);

  async function change(on: boolean) {
    onProblem(null);
    setWanted(on);
    const result = await updateRegistrationSettings(
      cubemeetId,
      capacity,
      deadline === null ? null : new Date(deadline),
      on ? "open" : "closed",
    );
    if (!result.ok) onProblem(result.message);
    await onChanged();
    setWanted(null);
  }

  return (
    <Tile
      label={"Registration, " + line}
      className="flex-1 gap-3.5 px-4 pb-4 pt-3.5"
      onPress={() =>
        router.push({ pathname: "/cubemeet-registration-settings", params: { id: cubemeetId } })
      }
    >
      <View
        style={{ pointerEvents: "box-none" }}
        className="h-11 flex-row items-center justify-between"
      >
        <View pointerEvents="none">
          <Icon name="doc" size={26} color={colors.primary} />
        </View>
        <Switch
          label="Registration"
          on={wanted ?? isOpen}
          locked={wanted !== null}
          onChange={(on) => void change(on)}
        />
      </View>
      <View pointerEvents="none">
        <Text className="type-heading-group text-ink">Registration</Text>
        <Text className="type-body-small text-muted">{line}</Text>
      </View>
    </Tile>
  );
}

function ScramblesTile({ page }: { page: CubemeetPage }) {
  const { cubemeet, rounds, scrambles } = page;
  const events = page.events ?? [];
  // A finished round needs none any more.
  const without = events.filter((event) =>
    rounds.some(
      (round) =>
        round.eventCode === event.code &&
        round.status !== "completed" &&
        scrambles !== null &&
        (scrambles.get(round.id) ?? 0) === 0,
    ),
  );
  const total = scrambles === null ? null : [...scrambles.values()].reduce((a, b) => a + b, 0);
  const line =
    total === null
      ? "Couldn\u2019t load"
      : rounds.length === 0
        ? "No rounds yet"
        : without.length === 0
          ? "All ready"
          : without.length === 1
            ? without[0].name + " has none"
            : without.length + " events have none";
  // Straight to the event that needs them: its rounds have the Scrambles button.
  const target = without[0] ?? events[0];

  return (
    <Tile
      label={"Scrambles, " + (total === null ? "" : total + ", ") + line}
      className="flex-1 gap-3.5 px-4 pb-4 pt-3.5"
      onPress={
        target
          ? () =>
              router.push({
                pathname: "/cubemeet",
                params: { id: cubemeet.id, event: target.code },
              })
          : undefined
      }
    >
      <View pointerEvents="none" className="h-11 flex-row items-center justify-between">
        <Icon name="shuffle" size={26} color={colors.primary} />
        {total !== null ? (
          <Text style={TABULAR} maxFontSizeMultiplier={1.3} className="type-time-mine text-ink">
            {total}
          </Text>
        ) : null}
      </View>
      <View pointerEvents="none">
        <Text className="type-heading-group text-ink">Scrambles</Text>
        <View className="flex-row items-center gap-2">
          {without.length > 0 ? <View className="h-2.5 w-2.5 rounded-[3px] bg-live" /> : null}
          <Text className="type-body-small shrink text-muted">{line}</Text>
        </View>
      </View>
    </Tile>
  );
}

type Action = {
  icon: IconName;
  label: string;
  onPress: () => void;
  right?: ReactNode;
  danger?: boolean;
};

function ActionRow({
  icon,
  label,
  onPress,
  right,
  danger = false,
  last,
}: Action & { last: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[60px] flex-row items-center gap-3.5 pl-4 pr-3.5 active:bg-line"
    >
      <Icon name={icon} size={26} color={danger ? colors.error : colors.primary} />
      <Text className={"type-body-name flex-1 " + (danger ? "text-error" : "text-ink")}>
        {label}
      </Text>
      {right}
      {danger ? null : <Icon name="next" size={17} color={colors.primary} />}
      {last ? null : <View className="absolute bottom-0 left-14 right-3.5 h-px bg-line" />}
    </Pressable>
  );
}

// Everything about the whole Cubemeet that organizers can change, behind the gear. A finished one can
// only be deleted, by its creator.
export function ManageScreen({ cubemeetId }: { cubemeetId: string }) {
  const insets = useSafeAreaInsets();
  const { state, outOfDate, refresh, retry } = useCubemeetPage(cubemeetId, true);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useRefreshOnReturn(refresh);
  const pull = usePullRefresh(refresh);

  const params = { id: cubemeetId };
  const back = () => goBackOr({ pathname: "/cubemeet", params });
  const go = (pathname: "/cubemeet-participants" | "/cubemeet-organizers" | "/create-cubemeet") =>
    router.push({ pathname, params } as Href);

  const finish = useConfirmAction<true>(async () => {
    const result = await concludeCubemeet(cubemeetId);
    return { ok: result.ok, message: "Couldn\u2019t finish this Cubemeet. Try again." };
  }, back);

  // Someone who was asked already is shown with the organizers, where it can be taken back.
  async function handOver() {
    const pending = await fetchPendingOffer(cubemeetId);
    if (pending.ok && pending.offer !== null) go("/cubemeet-organizers");
    else router.push({ pathname: "/cubemeet-transfer", params });
  }

  if (state.kind !== "ready" || state.role === "visitor") {
    return (
      <Page toolbar={<Toolbar title="Manage" onBack={back} />}>
        {state.kind === "loading" ? <LoadingRows label="Loading this Cubemeet" /> : null}
        {state.kind === "error" ? (
          <ErrorBlock title={"Couldn\u2019t load this Cubemeet"} onRetry={retry} />
        ) : null}
        {state.kind === "notFound" || state.kind === "ready" ? (
          <NotAvailable onBack={back} />
        ) : null}
      </Page>
    );
  }

  const { cubemeet, role, organizers, registration } = state;
  const access = accessOf(cubemeet.status, role);
  const runs = access.canEdit;
  const live = cubemeet.status === "ongoing";
  const name = cubemeetName(cubemeet);

  const actions: Action[] = [];
  if (runs) {
    actions.push({
      icon: "profile",
      label: "Organizers",
      onPress: () => go("/cubemeet-organizers"),
      right: <Faces people={(organizers ?? []).slice(0, 3)} on="tile" />,
    });
    if (role === "creator") {
      actions.push({ icon: "swap", label: "Hand over", onPress: () => void handOver() });
    }
  }
  if (access.canDelete) {
    actions.push({
      icon: "trash",
      label: "Delete Cubemeet",
      onPress: () => setDeleting(true),
      danger: true,
    });
  }

  return (
    <Page
      stage={
        <Stage
          toolbar={
            <Toolbar
              on="stage"
              onBack={back}
              right={
                runs ? (
                  <RoundButton
                    icon="pencil"
                    kind="glass"
                    label="Edit details"
                    onPress={() => go("/create-cubemeet")}
                  />
                ) : undefined
              }
            />
          }
          art={<StageCube top={insets.top} small />}
        >
          <View className="gap-2 px-5 pb-[26px] pt-[22px]">
            <Title kind="stage" maxFontSizeMultiplier={1.15} className="text-on-primary">
              Manage
            </Title>
            <View className="max-w-[230px] flex-row items-center gap-2">
              {live ? <View className="h-2.5 w-2.5 rounded-[3px] bg-live" /> : null}
              <Text numberOfLines={2} className="type-label-control shrink text-on-primary">
                {name}
              </Text>
            </View>
          </View>
        </Stage>
      }
      outOfDate={outOfDate}
      {...pull}
    >
      <View className="gap-3">
        {problem !== null ? <Note kind="problem" text={problem} /> : null}
        {runs ? (
          <>
            <PeopleTile page={state} onPress={() => go("/cubemeet-participants")} />
            <View className="flex-row gap-3">
              {registration !== null ? (
                <RegistrationTile
                  cubemeetId={cubemeetId}
                  registration={registration}
                  onChanged={refresh}
                  onProblem={setProblem}
                />
              ) : null}
              <ScramblesTile page={state} />
            </View>
          </>
        ) : null}
        {access.canConclude ? (
          <Button
            label="Finish Cubemeet"
            icon="check"
            variant="secondary"
            large
            onPress={() => finish.ask(true)}
          />
        ) : null}
        <View className="overflow-hidden rounded-card bg-tint">
          {actions.map((action, index) => (
            <ActionRow key={action.label} {...action} last={index === actions.length - 1} />
          ))}
        </View>
      </View>
      <ConfirmDialog
        {...finish.dialog}
        tone="primary"
        title={"Finish " + name + "?"}
        message={"Results become final. It can\u2019t be reopened."}
        confirmLabel="Finish"
        cancelLabel="Not yet"
      />
      {deleting ? (
        <DeleteCubemeetSheet
          cubemeetId={cubemeetId}
          name={name}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            setDeleting(false);
            // Its page is gone too.
            router.dismissTo("/");
          }}
        />
      ) : null}
    </Page>
  );
}
