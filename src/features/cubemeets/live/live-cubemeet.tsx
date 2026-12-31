import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState, type ReactElement, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Arrive } from "@/components/ui/arrive";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon } from "@/components/ui/icon";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { Stage } from "@/components/ui/stage";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { shareOfCubemeet } from "@/features/sharing/links";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { AddPeopleSheet } from "../add-people-sheet";
import { undoRoundStart } from "../advancement-api";
import { DetailsSheet } from "../details-sheet";
import { EntrySheet } from "../entry/entry-sheet";
import type { CubemeetEvent } from "../events-api";
import { InvitationAction, invitationLine } from "../invitation-action";
import { InvitePeopleSheet } from "../invite-people-sheet";
import { RegisterAction } from "../register-action";
import { resultsToShare } from "../result-image/content";
import { ShareResultsSheet } from "../result-image/share-results-sheet";
import { useRoundLive } from "../round-live";
import { countedOf, isDone, type ResultRow } from "../round-results-api";
import {
  currentRound,
  formatName,
  hasAverage,
  inWords,
  roundLock,
  roundName,
  roundsOf,
  setRoundStatus,
  type Round,
} from "../rounds-api";
import { cubemeetName, type CubemeetPage } from "../use-cubemeet-page";
import { useEventActions } from "../use-event-actions";
import { useRound, type RoundFrame } from "../use-round";

import { AdvanceSheet, ScrambleQuestion } from "./advance-sheet";
import { ChangeCard } from "./change-card";
import { sortEvents, waitsForYou } from "./event-order";
import { EventsRow } from "./events-row";
import { EventsSheet } from "./events-sheet";
import { HeaderPill, LiveTitle, MeetTitle, StageCube } from "./live-header";
import { MyScramblesSheet } from "./my-scrambles-sheet";
import { listNames } from "./names";
import { Podium, winnersOf } from "./podium";
import { RoundsSheet } from "./rounds-sheet";
import { RoundsSwitch } from "./rounds-switch";
import { CutLine, StandingRow } from "./standing-row";
import { hasFirstScramble, useFirstScramble } from "./use-first-scramble";

// While a round loads: the stage stays as it is, so the event and the round can move to their new place.
const NO_ROWS = { items: [], keyOf: (row: ResultRow) => row.profileId, row: () => <></> };

type SheetKind =
  "details" | "advance" | "rounds" | "events" | "people" | "invite" | "scrambles" | "share";

// The event the page opens on: one that is being solved now, mine before others; else the first that is
// not finished.
function firstEvent(events: CubemeetEvent[], rounds: Round[], mine: string[]): string | null {
  const live = events.filter((event) =>
    rounds.some((round) => round.eventCode === event.code && round.status === "ongoing"),
  );
  const open = events.filter((event) => !event.isEnded);
  const pick =
    live.find((event) => mine.includes(event.code)) ??
    live[0] ??
    open.find((event) => mine.includes(event.code)) ??
    open[0] ??
    events[0];
  return pick?.code ?? null;
}

// The people who still have solves to do, in one sentence for the question that ends the Final.
function notRanked(people: ResultRow[]): string {
  const names = listNames(people.map((person) => person.name));
  if (people.length === 0) return "The event is finished then. Times can still be fixed.";
  return people.length === 1
    ? names + " isn\u2019t done and won\u2019t be ranked."
    : names + " aren\u2019t done and won\u2019t be ranked.";
}

// Takes the start back, as long as nobody has a time. A pill in the middle, not a full button.
function UndoPill({ working, onPress }: { working: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Undo the start"
      accessibilityState={{ busy: working, disabled: working }}
      disabled={working}
      onPress={onPress}
      className={
        "h-14 flex-row items-center gap-2.5 self-center rounded-full bg-line px-7 active:bg-picked" +
        (working ? " opacity-60" : "")
      }
    >
      <Icon name="undo" size={22} color={colors.primary} />
      <Text
        maxFontSizeMultiplier={1.4}
        textBreakStrategy="simple"
        className="type-button-main px-px text-primary"
      >
        Undo
      </Text>
    </Pressable>
  );
}

