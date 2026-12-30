import { useEffect, useRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

import { EventChip } from "../event-chip";
import type { CubemeetEvent } from "../events-api";

// More than this and the row slides, with a button for the whole list next to it.
export const ROW_LIMIT = 5;

// Over the corner of a tile: finished, or waiting for you.
function CornerMark({ event, waits }: { event: CubemeetEvent; waits: boolean }) {
  if (event.isEnded) {
    return (
      <View className="absolute -right-1.5 -top-1.5 h-[19px] w-[19px] items-center justify-center rounded-full border-2 border-primary bg-on-stage">
        <Icon name="check" size={10} color={colors.primary} />
      </View>
    );
  }
  return waits ? (
    <View className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-[5px] border-2 border-primary bg-live" />
  ) : null;
}

// The events on the stage. Only the open one shows its name. Up to five fit, with the plus of
// organizers at the end; from six the row slides and the number beside it opens the whole list.
export function EventsRow({
  events,
  selected,
  waits,
  onSelect,
  onAdd,
  onAll,
}: {
  // In the order they stand in.
  events: CubemeetEvent[];
  selected: string;
  waits: Set<string>;
  onSelect: (code: string) => void;
  // Organizers.
  onAdd?: () => void;
  onAll: () => void;
}) {
  const many = events.length > ROW_LIMIT;
  const row = useRef<ScrollView>(null);
  const places = useRef(new Map<string, number>());

  // An event picked from the whole list comes into view.
  useEffect(() => {
    const x = places.current.get(selected);
    if (x !== undefined) row.current?.scrollTo({ x: Math.max(0, x - 20), animated: true });
  }, [selected]);

  return (
    <View
      className={"flex-row items-end " + (many ? "pr-5 pt-[26px]" : "pt-9")}
      accessibilityRole="tablist"
    >
      <ScrollView
        ref={row}
        horizontal
        showsHorizontalScrollIndicator={false}
        // Room for the marks, which stand a little above their tiles.
        style={{ flex: 1, marginTop: -10 }}
        contentContainerStyle={{
          flexGrow: 1,
          // Five and the plus just fit on a small phone.
          gap: onAdd && events.length === ROW_LIMIT ? 6 : 8,
          paddingTop: 10,
          paddingLeft: 20,
          paddingRight: many ? 12 : 20,
        }}
      >
        {events.map((event) => {
          const open = event.code === selected;
          const waiting = waits.has(event.code) && !open;
          return (
            <EventChip
              key={event.code}
              on="stage"
              code={event.code}
              name={event.name}
              spoken={[
                event.name,
                event.isEnded ? "finished" : "",
                waiting ? "waiting for you" : "",
              ]
                .filter(Boolean)
                .join(", ")}
              open={open}
              mark={
                event.isEnded || waiting ? <CornerMark event={event} waits={waiting} /> : undefined
              }
              // Without the plus the others share the width.
              style={!onAdd && !many && !open ? { flexGrow: 1, maxWidth: 60 } : undefined}
              onLayout={({ nativeEvent }) => places.current.set(event.code, nativeEvent.layout.x)}
              onPress={() => onSelect(event.code)}
            />
          );
        })}
        {onAdd && !many ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add events"
            onPress={onAdd}
            className="h-[46px] w-[46px] items-center justify-center rounded-chip border-[1.5px] border-on-primary/30 active:bg-on-primary/15"
          >
            <Icon name="plus" size={22} color={colors.onPrimary} />
          </Pressable>
        ) : null}
      </ScrollView>
      {many ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"All " + events.length + " events"}
          onPress={onAll}
          className="h-[46px] min-w-[60px] flex-row items-center justify-center gap-1 rounded-chip border-[1.5px] border-on-primary/30 px-2 active:bg-on-primary/15"
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={TABULAR}
            className="type-heading-group text-on-primary"
          >
            {events.length}
          </Text>
          <Icon name="down" size={16} color={colors.onPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}
