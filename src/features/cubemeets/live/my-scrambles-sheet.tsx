import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { StateBlock } from "@/components/ui/state-block";

import { fetchEntryScrambles } from "../scrambles-api";

// For people who solve: the scrambles of the solves they did, and the next one.
export function MyScramblesSheet({
  roundId,
  profileId,
  done,
  finished,
  onClose,
}: {
  roundId: string;
  profileId: string;
  // The solves this person has.
  done: Set<number>;
  // The round is over: no next scramble will come.
  finished: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState<[number, string][] | null>(null);

  useEffect(() => {
    let active = true;
    void fetchEntryScrambles(roundId, profileId, false).then(({ byAttempt }) => {
      if (active) setItems([...byAttempt].sort(([one], [other]) => one - other));
    });
    return () => {
      active = false;
    };
  }, [roundId, profileId]);

  // A finished round shows them all, also those of a latecomer who still solves.
  const next = items?.find(([attempt]) => !done.has(attempt))?.[0];

  return (
    <Sheet visible title="Scrambles" onClose={onClose}>
      {items === null ? (
        <LoadingRows label="Loading your scrambles" rows={3} />
      ) : items.length === 0 ? (
        <StateBlock
          title="No scrambles"
          line={finished ? undefined : "Your next one shows up here."}
        />
      ) : (
        <Arrive>
          <View className="pb-2">
            {items.map(([attempt, body], index) => (
              <View
                key={attempt}
                className={"py-3.5" + (index === 0 ? "" : " border-t border-bone")}
              >
                <Text className="type-label-control pb-1 text-muted">
                  {"Attempt " + attempt + (attempt === next ? ", next" : "")}
                </Text>
                <Text selectable className="type-scramble-short text-ink">
                  {body}
                </Text>
              </View>
            ))}
          </View>
        </Arrive>
      )}
    </Sheet>
  );
}
