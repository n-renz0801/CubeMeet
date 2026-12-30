import type { ReactNode } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { Title } from "@/components/ui/title";
import { usePressed } from "@/components/ui/use-pressed";
import { MeetLabels } from "@/features/cubemeets/kind";
import { liveLine, placeLine } from "@/features/cubemeets/live/live-header";
import { shortWhen } from "@/features/cubemeets/when-text";
import { colors } from "@/theme/colors";

import { HomeCube } from "./arriving-cube";
import type { HomeData, HomeMeet } from "./home-api";
import { middleOf } from "./home-rows";
import { cameText, endedText, joinText, placesLeft, roundText, untilText } from "./home-text";
import { MySolves } from "./my-solves";
import type { CubeMe, CubeMiddle, CubePerson } from "./people-cube";
import { Rise } from "./rise";
import { Ticket } from "./ticket";

// What the cube needs to come up with Home.
export type CubeArrival = Pick<Parameters<typeof HomeCube>[0], "from" | "root" | "onPlace">;

export type StageActions = {
  // The ticket of one you can join is working.
  busy: boolean;
  onJoin: (meet: HomeMeet) => void;
  onOpen: (meet: HomeMeet) => void;
  // Your round: with your own times open, or its standings.
  onRound: (meet: HomeMeet, enter: boolean) => void;
  onHost: () => void;
  onFindPeople: () => void;
};

const LONG_NAME = 34;

function LiveLine({ text }: { text: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <View className="h-2.5 w-2.5 rounded-[3px] bg-live" />
      <Text className="type-label-control shrink text-on-primary">{text}</Text>
    </View>
  );
}

function IconLine({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <Icon name={icon} size={17} color={colors.onPrimary} />
      <Text numberOfLines={2} className="type-label-control shrink text-on-primary">
        {text}
      </Text>
    </View>
  );
}

// The cube in the middle with everything under it.
function Centered({
  cube,
  people,
  middle,
  me,
  title,
  onJoin,
  arrival,
  children,
  below,
}: {
  cube: number;
  people: CubePerson[] | null;
  middle: CubeMiddle;
  me: CubeMe;
  title: string;
  // The orange place was tapped.
  onJoin?: () => void;
  arrival: CubeArrival;
  // Under the title.
  children?: ReactNode;
  below: ReactNode;
}) {
  const window = useWindowDimensions();
  // Everything still fits above the pill on a small phone.
  const size = window.height < 720 || window.width < 350 ? Math.min(cube, 160) : cube;
  const long = title.length > LONG_NAME;
  return (
    <View className="px-5 pt-[17px]">
      <View className="items-center">
        <HomeCube
          {...arrival}
          height={long ? Math.min(size, 170) : size}
          people={people}
          middle={middle}
          me={me}
          onJoin={onJoin}
        />
      </View>
      <View className="items-center gap-3 pb-6 pt-4">
        <Rise part="title" text>
          <Title
            kind={long ? "intro-small" : "intro"}
            numberOfLines={3}
            maxFontSizeMultiplier={1.2}
            // Lines of about the same length: never one short word alone on the last one.
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="push-out"
            className={
              "text-center text-on-primary web:[text-wrap:balance] " +
              (long ? "max-w-[346px]" : "max-w-[270px]")
            }
          >
            {title}
          </Title>
        </Rise>
        {children ? <Rise part="lines">{children}</Rise> : null}
      </View>
      <Rise part="ticket">{below}</Rise>
      <View className="h-7" />
    </View>
  );
}

function MeetLines({ meet }: { meet: HomeMeet }) {
  if (meet.status === "ongoing") return <LiveLine text={liveLine(meet.location)} />;
  if (meet.status === "concluded") return <IconLine icon="meets" text={endedText(meet)} />;
  const when = shortWhen(meet.dates, meet.location);
  const place = placeLine(meet.location);
  if (when === null && place === null) return null;
  return (
    <View className="flex-row flex-wrap items-center justify-center gap-x-[18px] gap-y-2">
      {when ? <IconLine icon="meets" text={when} /> : null}
      {place ? (
        <IconLine icon={meet.location.type === "online" ? "link" : "pin"} text={place} />
      ) : null}
    </View>
  );
}

