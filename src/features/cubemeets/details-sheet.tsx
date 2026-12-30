import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { Sheet } from "@/components/ui/sheet";

import { EventPickerSheet } from "./event-picker-sheet";
import { KINDS } from "./kind";
import type { LocationValue } from "./location-sheet";
import { RegisterAction } from "./register-action";
import type { CubemeetPage } from "./use-cubemeet-page";
import { longWhen } from "./when-text";

const COPIED_MS = 2000;

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    try {
      await Clipboard.setStringAsync(text);
    } catch {
      AccessibilityInfo.announceForAccessibility("Couldn\u2019t copy");
      return;
    }
    setCopied(true);
    AccessibilityInfo.announceForAccessibility("Copied");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <RoundButton
      icon={copied ? "check" : "copy"}
      size={44}
      label="Copy the link"
      onPress={() => void copy()}
    />
  );
}

function PlaceRow({ location, last }: { location: LocationValue; last: boolean }) {
  if (location.type === "online") {
    const link = location.link.trim();
    return (
      <ListRow
        icon="link"
        title={location.platform.trim() || "Online"}
        detail={link.replace(/^https:\/\//i, "") || undefined}
        right={link === "" ? undefined : <CopyButton text={link} />}
        last={last}
      />
    );
  }
  const lines = [location.venue, location.address, location.instructions]
    .map((line) => line.trim())
    .filter(Boolean);
  if (location.type !== "physical" || lines.length === 0) return null;
  return (
    <ListRow
      icon="pin"
      title={lines[0]}
      detail={lines.slice(1).join("\n") || undefined}
      last={last}
    />
  );
}

// Everything about a Cubemeet that is not a round: what it is, when, where, your own place in it, and who
// runs it. Behind the "i" of a live one, and behind the date and place on the stage before and after.
export function DetailsSheet({
  page,
  onClose,
  onChanged,
}: {
  page: CubemeetPage;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const { cubemeet, role, registration, events, myEventCodes } = page;
  const [picking, setPicking] = useState(false);
  const about = cubemeet.description.trim();
  const when = longWhen(cubemeet.dates, cubemeet.location);
  const { creator } = cubemeet;
  const kind = KINDS[cubemeet.kind];
  const others = (page.organizers ?? []).filter((person) => person.id !== cubemeet.creatorId);
  const live = cubemeet.status === "ongoing";
  const mine = (events ?? []).filter((event) => myEventCodes.includes(event.code));
  // Before the start this is on the page itself.
  const isIn = live && registration?.isRegistered === true && events !== null;

  function open(go: () => void) {
    onClose();
    go();
  }

  return (
    <Sheet visible title="Details" onClose={onClose}>
      <View className="pb-2">
        {about !== "" && live ? (
          <Text className="type-body-regular pb-3 text-neutral">{about}</Text>
        ) : null}
        <ListRow icon={kind.icon} title={kind.word} detail={kind.line} />
        {when ? <ListRow icon="meets" title={when.title} detail={when.detail} /> : null}
        <PlaceRow location={cubemeet.location} last={false} />
        {isIn ? (
          <ListRow
            icon="check"
            title="Your events"
            detail={mine.length === 0 ? "None" : mine.map((event) => event.name).join(", ")}
            onPress={() => setPicking(true)}
          />
        ) : null}
        <ListRow
          picture={
            <Avatar
              name={creator?.name ?? "Someone"}
              path={creator?.avatarPath ?? null}
              size={44}
            />
          }
          title={creator?.name ?? "Someone"}
          detail="Organizer"
          onPress={
            creator
              ? () =>
                  open(() => router.push({ pathname: "/users/[id]", params: { id: creator.id } }))
              : undefined
          }
          last={others.length === 0}
        />
        {others.length > 0 ? (
          <ListRow
            icon="people"
            title={others.length === 1 ? "1 more organizer" : others.length + " more organizers"}
            detail={others.map((person) => person.name).join(", ")}
            onPress={() =>
              open(() =>
                router.push({ pathname: "/cubemeet-organizers", params: { id: cubemeet.id } }),
              )
            }
            last
          />
        ) : null}
        {/* Everyone else has this button on the page. */}
        {live && role !== "visitor" ? (
          <View className="self-start pt-3">
            <RegisterAction page={page} small onChanged={onChanged} />
          </View>
        ) : null}
      </View>
      <Presence>
        {picking && registration ? (
          <EventPickerSheet
            cubemeetId={cubemeet.id}
            registration={registration}
            events={events ?? []}
            myCodes={myEventCodes}
            live={live}
            onClose={() => setPicking(false)}
            onChanged={onChanged}
          />
        ) : null}
      </Presence>
    </Sheet>
  );
}
