import { Ionicons } from "@expo/vector-icons";
import { useRef, useState, type ComponentProps } from "react";
import { Pressable, TextInput, View } from "react-native";

import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/theme/colors";

import { CommunitySheet, formatCommunity } from "./community-sheet";
import { dateTileOf, Hairline, InfoRow } from "./cubemeet-parts";
import { formatDatesRow } from "./dates-model";
import { DatesSheet } from "./dates-sheet";
import { locationDetail } from "./location-detail";
import { formatLocation, LocationSheet } from "./location-sheet";
import { useOwnedCommunities, type CubemeetForm } from "./use-cubemeet-form";

export const NAME_MAX = 100;
export const TEXT_MAX = 500;

// A row that opens a sheet and then shows the chosen value.
function PickRow({
  label,
  onPress,
  disabled = false,
  ...row
}: ComponentProps<typeof InfoRow> & {
  label: string;
  onPress: () => void;
  // The person may see the value but not change it (a lock instead of the pencil).
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[...new Set([label, row.main, row.detail].filter(Boolean))].join(", ")}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="flex-row items-center gap-2 active:opacity-80"
    >
      <View className="flex-1">
        <InfoRow {...row} />
      </View>
      <Ionicons
        name={disabled ? "lock-closed" : "pencil"}
        size={20}
        color={disabled ? colors.muted : colors.primary}
      />
    </Pressable>
  );
}

// The details of a Cubemeet: name, description, place, dates and community. The first step of
// creating one, and the whole of editing one.
export function DetailsStep({
  form,
  canChangeCommunity = true,
}: {
  form: CubemeetForm;
  // Only the creator can move a live Cubemeet to another community.
  canChangeCommunity?: boolean;
}) {
  const { values, set } = form;
  const [open, setOpen] = useState<"location" | "dates" | "community" | null>(null);
  const descriptionRef = useRef<TextInput>(null);
  const owned = useOwnedCommunities();
  const place = formatLocation(values.location);
  const dates = formatDatesRow(values.dates);
  const community = formatCommunity(values.community);
  const close = () => setOpen(null);

  return (
    <View className="gap-6">
      <Card padded>
        <View className="gap-4">
          <TextField
            label="Cubemeet name"
            value={values.name}
            onChangeText={(name) => set({ name })}
            maxLength={NAME_MAX}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => descriptionRef.current?.focus()}
            error={form.nameError}
            counter={values.name.length + "/" + NAME_MAX}
          />
          <TextField
            label="Description (optional)"
            inputRef={descriptionRef}
            value={values.description}
            onChangeText={(description) => set({ description })}
            maxLength={TEXT_MAX}
            multiline
            counter={values.description.length + "/" + TEXT_MAX}
          />
        </View>
      </Card>

      <View>
        <SectionHeading icon="options" title="Optional details" />
        <Card>
          <View className="px-4 py-1">
            <PickRow
              label="Dates and time zone"
              icon="calendar"
              tile={dateTileOf(values.dates)}
              main={dates.detail === null ? "Dates and time zone" : dates.title}
              detail={dates.detail ?? "Not set"}
              onPress={() => setOpen("dates")}
            />
            <Hairline />
            <PickRow
              label="Location"
              icon="location"
              main={values.location.type === "none" ? "Location" : place}
              detail={values.location.type === "none" ? place : locationDetail(values.location)}
              onPress={() => setOpen("location")}
            />
            <Hairline />
            <PickRow
              label="Community"
              icon="people"
              main={community.value}
              detail={canChangeCommunity ? community.detail : "Only the creator can change this"}
              disabled={!canChangeCommunity}
              onPress={() => setOpen("community")}
            />
          </View>
        </Card>
      </View>

      <LocationSheet
        visible={open === "location"}
        initial={values.location}
        onClose={close}
        onConfirm={(location) => {
          set({ location });
          close();
        }}
      />
      <DatesSheet
        visible={open === "dates"}
        initial={values.dates}
        onClose={close}
        onConfirm={(value) => {
          set({ dates: value });
          close();
        }}
      />
      <CommunitySheet
        visible={open === "community"}
        initial={values.community}
        communities={owned.items}
        state={owned.state}
        onRetry={owned.retry}
        onClose={close}
        onConfirm={(choice) => {
          set({ community: choice });
          close();
        }}
      />
    </View>
  );
}
