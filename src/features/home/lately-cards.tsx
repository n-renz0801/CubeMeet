import { useId, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { Avatar, initials } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { formatTime } from "@/features/cubemeets/round-results-api";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { CARD, CARD_LIGHT, CROWN, LOOSE, LOOSE_COLOR, type Loose } from "./card-shapes";
import type { LatelyCard, LatelyFriends, LatelyPodium, LatelyRecord } from "./home-api";
import { agoText, goingText, whereText } from "./home-text";

const GAP = 10;
const SIDE = 20;
const BLOCK = 54;
const STEP = 60;
const FACE = 76;
// The cards have a fixed height, like a picture.
const GROW = 1.1;

const SOFT_LAYERS = 9;

// A slanted piece with every edge moved out by `out`, and round corners.
function rounded(width: number, height: number, out: number): string {
  const corners = [
    [0.12 * width, 0],
    [0.62 * width, 0],
    [0.5 * width, height],
    [0, height],
  ];
  const edges = corners.map(([x, y], index) => {
    const [toX, toY] = corners[(index + 1) % 4];
    const length = Math.hypot(toX - x, toY - y);
    const [aside, up] = [((toY - y) / length) * out, (-(toX - x) / length) * out];
    return [x + aside, y + up, toX + aside, toY + up];
  });
  const [startX, startY] = edges[0];
  return (
    `M${startX} ${startY}` +
    edges
      .map(([, , x, y], index) => {
        const [nextX, nextY] = edges[(index + 1) % 4];
        return `L${x} ${y}A${out} ${out} 0 0 1 ${nextX} ${nextY}`;
      })
      .join("") +
    "Z"
  );
}

// Real blur is not there on every phone, so a soft piece is a few faint ones around each other. They
// have no outline: Android would add it to the fill and show an edge.
function LooseSticker({ sticker, fill }: { sticker: Loose; fill: string }) {
  const { left, top, width, height, turn, soft, corner, opacity, blur } = sticker;
  const edge = corner / 2;
  const least = Math.max(0.2, edge - blur * 0.8);
  return (
    <G
      transform={
        `translate(${left + width / 2} ${top + width / 2}) rotate(${-turn}) ` +
        `translate(${-0.31 * width} ${-height / 2})`
      }
    >
      {blur === 0 ? (
        <Path d={rounded(width, height, edge)} fill={fill} opacity={opacity} />
      ) : (
        Array.from({ length: SOFT_LAYERS }, (_, index) => (
          <Path
            key={index}
            d={rounded(
              width,
              height,
              least + ((edge + blur * 0.9 - least) * index) / (SOFT_LAYERS - 1),
            )}
            fill={soft ? LOOSE_COLOR.soft : fill}
            opacity={1 - Math.pow(1 - opacity, 1 / SOFT_LAYERS)}
          />
        ))
      )}
    </G>
  );
}

function Light({ confetti }: { confetti: boolean }) {
  // Several cards share one web page, so every name must be its own.
  const id = "card" + useId().replace(/[^\w]/g, "");
  return (
    <Svg
      width={CARD.width}
      height={CARD.height}
      viewBox={`0 0 ${CARD.width} ${CARD.height}`}
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        <LinearGradient id={id + "Base"} x1="0" y1="0" x2="0" y2="1">
          {CARD_LIGHT.base.map(({ offset, color }) => (
            <Stop key={offset} offset={offset} stopColor={color} />
          ))}
        </LinearGradient>
        <RadialGradient
          id={id + "Glow"}
          gradientUnits="userSpaceOnUse"
          cx={CARD.width / 2}
          cy={CARD.height * 0.32}
          r={CARD.width * 0.72}
        >
          {CARD_LIGHT.glow.map(({ offset, color, opacity }) => (
            <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
          ))}
        </RadialGradient>
        <LinearGradient id={id + "Loose"} x1="0" y1="0" x2="1" y2="1">
          <Stop offset={0} stopColor={LOOSE_COLOR.from} />
          <Stop offset={1} stopColor={LOOSE_COLOR.to} />
        </LinearGradient>
      </Defs>
      <Rect width={CARD.width} height={CARD.height} fill={`url(#${id}Base)`} />
      <Rect width={CARD.width} height={CARD.height} fill={`url(#${id}Glow)`} />
      {confetti
        ? LOOSE.map((sticker) => (
            <LooseSticker
              key={sticker.left + "-" + sticker.top}
              sticker={sticker}
              fill={`url(#${id}Loose)`}
            />
          ))
        : null}
    </Svg>
  );
}

function Crown() {
  const id = "crown" + useId().replace(/[^\w]/g, "");
  const shades = [
    { name: "Right", from: [39, 20.7], to: [58.5, 52.4], colors: CROWN.rightColors },
    { name: "Left", from: [17, 28], to: [36.6, 52.4], colors: CROWN.leftColors },
    { name: "Band", from: [19.5, 60.9], to: [58.5, 60.9], colors: CROWN.bandColors },
  ];
  return (
    <Svg width={78} height={78} viewBox="0 0 78 78">
      <Defs>
        {shades.map(({ name, from, to, colors: [start, end] }) => (
          <LinearGradient
            key={name}
            id={id + name}
            gradientUnits="userSpaceOnUse"
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
          >
            <Stop offset={0} stopColor={start} />
            <Stop offset={1} stopColor={end} />
          </LinearGradient>
        ))}
      </Defs>
      <G fill={CROWN.behind}>
        <Path d={CROWN.outline} stroke={CROWN.behind} strokeWidth={10.36} strokeLinejoin="round" />
        {CROWN.tips.map(([x, y]) => (
          <Circle key={x} cx={x} cy={y} r={6.58} />
        ))}
        <Rect x={16.575} y={54.356} width={44.85} height={13.163} rx={6.58} />
      </G>
      <Path
        d={CROWN.outline}
        fill={CROWN.white}
        stroke={CROWN.white}
        strokeWidth={3.656}
        strokeLinejoin="round"
      />
      {CROWN.tips.map(([x, y]) => (
        <Circle key={x} cx={x} cy={y} r={3.656} fill={CROWN.white} />
      ))}
      <Path d={CROWN.right} fill={`url(#${id}Right)`} />
      <Path d={CROWN.left} fill={`url(#${id}Left)`} />
      <Rect x={19.5} y={57.281} width={39} height={7.313} rx={3.656} fill={`url(#${id}Band)`} />
    </Svg>
  );
}

// One card. The whole card opens the Cubemeet; `children` lie on top and never take the touch.
function Card({
  label,
  confetti = false,
  onPress,
  button,
  children,
}: {
  // Everything on it, spoken at once.
  label: string;
  confetti?: boolean;
  onPress: () => void;
  button?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View
      className="overflow-hidden rounded-card-large bg-primary"
      style={{ width: CARD.width, height: CARD.height }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={StyleSheet.absoluteFill}
        className="active:opacity-90"
      >
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="flex-1"
        >
          <Light confetti={confetti} />
          {children}
        </View>
      </Pressable>
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        className="rounded-card-large border border-on-primary/10"
      />
      {button}
    </View>
  );
}

function EventLine({
  event,
  text,
  quiet = false,
}: {
  event: string;
  text: string;
  quiet?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-center gap-[7px]">
      <EventIcon
        code={event}
        size={17}
        color={quiet ? colors.tintLight : colors.onPrimary}
        hidden
      />
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={GROW}
        className={"type-body-input px-0.5 " + (quiet ? "text-on-stage" : "text-on-primary")}
      >
        {text}
      </Text>
    </View>
  );
}

function RecordCard({ card, onOpen }: { card: LatelyRecord; onOpen: () => void }) {
  const type = card.type === "single" ? "Single" : "Average";
  const value = formatTime(card.cs);
  return (
    <Card
      confetti
      label={[
        card.person.name,
        "new record of " + card.community,
        value,
        card.eventName,
        type,
      ].join(", ")}
      onPress={onOpen}
    >
      <View className="absolute self-center" style={{ top: 66 }}>
        <View className="rounded-full border-4 border-card">
          <Avatar name={card.person.name} path={card.person.path} size={80} />
        </View>
      </View>
      <View className="absolute self-center" style={{ top: 8 }}>
        <Crown />
      </View>
      <View className="items-center px-4" style={{ paddingTop: 167 }}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={GROW}
          className="type-heading-dialog px-0.5 text-center text-on-primary"
        >
          {card.person.name}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={GROW}
          className="type-body-small px-0.5 text-center text-on-stage"
        >
          {card.community}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          allowFontScaling={false}
          style={TABULAR}
          className="type-time-record px-1 text-center text-on-primary"
        >
          {value}
        </Text>
        <EventLine event={card.event} text={type} />
      </View>
    </Card>
  );
}

function PodiumCard({
  card,
  myId,
  onOpen,
}: {
  card: LatelyPodium;
  myId: string | null;
  onOpen: () => void;
}) {
  const when = agoText(card.at);
  // First in the middle, second left, third right.
  const columns = [1, 0, 2];
  return (
    <Card
      label={[
        card.meetName,
        card.eventName + " podium, " + when,
        ...card.people.map(
          (person) => person.place + ", " + (person.id === myId ? "You" : person.name),
        ),
      ].join(", ")}
      onPress={onOpen}
    >
      <View className="items-center px-4 pt-6" style={{ gap: 2 }}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={GROW}
          className="type-heading-section px-0.5 text-center text-on-primary"
        >
          {card.meetName}
        </Text>
        <EventLine event={card.event} text={card.eventName + ", " + when} quiet />
      </View>
      {card.people.map((person, index) => {
        // Who shares a place stands equally high.
        const top = 92 + STEP * (person.place - 1);
        const left = 72 + STEP * columns[index];
        const mine = person.id === myId;
        return (
          <View key={person.id} className="absolute gap-1.5" style={{ left, top }}>
            {mine && person.path === null ? (
              // You are the white one, as on the cube.
              <View
                style={{ width: BLOCK, height: BLOCK }}
                className="items-center justify-center rounded-full bg-card"
              >
                <Text
                  allowFontScaling={false}
                  className="font-heading-extrabold text-primary"
                  style={{ fontSize: 19, lineHeight: 25 }}
                >
                  {initials(person.name)}
                </Text>
              </View>
            ) : (
              <Avatar name={person.name} path={person.path} size={BLOCK} />
            )}
            {Array.from({ length: 4 - person.place }, (_, step) => (
              <View
                key={step}
                style={{ width: BLOCK, height: BLOCK }}
                className={
                  "items-center justify-center rounded-chip " +
                  (person.place === 1 ? "bg-card" : "border border-on-primary/20 bg-on-primary/20")
                }
              >
                {step === 0 ? (
                  <Text
                    allowFontScaling={false}
                    className={
                      "type-number-podium px-0.5 " +
                      (person.place === 1 ? "text-primary" : "text-on-primary")
                    }
                  >
                    {person.place}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        );
      })}
    </Card>
  );
}

function FriendsCard({
  card,
  joining,
  onOpen,
  onJoin,
}: {
  card: LatelyFriends;
  joining: boolean;
  onOpen: () => void;
  onJoin: () => void;
}) {
  const who = goingText(card);
  const where = whereText(card);
  return (
    <Card
      label={[who, card.meetName, where].filter(Boolean).join(", ")}
      onPress={onOpen}
      button={
        card.isIn ? (
          <View
            accessible
            accessibilityLabel={"You\u2019re in"}
            className="absolute h-[52px] flex-row items-center gap-[7px] self-center rounded-full bg-on-primary/20 px-7"
            style={{ top: 262 }}
          >
            <Icon name="check" size={18} color={colors.onPrimary} />
            <Text maxFontSizeMultiplier={1.3} className="type-button-large px-0.5 text-on-primary">
              {"You\u2019re in"}
            </Text>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Count me in, " + card.meetName}
            accessibilityState={{ busy: joining, disabled: joining }}
            disabled={joining}
            onPress={onJoin}
            className="absolute h-[52px] min-w-[172px] items-center justify-center self-center rounded-full bg-card px-6 active:bg-line"
            style={{ top: 262 }}
          >
            {joining ? (
              <Spinner size={22} color={colors.primary} />
            ) : (
              <Text
                maxFontSizeMultiplier={1.3}
                textBreakStrategy="simple"
                className="type-button-large px-0.5 text-primary"
              >
                Count me in
              </Text>
            )}
          </Pressable>
        )
      }
    >
      <View className="flex-row justify-center" style={{ paddingTop: 44 }}>
        {card.people.map((person, index) => (
          <View
            key={person.id}
            className="rounded-full border-4 border-card"
            style={{ marginLeft: index === 0 ? 0 : -18, zIndex: 9 - index }}
          >
            <Avatar name={person.name} path={person.path} size={FACE - 8} />
          </View>
        ))}
      </View>
      <View className="items-center px-4 pt-5" style={{ gap: 4 }}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={GROW}
          className="type-body-small px-0.5 text-center text-on-stage"
        >
          {who}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={GROW}
          className="type-heading-dialog px-0.5 text-center text-on-primary"
        >
          {card.meetName}
        </Text>
        {where ? (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={GROW}
            className="type-body-small px-0.5 text-center text-on-stage"
          >
            {where}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

// What happened in your Cubemeets and communities, one card at a time. The app writes it: there is
// nothing to post, like or answer.
export function LatelyCards({
  cards,
  myId,
  joiningId,
  onOpen,
  onJoin,
}: {
  cards: LatelyCard[];
  myId: string | null;
  joiningId: string | null;
  onOpen: (meetId: string) => void;
  onJoin: (card: LatelyFriends) => void;
}) {
  const { width } = useWindowDimensions();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // Each card stops at the edge of the page. On a wide screen several fit, so it runs freely.
      snapToInterval={width < 640 ? CARD.width + GAP : undefined}
      decelerationRate={width < 640 ? "fast" : "normal"}
      className="-mx-5 mt-1.5"
      contentContainerStyle={{ gap: GAP, paddingHorizontal: SIDE }}
    >
      {cards.map((card) => {
        const open = () => onOpen(card.meetId);
        switch (card.kind) {
          case "record":
            return <RecordCard key={card.key} card={card} onOpen={open} />;
          case "podium":
            return <PodiumCard key={card.key} card={card} myId={myId} onOpen={open} />;
          case "friends":
            return (
              <FriendsCard
                key={card.key}
                card={card}
                joining={joiningId === card.meetId}
                onOpen={open}
                onJoin={() => onJoin(card)}
              />
            );
        }
      })}
    </ScrollView>
  );
}
