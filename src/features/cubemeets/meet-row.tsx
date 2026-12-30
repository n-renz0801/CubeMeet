import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { RoundButton, RoundMark } from "@/components/ui/round-button";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { EventIcon } from "./event-icon";
import type { ListedCubemeet } from "./list-cubemeets-api";
import type { LocationValue } from "./location-sheet";
import { listDay } from "./when-text";

// How many event icons fit beside the button on a small phone.
const MOST_ICONS = 6;

// Where it is, in a word or two: the town when the address is only that, else the venue.
export function shortPlace(location: LocationValue): string | null {
  if (location.type === "online") return "Online";
  if (location.type !== "physical") return null;
  const venue = location.venue.trim();
  const address = location.address.trim();
  const isTown = address !== "" && address.length <= 24 && !/[\d,]/.test(address);
  return (isTown ? address : venue || address) || null;
}

// Cut after a word, so the count follows right behind it: "Glorietta Activity..., 12 going".
function cut(place: string, most = 20): string {
  if (place.length <= most) return place;
  const start = place.slice(0, most);
  const space = start.lastIndexOf(" ");
  return (space > 8 ? start.slice(0, space) : start).replace(/[\s,.]+$/, "") + "\u2026";
}

// "38 of 60 going", "31 went". Null without an account.
function countText({ goingCount, capacity, status }: ListedCubemeet): string | null {
  if (goingCount === null) return null;
  if (status === "concluded") return goingCount === 0 ? "nobody went" : goingCount + " went";
  if (goingCount === 0) return "nobody yet";
  return goingCount + (capacity === null ? "" : " of " + capacity) + " going";
}

const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Place and count in one line. A long place is cut, the count never.
export function MeetLine({ item, onStage = false }: { item: ListedCubemeet; onStage?: boolean }) {
  const place = shortPlace(item.location);
  const count = countText(item);
  const look = "type-body-small " + (onStage ? "text-on-stage" : "text-muted");
  if (place === null && count === null) return null;
  return (
    <View className="flex-row">
      {place ? (
        <Text numberOfLines={1} className={look + " shrink"}>
          {count ? cut(place) : place}
        </Text>
      ) : null}
      {count ? (
        <Text numberOfLines={1} style={TABULAR} className={look + " shrink-0"}>
          {place ? ", " + count : upperFirst(count)}
        </Text>
      ) : null}
    </View>
  );
}

export function spokenMeet(item: ListedCubemeet): string {
  const online = item.location.type === "online";
  return [
    item.name,
    item.status === "ongoing" ? "live now" : null,
    listDay(item.dates, online, item.status === "concluded")?.spoken,
    shortPlace(item.location),
    countText(item),
    item.eventNames.length > 0 ? "events: " + item.eventNames.join(", ") : null,
    item.organizes ? "you organize it" : null,
  ]
    .filter(Boolean)
    .join(", ");
}

// One Cubemeet of a list: its day, name, place and events. At the right what matters most to the
// person: it is live, they run it, they are in, or they can join.
export function MeetRow({
  item,
  joining,
  onOpen,
  onJoin,
  last,
}: {
  item: ListedCubemeet;
  // Its plus was tapped and is still working.
  joining: boolean;
  onOpen: () => void;
  onJoin: () => void;
  last: boolean;
}) {
  const finished = item.status === "concluded";
  const day = listDay(item.dates, item.location.type === "online", finished);
  const shown = item.eventCodes.slice(0, MOST_ICONS);
  const more = item.eventCodes.length - shown.length;
  const word = item.status === "ongoing" ? "Live now" : item.organizes ? "Organizer" : null;

  const isIn = !finished && word === null && item.isIn;
  const canJoin = !finished && word === null && !item.isIn && item.canJoin;

  return (
    <View className="flex-row items-center gap-3 px-5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spokenMeet(item)}
        onPress={onOpen}
        className="flex-1"
      >
        {({ pressed }) => (
          <View className="min-h-[102px] flex-row gap-3 pb-4 pt-3.5">
            {pressed ? (
              <View className="absolute -left-3.5 bottom-0 right-0 top-0 rounded-tile bg-tint" />
            ) : null}
            <View className="min-w-[42px]">
              {day ? (
                <>
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={TABULAR}
                    className="type-number-date text-primary"
                  >
                    {day.day}
                  </Text>
                  <Text maxFontSizeMultiplier={1.2} className="type-label-caption text-muted">
                    {day.month}
                  </Text>
                  {day.year ? (
                    <Text maxFontSizeMultiplier={1.2} className="type-label-caption text-muted">
                      {day.year}
                    </Text>
                  ) : null}
                </>
              ) : (
                // No date yet.
                <View className="pt-1">
                  <Icon name="meets" size={24} color={colors.primary} />
                </View>
              )}
            </View>
            <View className="flex-1">
              <Text numberOfLines={1} className="type-body-name text-ink">
                {item.name}
              </Text>
              <MeetLine item={item} />
              {shown.length > 0 ? (
                <View className="flex-row items-center gap-[9px] pt-1.5">
                  {shown.map((code) => (
                    <EventIcon key={code} code={code} size={18} color={colors.primary} hidden />
                  ))}
                  {more > 0 ? (
                    <Text maxFontSizeMultiplier={1.2} className="type-label-caption text-muted">
                      {"+" + more}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
            {word || (!isIn && !canJoin) ? (
              <View className="justify-center">
                {word ? (
                  <Text maxFontSizeMultiplier={1.3} className="type-label-control text-muted">
                    {word}
                  </Text>
                ) : (
                  <Icon name="next" size={17} color={colors.primary} />
                )}
              </View>
            ) : null}
          </View>
        )}
      </Pressable>
      {isIn ? <RoundMark label={"You\u2019re in"} /> : null}
      {canJoin ? (
        <RoundButton
          icon="plus"
          size={44}
          label={"Join " + item.name}
          loading={joining}
          onPress={onJoin}
        />
      ) : null}
      {last ? null : <View className="absolute bottom-0 left-5 right-5 h-px bg-line" />}
    </View>
  );
}