// You are in it and it is live: the name beside the cube, your times under it.
function LiveStage({
  meet,
  me,
  arrival,
  actions,
}: {
  meet: HomeMeet;
  me: CubeMe;
  arrival: CubeArrival;
  actions: StageActions;
}) {
  const { width } = useWindowDimensions();
  const cube = width < 380 ? 132 : 159;
  const { myRound } = meet;
  const follow = (
    <Button variant="stage" large label="Follow it live" onPress={() => actions.onOpen(meet)} />
  );
  return (
    <View className="pb-1">
      <View className="flex-row gap-3 pl-5 pr-1.5 pt-[21px]" style={{ minHeight: cube + 21 }}>
        <View className="flex-1 gap-3 pt-[5px]">
          <Rise part="title" text>
            <Title
              kind={meet.name.length > 26 ? "home-small" : width < 380 ? "stage-small" : "stage"}
              numberOfLines={5}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.1}
              className="text-on-primary"
            >
              {meet.name}
            </Title>
          </Rise>
          <Rise part="lines">
            <View className="gap-3">
              <MeetLabels kind={meet.kind} isPrivate={meet.isPrivate} />
              <LiveLine text={liveLine(meet.location)} />
            </View>
          </Rise>
        </View>
        <HomeCube {...arrival} height={cube} people={meet.people} middle={middleOf(meet)} me={me} />
      </View>
      <Rise part="round">
        {myRound ? (
          <MySolves
            cubemeetId={meet.id}
            round={myRound}
            button={
              meet.place === "waits" ? (
                <Button
                  variant="stage"
                  large
                  icon="watch"
                  label="Enter my times"
                  onPress={() => actions.onRound(meet, true)}
                />
              ) : (
                follow
              )
            }
            onStandings={() => actions.onRound(meet, false)}
          />
        ) : (
          <View className="px-5 pb-6 pt-6">{follow}</View>
        )}
      </Rise>
    </View>
  );
}

function MeetTicket({
  meet,
  torn,
  actions,
}: {
  meet: HomeMeet;
  torn: boolean;
  actions: StageActions;
}) {
  switch (meet.place) {
    case "joinable":
    case "open":
      return (
        <Ticket
          title="Count me in"
          line={joinText(meet)}
          busy={actions.busy}
          onPress={() => actions.onJoin(meet)}
        />
      );
    case "next":
      return (
        <Ticket
          title={"You\u2019re in"}
          line={torn ? (placesLeft(meet) ?? untilText(meet)) : untilText(meet)}
          look={torn ? "torn" : "glass"}
          onPress={() => actions.onOpen(meet)}
        />
      );
    case "ended":
      return (
        <Ticket
          title="See the results"
          line={cameText(meet)}
          onPress={() => actions.onOpen(meet)}
        />
      );
    default:
      return (
        <Ticket
          title="Follow it live"
          line={roundText(meet)}
          onPress={() => actions.onOpen(meet)}
        />
      );
  }
}

// What matters most now, in one of eight ways (docs/SCREENS.md, page 2). `bare`: nothing follows it.
export function HomeStage({
  data,
  joinedId,
  bare,
  visitor,
  arrival,
  actions,
}: {
  data: HomeData;
  joinedId: string | null;
  bare: boolean;
  visitor: boolean;
  arrival: CubeArrival;
  actions: StageActions;
}) {
  const { stage: meet, me, cubedWith } = data;
  if (meet !== null && (meet.place === "waits" || meet.place === "in")) {
    return <LiveStage meet={meet} me={me} arrival={arrival} actions={actions} />;
  }
  if (meet !== null) {
    return (
      <Centered
        arrival={arrival}
        cube={200}
        people={meet.people}
        middle={meet.place === "ended" ? "you" : middleOf(meet)}
        me={me}
        title={meet.name}
        onJoin={() => actions.onJoin(meet)}
        below={<MeetTicket meet={meet} torn={joinedId === meet.id} actions={actions} />}
      >
        <View className="items-center gap-2">
          <MeetLabels kind={meet.kind} isPrivate={meet.isPrivate} />
          <MeetLines meet={meet} />
        </View>
      </Centered>
    );
  }
  // Nobody on your cube yet: this is your first time.
  const first = !visitor && (cubedWith ?? []).length === 0;
  return (
    <Centered
      arrival={arrival}
      cube={first ? (bare ? 242 : 215) : 200}
      people={cubedWith}
      middle="you"
      me={me}
      title={first ? "Fill your cube" : "When\u2019s the next one?"}
      below={
        <View className="gap-3">
          <Ticket
            title="Host a Cubemeet"
            line="In person or online"
            icon="plus"
            onPress={actions.onHost}
          />
          {first && bare ? <FindCubers onPress={actions.onFindPeople} /> : null}
        </View>
      }
    >
      {first ? (
        <Text className="type-body-strong text-center text-on-stage">
          Everyone you cube with gets a sticker.
        </Text>
      ) : null}
    </Centered>
  );
}

function FindCubers({ onPress }: { onPress: () => void }) {
  const { style, touch } = usePressed();
  return (
    <Animated.View style={style}>
      <Pressable
        {...touch}
        accessibilityRole="button"
        onPress={onPress}
        className="min-h-[56px] flex-row items-center justify-center gap-2.5 rounded-full border border-on-primary/20 bg-on-primary/15 px-7 py-2 active:bg-on-primary/30"
      >
        <Icon name="addperson" size={21} color={colors.onPrimary} />
        <Text
          maxFontSizeMultiplier={1.4}
          textBreakStrategy="simple"
          className="type-button-large px-0.5 text-on-primary"
        >
          Find cubers
        </Text>
      </Pressable>
    </Animated.View>
  );
}
