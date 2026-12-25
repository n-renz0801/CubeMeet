import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { SectionHeading } from "@/components/ui/section-heading";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { colors } from "@/theme/colors";

import type { ResultRow } from "./round-results-api";
import { ScrambleGenerator } from "./scramble-generator";
import { ScramblePreview } from "./scramble-preview";
import { padKeys, ScramblePad } from "./scramble-pad";
import { addScrambles, replaceScramble, type ScrambleData } from "./scrambles-api";
import { DEFAULT_SPARES, fetchRoundSpares } from "./spares-api";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <SectionHeading title={title} />
      <Card>{children}</Card>
    </View>
  );
}

function rowClass(index: number) {
  return "px-4 py-3" + (index === 0 ? "" : " border-t border-line");
}

// Organizers prepare the scrambles of one round and look them over once it has started. Before that
// only their number shows.
export function ScramblesSheet({
  roundId,
  eventCode,
  attempts,
  hidden,
  data,
  people,
  onClose,
  onChanged,
}: {
  roundId: string;
  eventCode: string;
  attempts: number;
  // The round has not started: the scrambles stay secret.
  hidden: boolean;
  data: ScrambleData;
  people: ResultRow[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const [text, setText] = useState("");
  const [moves, setMoves] = useState<string[]>([]);
  const keys = padKeys(eventCode);
  const [mode, setMode] = useState<"tap" | "paste">("tap");
  const tapping = keys !== null && mode === "tap";
  // Adding by hand is the rare case, so its fields open on request.
  const [byHand, setByHand] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");

  const spares = data.items.filter((item) => item.attempt === null);
  const redos = data.items.filter((item) => item.attempt !== null && item.profileId !== null);
  const slots = Array.from({ length: attempts }, (_, index) => index + 1);
  const [planned, setPlanned] = useState(DEFAULT_SPARES);
  useEffect(() => {
    let active = true;
    void fetchRoundSpares(roundId).then((count) => {
      if (active) setPlanned(count);
    });
    return () => {
      active = false;
    };
  }, [roundId]);
  const filled = slots.filter((n) =>
    data.items.some((s) => s.attempt === n && s.profileId === null),
  ).length;
  // Empty attempts plus the planned spares; once all are there, one more spare.
  const missing = slots.filter(
    (n) => !data.timed.has(n) && !data.items.some((s) => s.attempt === n && s.profileId === null),
  ).length;
  const short = missing + Math.max(0, planned - spares.length);
  const wanted = short > 0 ? short : 1;
  const [generating, setGenerating] = useState(0);

  function saveGenerated(list: string[]) {
    void addScrambles(roundId, list.join("\n")).then((result) => {
      setGenerating(0);
      if (!result.ok) setMessage(result.message);
      if (result.ok || result.stale) onChanged();
    });
  }

  function add() {
    setWorking(true);
    setMessage("");
    void addScrambles(roundId, tapping ? moves.join(" ") : text).then((result) => {
      setWorking(false);
      if (result.ok) {
        if (tapping) setMoves([]);
        else setText("");
        onChanged();
        return;
      }
      // The pad sends one scramble, so a line number would mean nothing.
      setMessage(
        tapping
          ? result.message.replace(/^Line 1\b/, "This scramble").replace(" Nothing was added.", "")
          : result.message,
      );
      if (result.stale) onChanged();
    });
  }

  const replace = useConfirmAction<number>((attempt) =>
    replaceScramble(roundId, attempt).then((result) => {
      if (result.ok || result.stale) onChanged();
      return result;
    }),
  );

  return (
    <Sheet
      visible
      title="Scrambles"
      onClose={onClose}
      footer={
        <View className="gap-2">
          {message !== "" ? <FormError message={message} /> : null}
          <Button
            label={"Generate " + (wanted === 1 ? "1 scramble" : wanted + " scrambles")}
            variant={short > 0 ? "primary" : "tonal"}
            large
            loading={generating > 0}
            disabled={generating === 0 && working}
            onPress={() => {
              setMessage("");
              setGenerating(wanted);
            }}
          />
          {generating > 0 ? (
            <ScrambleGenerator
              eventCode={eventCode}
              count={generating}
              onDone={saveGenerated}
              onError={(reason) => {
                setGenerating(0);
                setMessage("Couldn\u2019t generate: " + reason);
              }}
            />
          ) : null}
        </View>
      }
    >
      <View className="gap-5">
        <Text className="px-1 font-body-medium text-base text-ink">
          {filled +
            " of " +
            attempts +
            " scrambles \u00b7 " +
            spares.length +
            " of " +
            planned +
            " spares"}
        </Text>
        {hidden ? (
          <Card>
            <View className="flex-row items-center gap-3 px-4 py-3">
              <Ionicons name="lock-closed" size={22} color={colors.neutral} />
              <Text className="flex-1 font-body text-base text-ink">
                Hidden until the round starts. Nobody can see them before, organizers included.
              </Text>
            </View>
          </Card>
        ) : (
          <>
            <Group title="Attempts">
              {slots.map((attempt, index) => {
                const item = data.items.find((s) => s.attempt === attempt && s.profileId === null);
                const canReplace =
                  item !== undefined && spares.length > 0 && !data.timed.has(attempt);
                return (
                  <View key={attempt} className={rowClass(index)}>
                    <Text className="font-body text-sm text-muted">{"Attempt " + attempt}</Text>
                    <Text selectable className="font-body-medium text-base text-ink">
                      {item?.body ?? "Not added"}
                    </Text>
                    <ScramblePreview event={eventCode} scramble={item?.body ?? undefined} />
                    {canReplace ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={"Replace the scramble of attempt " + attempt}
                        disabled={working}
                        onPress={() => replace.ask(attempt)}
                        className="min-h-[44px] justify-center self-start active:opacity-70"
                      >
                        <Text className="font-body-medium text-base text-primary">Replace</Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </Group>
            <Group title="Spares">
              {spares.length === 0 ? (
                <Text className="px-4 py-3 font-body text-base text-muted">No spares left</Text>
              ) : (
                spares.map((item, index) => (
                  <View key={item.id} className={rowClass(index)}>
                    <Text selectable className="font-body-medium text-base text-ink">
                      {item.body}
                    </Text>
                    <ScramblePreview event={eventCode} scramble={item.body ?? undefined} />
                  </View>
                ))
              )}
            </Group>
            {redos.length > 0 ? (
              <Group title="Redos">
                {redos.map((item, index) => (
                  <View key={item.id} className={rowClass(index)}>
                    <Text className="font-body text-sm text-muted">
                      {(people.find((p) => p.profileId === item.profileId)?.name ?? "Someone") +
                        " \u00b7 attempt " +
                        item.attempt}
                    </Text>
                    <Text selectable className="font-body-medium text-base text-ink">
                      {item.body}
                    </Text>
                    <ScramblePreview event={eventCode} scramble={item.body ?? undefined} />
                  </View>
                ))}
              </Group>
            ) : null}
          </>
        )}
        {byHand ? (
          <View className="gap-3">
            <SectionHeading title="Add by hand" />
            {keys !== null ? (
              <SegmentedControl
                options={[
                  { key: "tap", label: "Tap" },
                  { key: "paste", label: "Paste" },
                ]}
                value={mode}
                onChange={(next) => {
                  setMode(next);
                  setMessage("");
                }}
              />
            ) : null}
            {tapping ? (
              <ScramblePad keys={keys} moves={moves} disabled={working} onChange={setMoves} />
            ) : (
              <TextField
                label="New scrambles"
                hint="One scramble per line"
                multiline
                numberOfLines={4}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!working}
                value={text}
                onChangeText={setText}
              />
            )}
            <Button
              label={tapping ? "Add scramble" : "Add scrambles"}
              variant="tonal"
              large
              loading={working}
              disabled={working || (tapping ? moves.length === 0 : text.trim() === "")}
              onPress={add}
            />
          </View>
        ) : (
          <Button
            label="Add by hand"
            variant="tonal"
            large
            onPress={() => {
              setByHand(true);
              setMessage("");
            }}
          />
        )}
      </View>
      <ConfirmDialog
        {...replace.dialog}
        title={"Replace the scramble of attempt " + (replace.target ?? "") + "?"}
        message={"The next spare takes its place. This scramble can\u2019t be used again."}
        confirmLabel="Replace"
      />
    </Sheet>
  );
}
