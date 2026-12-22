import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import { confirmAdvancement, type AdvancementRow } from "./advancement-api";
import type { ResultRow } from "./round-results-api";
import { BottomSheet } from "./rounds-parts";

// Same values as the `primary` and `gray-600` tokens (icons need plain color strings).
const PRIMARY = "#2457F5";
const GRAY = "#4B5563";

// Organizers review who advances from a Completed round (Phase 9 slice 9c). The suggestions come
// preselected. Only the organizer's own taps are kept here, so a live update still applies.
export function AdvancementSheet({
  roundId,
  nextNumber,
  people,
  rows,
  onClose,
  onChanged,
}: {
  roundId: string;
  nextNumber: number;
  people: ResultRow[];
  rows: AdvancementRow[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const [picks, setPicks] = useState(new Map<string, boolean>());
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");

  const byId = new Map(rows.map((row) => [row.profileId, row]));
  const isPicked = (id: string) => picks.get(id) ?? byId.get(id)?.suggested ?? false;
  const picked = people.filter((person) => isPicked(person.profileId));
  const losing = rows.filter((row) => row.inNext && row.nextSolves > 0 && !isPicked(row.profileId));
  const lostSolves = losing.reduce((sum, row) => sum + row.nextSolves, 0);

  function toggle(id: string) {
    setPicks(new Map(picks).set(id, !isPicked(id)));
  }

  function confirm() {
    setWorking(true);
    setMessage("");
    void confirmAdvancement(
      roundId,
      picked.map((person) => person.profileId),
    ).then((result) => {
      setWorking(false);
      if (result.ok) {
        onChanged();
        onClose();
        return;
      }
      setMessage(result.message);
      if (result.stale) onChanged();
    });
  }

  return (
    <BottomSheet
      visible
      title="Review advancement"
      closeLabel="Close review advancement"
      onClose={onClose}
      footer={
        <View className="gap-2">
          {losing.length > 0 ? (
            <Text accessibilityLiveRegion="polite" className="font-body text-sm text-error">
              {"Confirming removes " +
                (losing.length === 1 ? "1 person" : losing.length + " people") +
                " from round " +
                nextNumber +
                " and deletes " +
                (lostSolves === 1 ? "1 solve" : lostSolves + " solves") +
                " for good."}
            </Text>
          ) : null}
          {message !== "" ? (
            <Text accessibilityLiveRegion="polite" className="font-body text-sm text-error">
              {message}
            </Text>
          ) : null}
          <Button
            label={"Confirm " + picked.length + " for round " + nextNumber}
            loading={working}
            disabled={working}
            onPress={confirm}
          />
        </View>
      }
    >
      <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
        {people.map((person, index) => {
          const checked = isPicked(person.profileId);
          const manual = checked !== (byId.get(person.profileId)?.qualifies ?? false);
          const note = manual ? (checked ? "Added manually" : "Left out manually") : "";
          const rank = person.rank === null ? "Not ranked" : "Rank " + person.rank;
          return (
            <Pressable
              key={person.profileId}
              accessibilityRole="checkbox"
              accessibilityState={{ checked, disabled: working }}
              accessibilityLabel={[person.name, rank, note].filter(Boolean).join(", ")}
              disabled={working}
              onPress={() => toggle(person.profileId)}
              className={
                "min-h-[68px] flex-row items-center gap-3 px-4 py-3" +
                (index === 0 ? "" : " border-t border-ink/[0.08]")
              }
            >
              <Ionicons
                name={checked ? "checkbox" : "square-outline"}
                size={24}
                color={checked ? PRIMARY : GRAY}
              />
              <Avatar name={person.name} path={person.avatarPath} size={40} />
              <View className="flex-1">
                <Text numberOfLines={1} className="font-body-medium text-base text-ink">
                  {person.name}
                </Text>
                <Text className="font-body text-sm text-gray-600">
                  {note === "" ? rank : rank + " \u00b7 " + note}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}