// The page of a Cubemeet that is live. The stage says which event and round, the sheet has everyone in it
// with their solves. Everyone sees the same; organizers also get the buttons that run it.
// `start` opens one event of a Cubemeet that is not live too: before the start with the reason why its
// rounds are locked, after the end read only.
export function LiveCubemeet({
  page,
  start: opening,
  outOfDate,
  onRefresh,
  onBack,
}: {
  page: CubemeetPage;
  // The event to open on, the round when it is not the current one, and what opens by itself.
  start: { eventCode: string; roundId: string | null; opens: "me" | "advance" | null } | null;
  outOfDate: boolean;
  onRefresh: () => Promise<void>;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { cubemeet, role, registration, myEventCodes } = page;
  // The events and rounds as last read with a round; until then the ones of the page.
  const [frame, setFrame] = useState<RoundFrame | null>(null);
  const events = frame?.events ?? page.events ?? [];
  const rounds = frame?.rounds ?? page.rounds;
  const status = frame?.status ?? cubemeet.status;
  const live = status === "ongoing";
  const runs = role !== "visitor" && status !== "concluded";

  // Kept while the page is open, so the view never jumps to another event by itself.
  const [chosen, setChosen] = useState(
    () => opening?.eventCode ?? firstEvent(events, rounds, myEventCodes),
  );
  // The rounds picked by hand, per event. Without one the page follows the current round.
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    opening?.roundId ? { [opening.eventCode]: opening.roundId } : {},
  );
  // What is open, with the round it is about: another round closes it.
  const [sheet, setSheet] = useState<{ kind: SheetKind; roundId: string | null } | null>(() =>
    opening?.opens === "advance" ? { kind: "advance", roundId: opening.roundId } : null,
  );
  const [entry, setEntry] = useState<{ row: ResultRow; roundId: string } | null>(null);
  // Your own times open as soon as the round is read.
  const [opensMine, setOpensMine] = useState(opening?.opens === "me");
  const [working, setWorking] = useState<"start" | "undo" | null>(null);
  const [scrambleAnswer, setScrambleAnswer] = useState<"keep" | "new" | null>(null);
  const [askingScramble, setAskingScramble] = useState(false);
  // Why the last start or undo did not work, with its round.
  const [problem, setProblem] = useState<{ roundId: string; text: string } | null>(null);
  const firstScramble = useFirstScramble();

  const event =
    events.find((item) => item.code === chosen) ??
    events.find((item) => item.code === firstEvent(events, rounds, myEventCodes)) ??
    null;
  const own = event === null ? [] : roundsOf(rounds, event.code);
  const shown =
    // While someone enters times the page stays on that round, also when the next one starts.
    own.find((item) => item.id === entry?.roundId) ??
    own.find((item) => event !== null && item.id === picked[event.code]) ??
    currentRound(own);

  // The finished rounds a latecomer was already brought to. Null before the first read.
  const ledTo = useRef<ReadonlySet<string> | null>(null);

  const onFrame = useCallback(
    (next: RoundFrame) => {
      setFrame(next);
      // Who joins an event while a later round runs solves in Round 1, so the page shows that one:
      // when it opens, unless it opened on a round, and right after joining.
      const known = ledTo.current;
      const late = next.rounds.filter(
        (item) => item.status === "completed" && next.waiting.has(item.id),
      );
      ledTo.current = new Set([...(known ?? []), ...late.map((item) => item.id)]);
      const fresh = late.filter((item) => !known?.has(item.id));
      if (fresh.length > 0) {
        setPicked((old) => {
          const to = { ...old };
          for (const item of fresh) {
            if (known !== null || to[item.eventCode] === undefined) to[item.eventCode] = item.id;
          }
          return to;
        });
      }
      // Started or finished by someone else: the page itself changes.
      if (next.status !== cubemeet.status) void onRefresh();
    },
    [cubemeet.status, onRefresh],
  );
  const { data, failed, load, retry } = useRound(cubemeet.id, shown?.id ?? null, onFrame);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useRoundLive(cubemeet.id, shown?.id ?? null, load);

  const reloadAll = () => Promise.all([onRefresh(), load()]);
  const reload = () => void reloadAll();
  const refreshAll = async () => {
    await reloadAll();
  };
  const pull = usePullRefresh(reloadAll);
  const eventActions = useEventActions({
    cubemeetId: cubemeet.id,
    events,
    rounds,
    onChanged: reload,
  });

  // The list and the switch come from the same read, so take the round from there once it is in.
  const round = data?.round ?? shown;
  const next =
    round === null ? null : (own.find((item) => item.number === round.number + 1) ?? null);
  const name = round === null ? "" : roundName(round, own);
  const nextName = next === null ? "" : roundName(next, own);
  const organizer = data?.organizer ?? false;
  const averaged = round !== null && hasAverage(round.format);
  const rows = data?.rows ?? [];
  const started = round !== null && round.status !== "upcoming";
  const solves = rows.reduce((sum, row) => sum + row.attempts.length, 0);
  const unfinished = rows.filter((row) => !isDone(row));

  if (opensMine && data !== null && round !== null) {
    setOpensMine(false);
    const mine = rows.find((row) => row.profileId === data.myId);
    if (mine && data.canEnter) setEntry({ row: mine, roundId: round.id });
  }

  const ordered = sortEvents(events, rounds);
  const waits = new Set(
    events
      .filter((item) => waitsForYou(item, rounds, frame?.waiting ?? new Set(), runs))
      .map((item) => item.code),
  );

  // Back to following the current round.
  function follow() {
    if (event) setPicked((old) => ({ ...old, [event.code]: "" }));
  }

  function open(kind: SheetKind) {
    setSheet({ kind, roundId: round?.id ?? null });
  }
  const closeSheet = () => setSheet(null);

  // The same rule as in the database: the creator stays, and only the creator removes an organizer.
  function mayRemove(profileId: string): boolean {
    if (role === "creator") return profileId !== cubemeet.creatorId;
    return page.organizers !== null && !page.organizers.some((person) => person.id === profileId);
  }
  const isOpen = (kind: SheetKind) =>
    sheet !== null && sheet.kind === kind && sheet.roundId === (round?.id ?? null);

  // Round 1 starts with one tap. When its start was undone before, it asks about the first scramble
  // it has.
  async function start(scramble: "keep" | "new" | null) {
    if (round === null) return;
    setProblem(null);
    setWorking("start");
    setScrambleAnswer(scramble);
    let text: string | null = null;
    if (scramble === "new") text = await firstScramble.replace(round);
    if (text === null) {
      const result = await setRoundStatus(round.id, "ongoing");
      if (!result.ok) text = result.message;
    }
    setWorking(null);
    setScrambleAnswer(null);
    setAskingScramble(false);
    if (text !== null) setProblem({ roundId: round.id, text });
    else feel.done();
    reload();
  }

  async function undo() {
    if (round === null) return;
    setProblem(null);
    setWorking("undo");
    const result = await undoRoundStart(round.id);
    setWorking(null);
    if (!result.ok) setProblem({ roundId: round.id, text: result.message });
    else follow();
    reload();
  }

  const finish = useConfirmAction<Round>(async (target) => {
    const result = await setRoundStatus(target.id, "completed");
    if (!result.ok && result.stale) reload();
    return result;
  }, reload);

  // Someone who can go on was taken from a round that waits for the one before it.
  function openAdvance(from: Round) {
    if (event) setPicked((old) => ({ ...old, [event.code]: from.id }));
    setSheet({ kind: "advance", roundId: from.id });
  }

  // The one thing to do next: fixed at the bottom before the start, else at the end of the list.
  let footer: ReactNode = null;
  let end: ReactElement | undefined;
  if (event !== null && round !== null && data !== null && organizer) {
    if (round.status === "upcoming" && data.lock === null) {
      const before = own.find((item) => item.number === round.number - 1);
      footer = (
        <Button
          label={"Start " + name}
          loading={working === "start" && !askingScramble}
          onPress={() => {
            if (before) openAdvance(before);
            else if (round.startUndone && data.scrambles && hasFirstScramble(data.scrambles))
              setAskingScramble(true);
            else void start(null);
          }}
        />
      );
    } else if (round.status === "ongoing" && solves === 0) {
      footer = <UndoPill working={working === "undo"} onPress={() => void undo()} />;
    } else if (next !== null && next.status === "upcoming" && started) {
      end = (
        <Button
          label={"Start " + nextName}
          variant={round.status === "completed" ? "primary" : "secondary"}
          large
          onPress={() => open("advance")}
        />
      );
    } else if (next === null && round.status === "ongoing") {
      end = (
        <Button
          label={"Finish " + name}
          variant="secondary"
          large
          onPress={() => finish.ask(round)}
        />
      );
    }
  }
  // Organizers answer behind the bell.
  const invitation = live && !runs ? page.invitation : null;
  if (invitation) {
    footer = (
      <InvitationAction page={{ ...page, events }} invitation={invitation} onChanged={refreshAll} />
    );
  } else if (live && !runs && registration?.state === "open" && !registration.isRegistered) {
    footer = <RegisterAction page={{ ...page, events }} onChanged={refreshAll} />;
  }

  // The Final with its winners on the stage.
  const winners =
    event !== null && round !== null && next === null && round.status === "completed"
      ? winnersOf(rows, averaged)
      : [];

  // What happens in a private Cubemeet leaves it only through the people who run it.
  const shares = winners.length > 0 && (!cubemeet.isPrivate || role !== "visitor");

  const overlays = (
    <>
      {data !== null && round !== null ? (
        <>
          <Presence>
            {isOpen("advance") && next !== null && data.advancement !== null ? (
              <AdvanceSheet
                round={round}
                nextName={nextName}
                people={rows}
                rows={data.advancement}
                askScramble={next.startUndone}
                replaceScramble={() => firstScramble.replace(next)}
                onClose={closeSheet}
                onStarted={() => {
                  closeSheet();
                  // Straight to the round that has just started.
                  if (event) setPicked((old) => ({ ...old, [event.code]: next.id }));
                  reload();
                }}
                onStale={reload}
              />
            ) : null}
          </Presence>
          <Presence>
            {isOpen("rounds") && event !== null ? (
              <RoundsSheet
                cubemeetId={cubemeet.id}
                event={event}
                rounds={own}
                roundId={round.id}
                onClose={closeSheet}
                onChanged={reload}
                onSaved={() => {
                  closeSheet();
                  reload();
                }}
              />
            ) : null}
          </Presence>
          <Presence>
            {isOpen("people") ? (
              <AddPeopleSheet
                cubemeetId={cubemeet.id}
                roundId={round.id}
                eventCode={round.eventCode}
                share={shareOfCubemeet(cubemeet)}
                onClose={closeSheet}
                onChanged={load}
              />
            ) : null}
          </Presence>
          <Presence>
            {isOpen("invite") && event !== null && data.myId !== null ? (
              <InvitePeopleSheet
                cubemeetId={cubemeet.id}
                myId={data.myId}
                event={event}
                share={shareOfCubemeet(cubemeet)}
                onClose={closeSheet}
              />
            ) : null}
          </Presence>
          <Presence>
            {isOpen("scrambles") && data.myId !== null ? (
              <MyScramblesSheet
                finished={round.status === "completed"}
                roundId={round.id}
                profileId={data.myId}
                done={
                  new Set(
                    (rows.find((row) => row.profileId === data.myId)?.attempts ?? []).map(
                      (item) => item.attempt,
                    ),
                  )
                }
                onClose={closeSheet}
              />
            ) : null}
          </Presence>
          <Presence>
            {isOpen("share") && event !== null && shares ? (
              <ShareResultsSheet
                results={resultsToShare(cubemeet, event, round, rows, averaged, data.records)}
                onClose={closeSheet}
              />
            ) : null}
          </Presence>
          <Presence>
            {entry !== null && entry.roundId === round.id ? (
              <EntrySheet
                key={entry.row.profileId}
                cubemeetId={cubemeet.id}
                roundId={round.id}
                eventCode={round.eventCode}
                eventName={data.eventName}
                first={round.number === 1}
                removable={round.number > 1 || mayRemove(entry.row.profileId)}
                profileId={entry.row.profileId}
                name={entry.row.name}
                required={entry.row.required}
                organizer={data.organizer}
                roundName={name}
                onClose={() => setEntry(null)}
                onChanged={reload}
              />
            ) : null}
          </Presence>
        </>
      ) : null}
      <Presence>
        {sheet?.kind === "details" ? (
          <DetailsSheet page={{ ...page, events }} onClose={closeSheet} onChanged={refreshAll} />
        ) : null}
      </Presence>
      <Presence>
        {isOpen("events") && event !== null ? (
          <EventsSheet
            events={events}
            rounds={rounds}
            selected={event.code}
            waits={waits}
            onSelect={(code) => {
              closeSheet();
              setChosen(code);
            }}
            onAdd={
              runs
                ? () => {
                    closeSheet();
                    eventActions.addEvents();
                  }
                : undefined
            }
            onClose={closeSheet}
          />
        ) : null}
      </Presence>
      <ScrambleQuestion
        visible={askingScramble}
        working={scrambleAnswer}
        onKeep={() => void start("keep")}
        onNew={() => void start("new")}
        onClose={() => setAskingScramble(false)}
      />
      <ConfirmDialog
        {...finish.dialog}
        tone="primary"
        title={"Finish " + inWords(name) + "?"}
        message={notRanked(unfinished)}
        confirmLabel="Finish"
      />
      {firstScramble.maker}
      {eventActions.overlays}
    </>
  );

  const stage = (
    <Stage
      toolbar={
        <Toolbar
          on="stage"
          onBack={onBack}
          right={
            // Before and after, all of that is on the page this one opened from.
            !live ? undefined : (
              <HeaderPill
                people={registration?.participantCount ?? null}
                onPeople={() =>
                  router.push({
                    pathname: "/cubemeet-participants",
                    params: { id: cubemeet.id },
                  })
                }
                onDetails={() => open("details")}
                onManage={
                  runs
                    ? () =>
                        router.push({
                          pathname: "/cubemeet-manage",
                          params: { id: cubemeet.id },
                        })
                    : undefined
                }
              />
            )
          }
        />
      }
      art={<StageCube top={insets.top} />}
    >
      {live ? (
        <LiveTitle
          name={cubemeetName(cubemeet)}
          kind={cubemeet.kind}
          isPrivate={cubemeet.isPrivate}
          location={cubemeet.location}
          line={invitation ? invitationLine({ ...page, events }) : undefined}
        />
      ) : (
        <MeetTitle
          name={cubemeetName(cubemeet)}
          cubemeet={cubemeet}
          tight
          onDetails={() => open("details")}
        />
      )}
      {event !== null ? (
        <EventsRow
          events={ordered}
          selected={event.code}
          waits={waits}
          onSelect={setChosen}
          onAdd={runs ? eventActions.addEvents : undefined}
          onAll={() => open("events")}
        />
      ) : null}
      {round !== null ? (
        <RoundsSwitch
          key={event?.code}
          rounds={own}
          selected={round.id}
          locked={
            new Set(
              own.filter((item) => roundLock(item, own, status) !== null).map((item) => item.id),
            )
          }
          onSelect={(id) => {
            if (event) setPicked((old) => ({ ...old, [event.code]: id }));
          }}
          onEdit={runs ? () => open("rounds") : undefined}
        />
      ) : (
        <View className="h-9" />
      )}
      {winners.length > 0 ? (
        // The button starts a little above the podium, under the pencil of the rounds.
        <View className="-mt-3 pt-3">
          <Podium winners={winners} myId={data?.myId ?? null} averaged={averaged} />
          {shares ? (
            <View className="absolute right-5 top-0">
              <RoundButton
                icon="share"
                kind="glass"
                label="Share results"
                onPress={() => open("share")}
              />
            </View>
          ) : null}
        </View>
      ) : null}
      {winners.length > 0 ? <View className="h-[26px]" /> : null}
    </Stage>
  );

  let body: ReactNode = null;
  let list: Parameters<typeof Page<ResultRow>>[0]["list"];
  let dock: { key: string; row: ReactElement } | undefined;

  if (page.events === null && frame === null) {
    body = <ErrorBlock title={"Couldn\u2019t load events"} onRetry={reload} />;
  } else if (event === null) {
    body = (
      <StateBlock
        art="first"
        title="No events yet"
        line={runs ? undefined : "The organizers haven\u2019t added events yet."}
        action={
          runs ? { label: "Add events", icon: "plus", onPress: eventActions.addEvents } : undefined
        }
      />
    );
  } else if (shown === null) {
    body = (
      <StateBlock
        art="first"
        title="No rounds yet"
        action={
          runs
            ? { label: "Add round", icon: "plus", onPress: () => eventActions.addRound(event) }
            : undefined
        }
      />
    );
  } else if (data === null) {
    body = failed ? (
      <ErrorBlock title={"Couldn\u2019t load results"} onRetry={retry} />
    ) : (
      <LoadingRows label="Loading results" rows={6} />
    );
  } else if (round === null || data.round === null) {
    body = (
      <StateBlock
        art="search"
        title="This round was removed"
        action={{ label: "Show the others", onPress: follow }}
      />
    );
  } else {
    const inRound = data.myId !== null && rows.some((row) => row.profileId === data.myId);
    const scrambles = data.scrambles !== null || (started && inRound);
    const current = round;

    const rowOf = (row: ResultRow, docked = false) => (
      <StandingRow
        row={row}
        you={row.profileId === data.myId}
        started={started}
        averaged={averaged}
        dropsTwo={current.format === "ao5"}
        marks={data.records.get(row.profileId)}
        docked={docked}
        onPress={data.canEnter ? () => setEntry({ row, roundId: current.id }) : undefined}
      />
    );

    body = (
      <Arrive key={round.id} always>
        {/* The list runs wider than the text of a page. */}
        <View className="-mx-5 -mt-1.5">
          {/* With large text the buttons go below the heading. */}
          <View className="min-h-[48px] flex-row flex-wrap items-center gap-2 px-5 pb-3">
            <View accessible accessibilityRole="header" className="grow gap-0.5">
              <Text className="type-heading-section text-ink">
                {started ? "Standings" : "Up next"}
              </Text>
              <Text className="type-body-small text-muted">{formatName(round.format)}</Text>
            </View>
            <View className="flex-row items-center gap-2">
              {scrambles ? (
                <Button
                  label="Scrambles"
                  icon="shuffle"
                  variant="secondary"
                  onPress={() =>
                    data.scrambles === null
                      ? open("scrambles")
                      : router.push({
                          pathname: "/cubemeet-round-scrambles",
                          params: { id: cubemeet.id, round: round.id },
                        })
                  }
                />
              ) : null}
              {/* Round 1 has everyone in the event, so there people are invited to the event. Who is
                  in a later round comes out of the one before it, and once it has started people can
                  be added by hand. */}
              {runs && round.number === 1 && event.isEnded === false ? (
                <RoundButton
                  icon="addperson"
                  label={"Invite people to " + event.name}
                  onPress={() => open("invite")}
                />
              ) : null}
              {organizer && round.number > 1 && started ? (
                <RoundButton
                  icon="addperson"
                  label={"Add people to " + inWords(name)}
                  onPress={() => open("people")}
                />
              ) : null}
            </View>
          </View>
          {problem !== null && problem.roundId === round.id ? (
            <View className="px-5 pb-3">
              <Note kind="problem" text={problem.text} />
            </View>
          ) : null}
          {data.lock !== null ? (
            <View className="px-5 pb-3">
              <Note icon="lock" text={data.lock} />
            </View>
          ) : null}
          {data.changes.length > 0 && data.advancement !== null && next !== null ? (
            <ChangeCard
              roundId={round.id}
              nextName={nextName}
              changes={data.changes}
              advancement={data.advancement}
              people={rows}
              onChanged={reload}
            />
          ) : null}
          {rows.length === 0 ? (
            <View className="px-5">
              <StateBlock
                art="first"
                title={round.number === 1 ? "No one is in this event yet" : "Not decided yet"}
                line={round.number === 1 ? undefined : "Who is in shows up when the round starts."}
              />
              {end}
            </View>
          ) : null}
        </View>
      </Arrive>
    );

    if (rows.length > 0) {
      const { cutAfter } = data;
      const cutText =
        "Top " +
        (round.rule.value ?? "") +
        (round.rule.method === "top_percent" ? "%" : "") +
        " advance";
      list = {
        items: rows,
        keyOf: (row) => row.profileId,
        set: round.id,
        glides: true,
        front: data.myId ?? undefined,
        row: (row, index) => (
          <>
            {rowOf(row)}
            {cutAfter === index + 1 ? <CutLine text={cutText} /> : null}
          </>
        ),
        end: end ? <View className="-mx-2 pt-7">{end}</View> : undefined,
      };
      const mine = rows.find((row) => row.profileId === data.myId);
      // Before the start, and before the first solve of anyone, there is no place to keep in view.
      if (started && mine && (footer === null || countedOf(mine).length > 0)) {
        dock = { key: mine.profileId, row: rowOf(mine, true) };
      }
    }
  }

  return (
    <Page
      arrives="afterLoading"
      stage={stage}
      footer={footer}
      outOfDate={outOfDate || (failed && data !== null)}
      list={list ?? NO_ROWS}
      dock={dock}
      {...pull}
    >
      {body}
      {overlays}
    </Page>
  );
}
