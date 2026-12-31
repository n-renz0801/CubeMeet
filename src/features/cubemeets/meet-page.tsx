import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon } from "@/components/ui/icon";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { CommunitySquare } from "@/features/communities/community-square";
import { canShareCubemeet, shareOfCubemeet } from "@/features/sharing/links";
import { ShareSheet } from "@/features/sharing/share-sheet";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { accessOf } from "./cubemeet-access";
import { startCubemeet } from "./cubemeets-api";
import { DetailsSheet } from "./details-sheet";
import { EventIcon } from "./event-icon";
import { EventPickerSheet } from "./event-picker-sheet";
import { EventTile, EventTiles } from "./event-tile";
import type { CubemeetEvent } from "./events-api";
import { Faces } from "./faces";
import { InvitationAction, invitationLine } from "./invitation-action";
import { KINDS } from "./kind";
import { GlassPill, MeetTitle, PillButton, StageCube } from "./live/live-header";
import { listNames, ordinal } from "./live/names";
import { RegisterAction } from "./register-action";
import { roundsOf } from "./rounds-api";
import { cubemeetName, type CubemeetPage } from "./use-cubemeet-page";
import { useEventActions } from "./use-event-actions";

function Quiet({ children }: { children: string }) {
  return <Text className="type-body-regular text-muted">{children}</Text>;
}

function EventSymbol({ code }: { code: string }) {
  return <EventIcon code={code} size={24} color={colors.primary} hidden />;
}

// "3 rounds, 21 scrambles ready". Without the scrambles when they could not be counted.
function roundsLine(event: CubemeetEvent, page: CubemeetPage): string {
  const own = roundsOf(page.rounds, event.code);
  if (own.length === 0) return "No rounds yet";
  const rounds = own.length === 1 ? "1 round" : own.length + " rounds";
  if (page.scrambles === null) return rounds;
  const ready = own.reduce((sum, round) => sum + (page.scrambles?.get(round.id)?.total ?? 0), 0);
  if (ready === 0) return rounds + ", no scrambles";
  return rounds + ", " + ready + (ready === 1 ? " scramble ready" : " scrambles ready");
}

