import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RoundButton, RoundMark } from "@/components/ui/round-button";
import { EventIcon } from "@/features/cubemeets/event-icon";
import { colors } from "@/theme/colors";

import type { HomeMeet, WaitingRound } from "./home-api";
import { liveRowText } from "./home-text";
import { PeopleCube, type CubeMiddle } from "./people-cube";

// Orange, at the corner of something that waits for you. Its edge has the color behind it.
function LiveSquare({ on }: { on: "tint" | "page" }) {
  return (
    <View
      className={
        "absolute h-[15px] w-[15px] rounded-[5px] border-2 bg-live " +
        (on === "tint" ? "-right-2.5 -top-1.5 border-tint" : "-right-1 -top-1 border-card")
      }
    />
  );
}

// A round you run that needs one tap: it has finished and the next one can start.
export function WaitingCard({
  item,
  here,
  onStart,
}: {
  item: WaitingRound;
  // It belongs to the Cubemeet on the stage, so its name is already there.
  here: boolean;
  onStart: () => void;
}) {
  const line = here
    ? item.finished === 1
      ? "1 person finished"
      : "All " + item.finished + " finished"
    : item.cubemeetName;
  return (
    <View className="min-h-[82px] flex-row items-center gap-4 rounded-card bg-tint py-3 pl-[18px] pr-3.5">
      <View>
        <EventIcon code={item.event} size={34} color={colors.primary} hidden />
        <LiveSquare on="tint" />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="type-body-name text-ink">
          {item.eventName}
        </Text>
        <Text numberOfLines={3} className="type-body-small text-muted">
          {line}
        </Text>
      </View>
      <Button
        small
        label={"Start " + item.next}
        accessibilityLabel={"Start " + item.next + " of " + item.eventName}
        onPress={onStart}
      />
    </View>
  );
}

export function middleOf(meet: HomeMeet): CubeMiddle {
  if (meet.isIn) return "you";
  return meet.canJoin ? "join" : "person";
}

// Another live Cubemeet. The button does what comes next for you.
export function LiveRow({
  meet,
  myName,
  joining,
  last,
  onOpen,
  onJoin,
  onEnter,
}: {
  meet: HomeMeet;
  myName: string;
  joining: boolean;
  last: boolean;
  onOpen: () => void;
  onJoin: () => void;
  onEnter: () => void;
}) {
  const waits = meet.place === "waits";
  const line = liveRowText(meet);
  const middle = middleOf(meet);
  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={meet.name + ", " + line}
        onPress={onOpen}
        className="flex-1"
      >
        {({ pressed }) => (
          <View className="min-h-[92px] flex-row items-center gap-3.5 py-3.5">
            {pressed ? (
              <View className="absolute -left-3.5 bottom-0 right-0 top-0 rounded-tile bg-tint" />
            ) : null}
            <View>
              <PeopleCube
                height={61}
                small
                people={meet.people}
                // The plus stands beside the row; orange is only for what waits.
                middle={middle === "join" ? "person" : middle}
                myName={myName}
              />
              {waits ? <LiveSquare on="page" /> : null}
            </View>
            <View className="flex-1">
              <Text numberOfLines={2} className="type-body-name text-ink">
                {meet.name}
              </Text>
              <Text numberOfLines={2} className="type-body-small text-muted">
                {line}
              </Text>
            </View>
            {meet.place === "closed" ? (
              <View className="w-11 items-center">
                <Icon name="next" size={17} color={colors.primary} />
              </View>
            ) : null}
          </View>
        )}
      </Pressable>
      {waits ? (
        <RoundButton
          icon="watch"
          kind="main"
          size={44}
          label={"Enter my times in " + meet.name}
          onPress={onEnter}
        />
      ) : meet.place === "in" ? (
        <RoundMark label={"You\u2019re in"} />
      ) : meet.place === "joinable" ? (
        <RoundButton
          icon="plus"
          size={44}
          label={"Join " + meet.name}
          loading={joining}
          onPress={onJoin}
        />
      ) : null}
      {last ? null : <View className="absolute bottom-0 left-0 right-0 h-px bg-line" />}
    </View>
  );
}
