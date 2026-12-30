import { useEffect, useState } from "react";
import { View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock, LoadingBlock, StateBlock } from "@/components/ui/state-block";
import { feel } from "@/lib/feel";

import { EventTile, EventTiles } from "./event-tile";
import { addEvents, fetchCatalog, type CatalogEvent } from "./events-api";

type CatalogState =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; items: CatalogEvent[] };

type AddEventsSheetProps = {
  existingCodes: string[];
  onClose: () => void;
} & (
  | {
      // Writes at once: shows the events that are not there yet and adds the picked ones in one call.
      cubemeetId: string;
      onAdded: () => void;
      onPick?: undefined;
    }
  | {
      // Writes nothing: shows every event, the ones already there picked, and hands the changes back.
      onPick: (added: CatalogEvent[], removedCodes: string[]) => void;
      cubemeetId?: undefined;
      onAdded?: undefined;
    }
);

// The events to pick from, in the order of the catalog. Mount it each time it opens.
export function AddEventsSheet({
  existingCodes,
  onClose,
  cubemeetId,
  onAdded,
  onPick,
}: AddEventsSheetProps) {
  const [catalog, setCatalog] = useState<CatalogState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<string[]>(onPick ? existingCodes : []);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchCatalog().then((result) => {
      if (!active) return;
      setCatalog(result.ok ? { kind: "ready", items: result.items } : { kind: "error" });
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const items = catalog.kind === "ready" ? catalog.items : [];
  const shown = onPick ? items : items.filter((item) => !existingCodes.includes(item.code));
  const added = shown.filter(
    (item) => selected.includes(item.code) && !existingCodes.includes(item.code),
  );
  const removed = onPick ? existingCodes.filter((code) => !selected.includes(code)) : [];

  function toggle(code: string) {
    if (busy) return;
    setProblem(null);
    setSelected((old) =>
      old.includes(code) ? old.filter((item) => item !== code) : [...old, code],
    );
  }

  async function confirm() {
    if (onPick) {
      onPick(added, removed);
      onClose();
      return;
    }
    setProblem(null);
    setBusy(true);
    const result = await addEvents(
      cubemeetId,
      added.map((item) => item.code),
    );
    setBusy(false);
    if (!result.ok) {
      setProblem(result.message);
      return;
    }
    feel.done();
    onAdded();
    onClose();
  }

  return (
    <Sheet
      visible
      title="Add events"
      tall
      onClose={() => {
        if (!busy) onClose();
      }}
      save={{
        label: "Done",
        onPress: () => void confirm(),
        loading: busy,
        disabled: added.length + removed.length === 0,
      }}
    >
      {problem ? (
        <View className="pb-4">
          <Note kind="problem" text={problem} />
        </View>
      ) : null}
      {catalog.kind === "loading" ? <LoadingBlock label="Loading events" /> : null}
      {catalog.kind === "error" ? (
        <ErrorBlock
          title={"Couldn\u2019t load the events"}
          onRetry={() => {
            setCatalog({ kind: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      ) : null}
      {catalog.kind === "ready" && shown.length === 0 ? (
        <StateBlock line="Every event is already added." />
      ) : null}
      {shown.length > 0 ? (
        <Arrive>
          <EventTiles>
            {shown.map((item) => (
              <EventTile
                key={item.code}
                event={item}
                picks
                on={selected.includes(item.code)}
                onPress={() => toggle(item.code)}
              />
            ))}
          </EventTiles>
        </Arrive>
      ) : null}
    </Sheet>
  );
}
