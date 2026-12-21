import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import { InfoRow, PillButton } from "./cubemeet-parts";
import { EventPickerSheet } from "./event-picker-sheet";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { fetchMyEventCodes, saveMyEvents } from "./my-events-api";

type Loaded = { events: CubemeetEvent[]; codes: string[] };

// "Your events" on the Registration card of a registered person, with "Change events" while
// changes are allowed (Phase 7 slice 7c). It shows nothing until both reads arrive, and nothing
// for a Cubemeet without events.
export function MyEvents({
  cubemeetId,
  locked,
  refreshKey,
}: {
  cubemeetId: string;
  // Closed by hand or past the deadline. A full Cubemeet is not locked.
  locked: boolean;
  refreshKey: number;
}) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);

  const read = useCallback(async () => {
    const [events, mine] = await Promise.all([
      fetchEvents(cubemeetId),
      fetchMyEventCodes(cubemeetId),
    ]);
    return events.ok && mine.ok ? { events: events.items, codes: mine.codes } : null;
  }, [cubemeetId]);

  const apply = useCallback((result: Loaded | null) => {
    if (result) setData(result);
    setFailed(result === null);
  }, []);

  useEffect(() => {
    let active = true;
    void read().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [read, apply, refreshKey]);

  if (data === null) {
    return failed ? (
      <View className="mb-3 gap-2">
        <Text className="font-body text-[15px] text-gray-600">
          {"Couldn\u2019t load your events."}
        </Text>
        <PillButton
          label="Try again"
          icon="refresh"
          variant="tonal"
          onPress={() => void read().then(apply)}
        />
      </View>
    ) : null;
  }
  if (data.events.length === 0) return null;

  const names = data.events
    .filter((event) => data.codes.includes(event.code))
    .map((event) => event.name);

  return (
    <View className="mb-3">
      <InfoRow
        icon="grid-outline"
        main="Your events"
        detail={names.length > 0 ? names.join(", ") : "No events yet"}
      />
      {locked ? (
        <Text className="font-body text-sm text-gray-600">
          Events can&apos;t be changed while registration is closed.
        </Text>
      ) : (
        <PillButton
          label="Change events"
          icon="create"
          variant="tonal"
          onPress={() => {
            setOpenCount((count) => count + 1);
            setOpen(true);
            void read().then(apply);
          }}
        />
      )}
      <EventPickerSheet
        key={openCount}
        visible={open}
        mode="change"
        events={data.events}
        initialCodes={data.codes}
        onClose={() => setOpen(false)}
        onSubmit={async (codes) => {
          const error = await saveMyEvents(cubemeetId, codes);
          if (error === null) apply(await read());
          return error;
        }}
      />
    </View>
  );
}
