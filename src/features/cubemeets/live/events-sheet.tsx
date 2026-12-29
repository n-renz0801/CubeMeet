import { Pressable, Text, View } from "react-native";

import { Sheet } from "@/components/ui/sheet";
import { colors } from "@/theme/colors";

import { EventIcon } from "../event-icon";
import type { CubemeetEvent } from "../events-api";
import type { Round } from "../rounds-api";

import { partOf, type EventPart } from "./event-order";

const PARTS: { part: EventPart; title: string }[] = [
  { part: "live", title: "Live" },
  { part: "next", title: "Up next" },
  { part: "finished", title: "Finished" },
];

// All events at once, for a Cubemeet with more than fit in the row. Tapping one opens it.
export function EventsSheet({
  events,
  rounds,
  selected,
  waits,
  onSelect,
  onAdd,
  onClose,
}: {
  events: CubemeetEvent[];
  rounds: Round[];
  selected: string;
  waits: Set<string>;
  onSelect: (code: string) => void;
  // Organizers.
  onAdd?: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      visible
      title="Events"
      onClose={onClose}
      action={onAdd ? { icon: "plus", label: "Add events", onPress: onAdd } : undefined}
    >
      <View className="gap-6 pb-2">
        {PARTS.map(({ part, title }) => {
          const own = events.filter((event) => partOf(event, rounds) === part);
          if (own.length === 0) return null;
          return (
            <View key={part} className="gap-2.5">
              <Text accessibilityRole="header" className="type-heading-group text-ink">
                {title}
              </Text>
              {/* Two beside each other, with half the gap around each. */}
              <View className="-m-1 flex-row flex-wrap">
                {own.map((event) => {
                  const on = event.code === selected;
                  const waiting = waits.has(event.code);
                  return (
                    <View key={event.code} className="w-1/2 p-1">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        accessibilityLabel={event.name + (waiting ? ", waiting for you" : "")}
                        onPress={() => onSelect(event.code)}
                        className={
                          "min-h-[58px] flex-row items-center gap-2.5 rounded-tile pl-3.5 pr-2 " +
                          (on
                            ? "bg-primary active:bg-primary-pressed"
                            : part === "finished"
                              ? "border-[1.5px] border-line active:bg-tint"
                              : "bg-tint active:bg-line")
                        }
                      >
                        <EventIcon
                          code={event.code}
                          size={24}
                          color={
                            on
                              ? colors.onPrimary
                              : part === "finished"
                                ? colors.tintMid
                                : colors.primary
                          }
                          hidden
                        />
                        <Text
                          numberOfLines={2}
                          maxFontSizeMultiplier={1.4}
                          className={
                            "type-label-control flex-1 " + (on ? "text-on-primary" : "text-ink")
                          }
                        >
                          {event.name}
                        </Text>
                      </Pressable>
                      {waiting ? (
                        <View className="absolute right-0 top-0 h-3.5 w-3.5 rounded-[5px] border-2 border-card bg-live" />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}
