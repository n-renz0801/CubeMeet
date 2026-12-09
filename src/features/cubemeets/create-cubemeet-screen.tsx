import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { TextField } from "@/components/ui/text-field";

import { CreateHeaderBackdrop } from "./create-header-backdrop";
import { CreateStepIndicator } from "./create-step-indicator";

// Same values as the `primary` token and the header navy (icons need plain color strings).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const GRAY = "#5B6478";

// The same barely-there shadow as the cards of the Cubemeets tab (owner asked twice for fainter).
const CARD_SHADOW = {
  shadowColor: "#0B1F66",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.035,
  shadowRadius: 24,
  elevation: 1,
} as const;

const SHEET_RADIUS = 28;

// Shell placeholders: the PRD gives no limits for the name or the text fields, so these are NOT
// confirmed (the picture shows 100 and 500). Decide them at the build.
const NAME_MAX = 100;
const TEXT_MAX = 500;

// Shell only: the screens these rows open are designed and built later.
function notBuilt(title: string) {
  Alert.alert(title, "This screen is not built yet.");
}

// A group: a small primary icon and a heading above a white card.
function Group({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <View className="mt-6">
      <View className="mb-2 flex-row items-center gap-2">
        <Ionicons name={icon as "create-outline"} size={18} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          {title}
        </Text>
      </View>
      <View style={CARD_SHADOW} className="rounded-[20px] bg-card p-4">
        {children}
      </View>
    </View>
  );
}

// A tappable row that opens a picker screen and then shows the chosen value.
function FormRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: string;
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ", " + value}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-3 active:opacity-80"
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10"
      >
        <Ionicons name={icon as "location-outline"} size={22} color={PRIMARY} />
      </View>
      <View className="flex-1">
        <Text className="font-body-medium text-base text-ink">{label}</Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {value}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={GRAY} />
    </Pressable>
  );
}

function Divider() {
  return <View className="ml-[52px] h-px bg-ink/10" />;
}

// The cover image row. Choosing a picture is slice 5, so for now it only shows the default image.
// The default image itself is still an open design question: this is a plain placeholder.
function CoverImageBlock() {
  return (
    <View
      accessible
      accessibilityLabel="Cover image, default image. Choosing your own comes later."
      className="mt-3"
    >
      <Text className="font-body-medium text-base text-ink">Cover image</Text>
      <LinearGradient
        colors={["#DCE8FF", "#9CC0FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          marginTop: 8,
          height: 96,
          borderRadius: 16,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="cube-outline" size={44} color={NAVY} />
      </LinearGradient>
      <Text className="mt-2 font-body text-sm text-gray-600">
        Default image. Choosing your own comes later.
      </Text>
    </View>
  );
}

// Screen 02 of Phase 5: Create Cubemeet, Basic Details (picture p5-02, shell with local state and
// NO database). Name is the only required field. Next works with only the name filled in.
// Location, Dates and time zone, and Community open screens that are designed later, so they show
// an alert and keep their default values. The autosave chip was removed on the owner's request
// (9 Dec 2026, session 44).
export function CreateCubemeetScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  // The header is blue behind the status bar, so its icons turn white while this screen is
  // focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function onNext() {
    if (name.trim() === "") {
      setNameError("Enter a name to continue.");
      return;
    }
    Alert.alert("Events", "This step is not built yet.");
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader
        title="Create Cubemeet"
        paleBell
        onBack={() => router.back()}
        decoration={<CreateHeaderBackdrop />}
      >
        <View className="mt-4">
          <CreateStepIndicator current={0} />
        </View>
      </GradientHeader>

      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="w-full max-w-[420px] self-center px-4 pb-2 pt-1">
          <Group icon="create-outline" title="Details">
            <View className="gap-4">
              <TextField
                label="Cubemeet name"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setNameError(null);
                }}
                maxLength={NAME_MAX}
                autoCapitalize="words"
                returnKeyType="next"
                hint="Required"
                error={nameError}
                counter={name.length + "/" + NAME_MAX}
              />
              <TextField
                label="Description (optional)"
                value={description}
                onChangeText={setDescription}
                maxLength={TEXT_MAX}
                multiline
                counter={description.length + "/" + TEXT_MAX}
              />
              <TextField
                label="Additional notes (optional)"
                value={notes}
                onChangeText={setNotes}
                maxLength={TEXT_MAX}
                multiline
                counter={notes.length + "/" + TEXT_MAX}
              />
            </View>
          </Group>

          <Group icon="location-outline" title="Where and when">
            <FormRow
              icon="location-outline"
              label="Location"
              value="Not specified"
              onPress={() => notBuilt("Location")}
            />
            <Divider />
            <FormRow
              icon="calendar-outline"
              label="Dates and time zone"
              value="Not set"
              onPress={() => notBuilt("Dates and time zone")}
            />
          </Group>

          <Group icon="sparkles-outline" title="Extras">
            <FormRow
              icon="people-outline"
              label="Community"
              value="Independent"
              onPress={() => notBuilt("Community")}
            />
            <Divider />
            <CoverImageBlock />
          </Group>
        </View>
      </ScrollView>

      <View
        className="bg-surface px-4 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}
      >
        <View className="w-full max-w-[420px] self-center">
          <Button label="Next" onPress={onNext} />
        </View>
      </View>
    </View>
  );
}