// The page of a Cubemeet before it starts and after it is finished: the events, who is in, what it is
// and who runs it. Before the start people join here and organizers start it; afterwards the winners
// come first, and nothing can be changed any more.
export function MeetPage({
  page,
  justCreated,
  outOfDate,
  onRefresh,
  onBack,
}: {
  page: CubemeetPage;
  // A new private one is of no use until its link is with others.
  justCreated: boolean;
  outOfDate: boolean;
  onRefresh: () => Promise<void>;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { cubemeet, role, registration, events, rounds, myEventCodes, outcomes } = page;
  const access = accessOf(cubemeet.status, role);
  const finished = cubemeet.status === "concluded";
  const runs = access.canEdit;
  const name = cubemeetName(cubemeet);
  const about = cubemeet.description.trim();
  // Organizers answer behind the bell: here their main button is the start.
  const invitation = runs || finished ? null : page.invitation;
  const isIn = !finished && registration?.isRegistered === true;
  const [sheet, setSheet] = useState<"details" | "events" | null>(null);
  const [sharing, setSharing] = useState(justCreated && cubemeet.isPrivate && runs);
  const pull = usePullRefresh(onRefresh);
  const closeSheet = () => setSheet(null);
  const canShare = canShareCubemeet(cubemeet, role);
  const canManage = runs || access.canDelete;
  const share = () => setSharing(true);
  function closeShare() {
    setSharing(false);
    // A reload of the page doesn't open it again.
    if (justCreated) router.setParams({ created: undefined });
  }
  const manage = () => router.push({ pathname: "/cubemeet-manage", params: { id: cubemeet.id } });

  const start = useConfirmAction<true>(
    async () => {
      const result = await startCubemeet(cubemeet.id);
      return { ok: result.ok, message: "Couldn\u2019t start this Cubemeet. Try again." };
    },
    () => void onRefresh(),
  );
  const eventActions = useEventActions({
    cubemeetId: cubemeet.id,
    events: events ?? [],
    rounds,
    onChanged: () => void onRefresh(),
  });

  function openEvent(event: string, round?: string) {
    router.push({
      pathname: "/cubemeet",
      params: { id: cubemeet.id, event, ...(round ? { round } : {}) },
    });
  }

  const changeMine = (
    <RoundButton
      icon="pencil"
      size={44}
      label="Change your events"
      onPress={() => setSheet("events")}
    />
  );

  let eventsPart: ReactNode;
  if (finished) {
    eventsPart =
      outcomes === null ? (
        <ErrorBlock title={"Couldn\u2019t load the results"} onRetry={() => void onRefresh()} />
      ) : (
        <>
          <View>
            <SectionHeading title="Winners" />
            {outcomes.all.length === 0 ? <Quiet>There were no rounds.</Quiet> : null}
            {outcomes.all.map(({ event, roundId, winners, result }, index) => (
              <ListRow
                key={event.code}
                symbol={<EventSymbol code={event.code} />}
                title={winners.length > 0 ? listNames(winners) : event.name}
                detail={winners.length > 0 ? event.name : "No winner"}
                value={result || undefined}
                onPress={() => openEvent(event.code, roundId)}
                last={index === outcomes.all.length - 1}
              />
            ))}
          </View>
          {outcomes.mine.length > 0 ? (
            <View>
              <SectionHeading title="Your results" />
              {outcomes.mine.map(({ event, roundId, place, of, result }, index) => (
                <ListRow
                  key={event.code}
                  symbol={<EventSymbol code={event.code} />}
                  title={place === null ? "Not ranked" : ordinal(place) + " of " + of}
                  detail={event.name}
                  value={result || undefined}
                  onPress={() => openEvent(event.code, roundId)}
                  last={index === outcomes.mine.length - 1}
                />
              ))}
            </View>
          ) : null}
        </>
      );
  } else if (events === null) {
    eventsPart = (
      <ErrorBlock title={"Couldn\u2019t load the events"} onRetry={() => void onRefresh()} />
    );
  } else if (runs) {
    eventsPart = (
      <View>
        <SectionHeading
          title="Events"
          right={
            <RoundButton
              icon="plus"
              size={44}
              label="Add events"
              onPress={eventActions.addEvents}
            />
          }
        />
        {events.length === 0 ? <Quiet>No events yet.</Quiet> : null}
        {events.map((event, index) => (
          <ListRow
            key={event.code}
            symbol={<EventSymbol code={event.code} />}
            title={event.name}
            detail={roundsLine(event, page)}
            onPress={() => openEvent(event.code)}
            last={index === events.length - 1}
          />
        ))}
      </View>
    );
  } else {
    eventsPart = (
      <View>
        <SectionHeading
          title={isIn ? "Your events" : "Events"}
          right={isIn ? changeMine : undefined}
        />
        {events.length === 0 ? (
          <Quiet>No events yet.</Quiet>
        ) : (
          <EventTiles>
            {events.map((event) => (
              <EventTile
                key={event.code}
                event={event}
                on={isIn && myEventCodes.includes(event.code)}
                onPress={() => openEvent(event.code)}
              />
            ))}
          </EventTiles>
        )}
      </View>
    );
  }

  const count = registration?.participantCount ?? 0;
  const countText =
    finished || registration?.capacity == null
      ? String(count)
      : count + " of " + registration.capacity;
  const { community, creator } = cubemeet;

  return (
    <Page
      arrives="afterLoading"
      stage={
        <Stage
          toolbar={
            <Toolbar
              on="stage"
              onBack={onBack}
              right={
                canShare && canManage ? (
                  <GlassPill>
                    <PillButton icon="share" size={24} label="Share" onPress={share} />
                    <PillButton icon="gear" size={25} label="Manage" onPress={manage} />
                  </GlassPill>
                ) : canShare ? (
                  <RoundButton icon="share" kind="glass" label="Share" onPress={share} />
                ) : canManage ? (
                  <RoundButton icon="gear" kind="glass" label="Manage" onPress={manage} />
                ) : undefined
              }
            />
          }
          art={<StageCube top={insets.top} />}
        >
          <MeetTitle
            name={name}
            cubemeet={cubemeet}
            line={invitation ? invitationLine(page) : undefined}
            onDetails={() => setSheet("details")}
          />
        </Stage>
      }
      footer={
        access.canStart ? (
          <Button label="Start Cubemeet" onPress={() => start.ask(true)} />
        ) : invitation ? (
          <InvitationAction page={page} invitation={invitation} onChanged={onRefresh} />
        ) : !finished && registration !== null && !registration.isRegistered ? (
          <RegisterAction page={page} onChanged={onRefresh} />
        ) : undefined
      }
      outOfDate={outOfDate}
      {...pull}
    >
      <View className="gap-7">
        {eventsPart}
        {registration === null ? (
          <ErrorBlock title={"Couldn\u2019t load who is going"} onRetry={() => void onRefresh()} />
        ) : (
          <View>
            <SectionHeading
              title={finished ? "Went" : "Going"}
              // Organizers join here: the button at the bottom is for the start.
              right={
                !runs ? undefined : isIn ? (
                  changeMine
                ) : (
                  <RegisterAction page={page} small onChanged={onRefresh} />
                )
              }
            />
            {count === 0 ? (
              <Quiet>{finished ? "Nobody joined." : "Nobody yet."}</Quiet>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"People, " + countText}
                onPress={() =>
                  router.push({ pathname: "/cubemeet-participants", params: { id: cubemeet.id } })
                }
                className="min-h-[44px] flex-row items-center gap-2.5 active:opacity-70"
              >
                <Faces people={page.faces} />
                <View className="flex-1" />
                <Text style={TABULAR} className="type-label-control text-muted">
                  {countText}
                </Text>
                <Icon name="next" size={17} color={colors.primary} />
              </Pressable>
            )}
          </View>
        )}
        {about !== "" ? (
          <View>
            <SectionHeading title="About" />
            <Text className="type-body-regular text-neutral">{about}</Text>
          </View>
        ) : null}
        <View>
          <SectionHeading title="Hosted by" />
          {community ? (
            <ListRow
              picture={<CommunitySquare name={community.name} />}
              title={community.name}
              detail={
                // Someone outside a private community can't count its members.
                !page.memberCount
                  ? "Community"
                  : page.memberCount + (page.memberCount === 1 ? " member" : " members")
              }
              onPress={() =>
                router.push({ pathname: "/communities/[id]", params: { id: community.id } })
              }
              last
            />
          ) : (
            <ListRow
              picture={
                <Avatar
                  name={creator?.name ?? "Someone"}
                  path={creator?.avatarPath ?? null}
                  size={44}
                />
              }
              title={creator?.name ?? "Someone"}
              detail="Organizer"
              onPress={
                creator
                  ? () => router.push({ pathname: "/users/[id]", params: { id: creator.id } })
                  : undefined
              }
              last
            />
          )}
        </View>
      </View>
      <Presence>
        {sheet === "details" ? (
          <DetailsSheet page={page} onClose={closeSheet} onChanged={onRefresh} />
        ) : null}
      </Presence>
      <Presence>
        {sheet === "events" && registration ? (
          <EventPickerSheet
            cubemeetId={cubemeet.id}
            registration={registration}
            events={events ?? []}
            myCodes={myEventCodes}
            live={false}
            onClose={closeSheet}
            onChanged={onRefresh}
          />
        ) : null}
      </Presence>
      <Presence>
        {sharing ? <ShareSheet target={shareOfCubemeet(cubemeet)} onClose={closeShare} /> : null}
      </Presence>
      <ConfirmDialog
        {...start.dialog}
        tone="primary"
        title={"Start " + name + "?"}
        message={KINDS[cubemeet.kind].atStart}
        confirmLabel="Start"
        cancelLabel="Not yet"
      />
      {eventActions.overlays}
    </Page>
  );
}
