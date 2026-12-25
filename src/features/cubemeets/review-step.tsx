import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Card, rowDivider } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { colors } from "@/theme/colors";

import { formatCommunity } from "./community-sheet";
import { Hairline, InfoRow, dateTileOf } from "./cubemeet-parts";
import { buildPreview, formatDatesRow } from "./dates-model";
import { EventIcon } from "./event-icon";
import { advanceText, type EventPlan } from "./events-rounds-step";
import { locationDetail } from "./location-detail";
import { formatLocation } from "./location-sheet";
import { formatName } from "./rounds-api";
import { DEFAULT_SPARES } from "./spares-api";
import type { CubemeetValues } from "./use-cubemeet-form";

// One part of the summary. A tap anywhere on it goes back to the step it comes from.
function Section({
  title,
  icon,
  spoken,
  disabled,
  onEdit,
  children,
}: {
  title: string;
  icon: "document-text" | "grid";
  spoken: string;
  disabled: boolean;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title + ". " + spoken}
      accessibilityHint="Opens this step so you can change it"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onEdit}
      className={disabled ? "opacity-60" : "active:opacity-80"}
    >
      <SectionHeading
        icon={icon}
        title={title}
        right={<Text className="font-body-medium text-base text-primary">Edit</Text>}
      />
      <Card>{children}</Card>
    </Pressable>
  );
}

// What an event looks like in one line, and a line for each round that is not the usual one.
function describeEvent(event: EventPlan): { line: string; notes: string[] } {
  const count = event.rounds.length;
  const formats = new Set(event.rounds.map((round) => formatName(round.format)));
  const mixed = formats.size > 1;
  const notes = event.rounds.flatMap((round, index) => {
    const advance = advanceText(event.rounds, index, "All advance");
    const parts = [
      mixed ? formatName(round.format) : null,
      advance.custom ? advance.text : null,
      round.spares !== DEFAULT_SPARES
        ? round.spares + (round.spares === 1 ? " spare" : " spares")
        : null,
    ].filter((part) => part !== null);
    return parts.length > 0 ? ["Round " + (index + 1) + ": " + parts.join(", ")] : [];
  });
  return {
    line:
      count +
      (count === 1 ? " round, " : " rounds, ") +
      (mixed ? "mixed formats" : [...formats][0]),
    notes,
  };
}

// The last step before a Cubemeet goes live: everything that was filled in, in two parts.
export function ReviewStep({
  values,
  disabled,
  onEditDetails,
  onEditEvents,
}: {
  values: CubemeetValues;
  // While it is being saved.
  disabled: boolean;
  onEditDetails: () => void;
  onEditEvents: () => void;
}) {
  const name = values.name.trim();
  const description = values.description.trim();
  const place = formatLocation(values.location);
  const dates = formatDatesRow(values.dates);
  const community = formatCommunity(values.community);
  const events = values.events.map((event) => ({ event, ...describeEvent(event) }));

  // How other people see the time: the phone's zone stands in for the viewer.
  const preview = buildPreview(values.dates);
  const zoneNote =
    preview.kind !== "ready"
      ? null
      : preview.original !== null
        ? "On this phone: " + preview.dateLine + ", " + preview.timeLine
        : "People in other time zones see this in their own local time.";

  const usualSpares = values.events.every((event) =>
    event.rounds.every((round) => round.spares === DEFAULT_SPARES),
  );

  return (
    <View className="gap-6">
      <Section
        title="Details"
        icon="document-text"
        spoken={[name, description, dates.title, dates.detail, place, community.value]
          .filter(Boolean)
          .join(", ")}
        disabled={disabled}
        onEdit={onEditDetails}
      >
        <View className="px-4 pb-1 pt-4">
          <Text className="font-heading-extrabold text-[22px] leading-7 text-ink">
            {name === "" ? "Untitled Cubemeet" : name}
          </Text>
          {description !== "" ? (
            <Text numberOfLines={3} className="mt-1 font-body text-base text-gray-600">
              {description}
            </Text>
          ) : null}
          <View className="mt-1">
            <InfoRow
              icon="calendar"
              tile={dateTileOf(values.dates)}
              main={dates.detail === null ? "No dates yet" : dates.title}
              detail={dates.detail}
              muted={dates.detail === null}
            />
            {zoneNote ? (
              <Text className="mb-3 font-body text-sm text-gray-600">{zoneNote}</Text>
            ) : null}
            <Hairline />
            <InfoRow
              icon={values.location.type === "online" ? "link" : "location"}
              main={values.location.type === "none" ? "No location yet" : place}
              detail={locationDetail(values.location)}
              muted={values.location.type === "none"}
            />
            <Hairline />
            <InfoRow icon="people" main={community.value} detail={community.detail} />
          </View>
        </View>
      </Section>

      <View className="gap-2">
        <Section
          title="Events and rounds"
          icon="grid"
          spoken={
            events.length === 0
              ? "None yet. You can add them later."
              : events
                  .map(({ event, line, notes }) => [event.name, line, ...notes].join(", "))
                  .join(". ")
          }
          disabled={disabled}
          onEdit={onEditEvents}
        >
          {events.length === 0 ? (
            <Text className="p-4 font-body text-base text-gray-600">
              None yet. You can add them later.
            </Text>
          ) : (
            events.map(({ event, line, notes }, index) => (
              <View
                key={event.code}
                className={"flex-row items-start gap-3 px-4 py-3" + rowDivider(index === 0)}
              >
                <View className="pt-1">
                  <EventIcon code={event.code} size={24} color={colors.primary} hidden />
                </View>
                <View className="flex-1">
                  <Text className="font-body-medium text-base text-ink">{event.name}</Text>
                  <Text className="font-body text-sm text-gray-600">{line}</Text>
                  {notes.map((note) => (
                    <Text key={note} className="font-body text-sm text-gray-600">
                      {note}
                    </Text>
                  ))}
                </View>
              </View>
            ))
          )}
        </Section>
        {events.length > 0 ? (
          <Text className="px-1 font-body text-sm text-gray-600">
            {"One scramble per solve, plus " +
              DEFAULT_SPARES +
              " spares in each round" +
              (usualSpares ? "." : " unless noted.")}
          </Text>
        ) : null}
      </View>

      <Text className="px-1 font-body text-base leading-6 text-ink">
        Your Cubemeet goes live right away as Upcoming. Everyone signed in can find it. You can
        still change it later.
      </Text>
    </View>
  );
}
