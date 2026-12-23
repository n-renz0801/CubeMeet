import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { EventIcon } from "./event-icon";
import { fetchEvents, type CubemeetEvent } from "./events-api";

// Plain color string (icons need it): the muted chevron gray.
const QUIET_TEXT = "#475066";

type CardState =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; items: CubemeetEvent[] };

// The "Events" section of the Cubemeet page (Phase 7 slice 7a): one card with a count line and the
// first event names. A tap opens the Events screen, where managers add and remove. It reads the
// events itself, and again whenever `refreshKey` changes (the page reloads when it regains focus,
// so a change made on the Events screen shows here). A failed read still opens the screen, which
// has its own Try again.
export function EventsCard({ cubemeetId, refreshKey }: { cubemeetId: string; refreshKey: number }) {
  const [state, setState] = useState<CardState>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    void fetchEvents(cubemeetId).then((result) => {
      if (!active) return;
      setState(result.ok ? { kind: "ready", items: result.items } : { kind: "error" });
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, refreshKey]);

  const items = state.kind === "ready" ? state.items : [];
  let main: string;
  let detail: string | null = null;
  if (state.kind === "loading") {
    main = "Loading events";
  } else if (state.kind === "error") {
    main = "Couldn\u2019t load events";
    detail = "Tap to open the list and try again.";
  } else if (state.items.length === 0) {
    main = "No events yet";
  } else {
    main = state.items.length === 1 ? "1 event" : state.items.length + " events";
    detail = state.items.map((item) => item.name).join(", ");
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Events, " + main + ". Opens the events."}
      onPress={() => router.push({ pathname: "/cubemeet-events", params: { id: cubemeetId } })}
      style={CARD_SHADOW}
      className="rounded-2xl bg-card px-4 py-3 active:opacity-80"
    >
      <View className="min-h-11 flex-row items-center gap-3">
        <View className="flex-1">
          <Text numberOfLines={1} className="font-body-medium text-base text-ink">
            {main}
          </Text>
          {detail ? (
            <Text numberOfLines={2} className="font-body text-sm text-gray-600">
              {detail}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={20} color={QUIET_TEXT} />
      </View>
      {items.length > 0 ? (
        <View className="mt-3 flex-row flex-wrap gap-2 border-t border-ink/10 pt-3">
          {items.map((item) => (
            <View
              key={item.code}
              className="h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10"
            >
              <EventIcon code={item.code} size={24} hidden />
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}
