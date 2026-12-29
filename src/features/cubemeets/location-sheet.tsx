import { useRef, useState } from "react";
import { Text, type TextInput, View } from "react-native";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";

const VENUE_MAX = 100;
const ADDRESS_MAX = 200;
const INSTRUCTIONS_MAX = 500;
const PLATFORM_MAX = 50;
const LINK_MAX = 300;

export type LocationType = "physical" | "online" | "none";

export type LocationValue = {
  type: LocationType;
  venue: string;
  address: string;
  instructions: string;
  platform: string;
  link: string;
};

export const DEFAULT_LOCATION: LocationValue = {
  type: "none",
  venue: "",
  address: "",
  instructions: "",
  platform: "",
  link: "",
};

// The place in one line, for the Place row and the stage.
export function formatLocation(value: LocationValue): string {
  if (value.type === "physical") {
    const venue = value.venue.trim();
    const address = value.address.trim();
    return venue !== "" ? venue : address !== "" ? address : "In person";
  }
  if (value.type === "online") {
    const platform = value.platform.trim();
    return platform !== "" ? "Online, " + platform : "Online";
  }
  return "Not specified";
}

// An empty link is fine (every field is optional). A typed link must start with https://.
function isValidLink(link: string): boolean {
  const trimmed = link.trim();
  if (trimmed === "") return true;
  return /^https:\/\/[^\s/]+\.[^\s/]+\S*$/i.test(trimmed);
}

const TYPES = [
  { key: "physical", label: "In person" },
  { key: "online", label: "Online" },
  { key: "none", label: "Not yet" },
] as const;

// Where a Cubemeet happens: a place, online, or not known yet. Every field is optional. The sheet keeps
// what was typed when it is closed; only the check hands the value back.
export function LocationSheet({
  visible,
  initial,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  initial: LocationValue;
  onClose: () => void;
  onConfirm: (value: LocationValue) => void;
}) {
  // Someone who opens this without a place wants to add one.
  const [value, setValue] = useState<LocationValue>(() =>
    initial.type === "none" ? { ...initial, type: "physical" } : initial,
  );
  const [linkTouched, setLinkTouched] = useState(false);
  const addressRef = useRef<TextInput>(null);
  const findRef = useRef<TextInput>(null);
  const linkRef = useRef<TextInput>(null);

  function set(patch: Partial<LocationValue>) {
    setValue((previous) => ({ ...previous, ...patch }));
  }

  const linkError =
    value.type === "online" && linkTouched && !isValidLink(value.link)
      ? "Enter a valid link starting with https://"
      : null;

  function confirm() {
    if (value.type === "online" && !isValidLink(value.link)) {
      setLinkTouched(true);
      return;
    }
    onConfirm(value);
  }

  return (
    <Sheet
      visible={visible}
      title="Place"
      onClose={onClose}
      save={{ label: "Done", onPress: confirm }}
      header={
        <SegmentedControl options={TYPES} value={value.type} onChange={(type) => set({ type })} />
      }
    >
      <View className="gap-[18px]">
        {value.type === "physical" ? (
          <>
            <TextField
              label="Venue"
              value={value.venue}
              onChangeText={(venue) => set({ venue })}
              maxLength={VENUE_MAX}
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => addressRef.current?.focus()}
            />
            <TextField
              label="Address"
              inputRef={addressRef}
              value={value.address}
              onChangeText={(address) => set({ address })}
              maxLength={ADDRESS_MAX}
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => findRef.current?.focus()}
            />
            <TextField
              label="How to find it"
              inputRef={findRef}
              value={value.instructions}
              onChangeText={(instructions) => set({ instructions })}
              maxLength={INSTRUCTIONS_MAX}
            />
          </>
        ) : null}
        {value.type === "online" ? (
          <>
            <TextField
              label="Platform"
              value={value.platform}
              onChangeText={(platform) => set({ platform })}
              maxLength={PLATFORM_MAX}
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => linkRef.current?.focus()}
            />
            <TextField
              label="Meeting link"
              inputRef={linkRef}
              value={value.link}
              onChangeText={(link) => {
                set({ link });
                setLinkTouched(false);
              }}
              onBlur={() => setLinkTouched(true)}
              maxLength={LINK_MAX}
              placeholder="https://"
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              error={linkError}
            />
          </>
        ) : null}
        {value.type === "none" ? (
          <Text className="type-body-regular text-muted">You can add it later.</Text>
        ) : null}
      </View>
    </Sheet>
  );
}
