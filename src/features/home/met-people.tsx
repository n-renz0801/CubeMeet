import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { initials } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { avatarUrl } from "@/features/auth/avatar-api";
import { runFriendAction } from "@/features/friends/people-api";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { PERSON } from "./cube-shapes";
import type { MetPerson, Tie } from "./home-api";

const SIZE = 76;

const SAID: Record<Exclude<Tie, "none" | "asks">, string> = {
  asked: "You asked to be friends",
  friend: "Friends",
};

// Someone who was in the Cubemeet that just ended, as a circle. The circle opens their page, the plus
// asks to be friends, or says yes when they asked first.
function Met({
  person,
  index,
  tie,
  busy,
  onAdd,
}: {
  person: MetPerson;
  index: number;
  tie: Tie;
  busy: boolean;
  onAdd: () => void;
}) {
  const tone = PERSON.front[index % PERSON.front.length];
  const done = tie === "asked" || tie === "friend";
  const first = person.name.trim().split(/\s+/)[0];
  const badge = (
    <View
      className={
        "h-[30px] w-[30px] items-center justify-center rounded-full border-[3px] border-card " +
        (done ? "bg-line" : "bg-primary")
      }
    >
      {busy ? (
        <Spinner size={14} color={colors.onPrimary} />
      ) : (
        <Icon
          name={done ? "check" : "plus"}
          size={16}
          color={done ? colors.primary : colors.onPrimary}
        />
      )}
    </View>
  );
  return (
    <View style={{ width: SIZE }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={person.name}
        accessibilityHint="Opens the profile"
        onPress={() => router.push({ pathname: "/users/[id]", params: { id: person.id } })}
        className="active:opacity-80"
      >
        <LinearGradient
          colors={tone.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            allowFontScaling={false}
            className="type-time-mine px-0.5"
            style={{ color: tone.text }}
          >
            {initials(person.name)}
          </Text>
          {person.path ? (
            <Image
              source={avatarUrl(person.path)}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          ) : null}
        </LinearGradient>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          className="type-label-caption px-0.5 pt-[9px] text-center text-neutral"
        >
          {first}
        </Text>
      </Pressable>
      {done ? (
        <View
          accessible
          accessibilityLabel={SAID[tie] + ", " + person.name}
          className="absolute"
          style={{ left: 52, top: 52 }}
        >
          {badge}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            tie === "asks" ? "Say yes to " + person.name + " as a friend" : "Add " + person.name
          }
          accessibilityState={{ busy, disabled: busy }}
          disabled={busy}
          onPress={onAdd}
          // 44 to touch, around a circle of 30.
          className="absolute h-11 w-11 items-center justify-center active:opacity-70"
          style={{ left: 45, top: 45 }}
        >
          {badge}
        </Pressable>
      )}
    </View>
  );
}

export function MetPeople({ people }: { people: MetPerson[] }) {
  // What changed since the page was read.
  const [ties, setTies] = useState<Record<string, Tie>>({});
  const [busy, setBusy] = useState<string[]>([]);
  const [failed, setFailed] = useState<{ person: MetPerson; reason: string } | null>(null);

  const tieOf = (person: MetPerson) => ties[person.id] ?? person.tie;

  async function add(person: MetPerson) {
    const asks = tieOf(person) === "asks";
    setBusy((old) => [...old, person.id]);
    const result = await runFriendAction(asks ? "accept" : "send", person.id);
    setBusy((old) => old.filter((id) => id !== person.id));
    if (result.ok) {
      feel.done();
      setTies((old) => ({ ...old, [person.id]: asks ? "friend" : "asked" }));
      AccessibilityInfo.announceForAccessibility(asks ? "You\u2019re friends now" : "Asked");
    } else setFailed({ person, reason: result.message });
  }

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-mx-5 mt-1.5"
        contentContainerStyle={{ gap: 14, paddingLeft: 20, paddingRight: 32 }}
      >
        {people.map((person, index) => (
          <Met
            key={person.id}
            person={person}
            index={index}
            tie={tieOf(person)}
            busy={busy.includes(person.id)}
            onAdd={() => void add(person)}
          />
        ))}
      </ScrollView>
      <ConfirmDialog
        visible={failed !== null}
        tone="primary"
        title={"Couldn\u2019t add " + (failed?.person.name ?? "")}
        message={failed?.reason}
        confirmLabel="Try again"
        cancelLabel="Close"
        onCancel={() => setFailed(null)}
        onConfirm={() => {
          if (failed) void add(failed.person);
          setFailed(null);
        }}
      />
    </>
  );
}
