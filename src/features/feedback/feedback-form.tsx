import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { AccessibilityInfo, Image, Pressable, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextField } from "@/components/ui/text-field";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";
import {
  MAX_SCREENSHOTS,
  PICK_FAILED_MESSAGE,
  pickScreenshots,
  sendFeedback,
  type FeedbackCategory,
  type Screenshot,
} from "@/features/feedback/feedback-api";
import { colors } from "@/theme/colors";

const TITLE = "Send feedback";
const TITLE_MAX = 100;
const DESCRIPTION_MAX = 2000;
const EXTRA_MAX = 1000;
const THUMB = { width: 80, height: 80, borderRadius: 10 };

const CATEGORIES: { value: FeedbackCategory; label: string }[] = [
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature" },
  { value: "improvement", label: "Improvement" },
];

function goBack() {
  goBackOr("/profile");
}

type Sent = { reference: string; category: string; title: string };

export function FeedbackForm({ userId }: { userId: string }) {
  const [category, setCategory] = useState<FeedbackCategory | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [extraInfo, setExtraInfo] = useState("");
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const descriptionRef = useRef<TextInput>(null);

  const { dialog } = useDiscardGuard({
    changed:
      sent === null &&
      (category !== null ||
        title.trim() !== "" ||
        description.trim() !== "" ||
        extraInfo.trim() !== "" ||
        screenshots.length > 0),
    busy: sending,
    title: "Discard this feedback?",
    message: "It is not sent yet, and what you wrote is not kept.",
    confirmLabel: "Discard feedback",
  });

  async function addScreenshots() {
    if (sending) return;
    setError(null);
    const uris = await pickScreenshots(MAX_SCREENSHOTS - screenshots.length);
    if (uris === null) {
      setError(PICK_FAILED_MESSAGE);
      return;
    }
    setScreenshots((current) =>
      [...current, ...uris.map((uri) => ({ uri }))].slice(0, MAX_SCREENSHOTS),
    );
  }

  function removeScreenshot(index: number) {
    if (sending) return;
    setScreenshots((current) => current.filter((_, i) => i !== index));
  }

  async function send() {
    if (sending) return;
    setTried(true);
    setError(null);
    if (!category || !title.trim() || !description.trim()) return;
    setSending(true);
    const result = await sendFeedback(userId, {
      category,
      title: title.trim(),
      description: description.trim(),
      extraInfo: extraInfo.trim(),
      screenshots,
    });
    setSending(false);
    if (result.kind === "error") {
      setError(result.message);
      return;
    }
    const label = CATEGORIES.find((item) => item.value === category)?.label ?? category;
    setSent({ reference: result.reference, category: label, title: title.trim() });
    AccessibilityInfo.announceForAccessibility(`Feedback sent. Reference ${result.reference}.`);
  }

  if (sent) return <Confirmation sent={sent} />;

  // The empty field may be out of view above the button.
  const incomplete = tried && (!category || !title.trim() || !description.trim());

  return (
    <Screen
      title={TITLE}
      onBack={goBack}
      footer={
        <View className="gap-2">
          {incomplete || error ? (
            <FormError message={error ?? "Some parts are still empty."} />
          ) : null}
          <Button label="Send feedback" large onPress={send} loading={sending} />
        </View>
      }
    >
      <View className="gap-8">
        <View>
          <SectionHeading icon="pricetag" title="Category" />
          <Card>
            <View accessibilityRole="radiogroup">
              {CATEGORIES.map((item, index) => {
                const selected = item.value === category;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected, disabled: sending }}
                    onPress={() => {
                      if (!sending) setCategory(item.value);
                    }}
                    className={`min-h-[48px] flex-row items-center justify-between px-4 active:bg-ink/5 ${
                      index > 0 ? "border-t border-line" : ""
                    }`}
                  >
                    <Text
                      className={`text-base ${
                        selected ? "font-body-semibold text-primary" : "font-body text-ink"
                      }`}
                    >
                      {item.label}
                    </Text>
                    {selected ? (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </Card>
          {tried && !category ? (
            <View className="mt-3">
              <FormError message="Choose a category." />
            </View>
          ) : null}
        </View>

        <View>
          <SectionHeading icon="create" title="Details" />
          <Card>
            <View className="gap-4 p-4">
              <TextField
                label="Title"
                value={title}
                onChangeText={setTitle}
                maxLength={TITLE_MAX}
                counter={`${title.length}/${TITLE_MAX}`}
                error={tried && !title.trim() ? "Enter a title." : null}
                returnKeyType="next"
                onSubmitEditing={() => descriptionRef.current?.focus()}
                editable={!sending}
              />
              <TextField
                label="Description"
                inputRef={descriptionRef}
                value={description}
                onChangeText={setDescription}
                maxLength={DESCRIPTION_MAX}
                counter={`${description.length}/${DESCRIPTION_MAX}`}
                error={tried && !description.trim() ? "Enter a description." : null}
                editable={!sending}
                multiline
              />
              <TextField
                label="More details (optional)"
                value={extraInfo}
                onChangeText={setExtraInfo}
                maxLength={EXTRA_MAX}
                counter={`${extraInfo.length}/${EXTRA_MAX}`}
                editable={!sending}
                multiline
              />
            </View>
          </Card>
        </View>

        <View>
          <SectionHeading icon="images" title="Screenshots" />
          <Card>
            <View className="p-4">
              <View className="flex-row flex-wrap gap-2">
                {screenshots.map((shot, index) => (
                  <View key={`${shot.uri}-${index}`} style={THUMB}>
                    <Image
                      source={{ uri: shot.uri }}
                      style={THUMB}
                      accessibilityLabel={`Screenshot ${index + 1}`}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove screenshot ${index + 1}`}
                      onPress={() => removeScreenshot(index)}
                      className="absolute right-0 top-0 h-[44px] w-[44px] items-end p-1 active:opacity-70"
                    >
                      <View className="rounded-full bg-card">
                        <Ionicons name="close-circle" size={24} color={colors.ink} />
                      </View>
                    </Pressable>
                  </View>
                ))}
                {screenshots.length < MAX_SCREENSHOTS ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add screenshot"
                    onPress={addScreenshots}
                    style={THUMB}
                    className="items-center justify-center bg-primary/10 active:bg-primary/20"
                  >
                    <Ionicons name="add" size={24} color={colors.primary} />
                    <Text className="font-body-medium text-sm text-primary">Add</Text>
                  </Pressable>
                ) : null}
              </View>
              <Text className="mt-3 font-body text-sm text-muted">
                Optional, up to {MAX_SCREENSHOTS}.
              </Text>
            </View>
          </Card>
        </View>
      </View>
      {dialog}
    </Screen>
  );
}

function Confirmation({ sent }: { sent: Sent }) {
  const rows = [
    ["Reference number", sent.reference],
    ["Category", sent.category],
    ["Title", sent.title],
  ];

  return (
    <Screen title={TITLE} onBack={goBack} footer={<Button label="Done" large onPress={goBack} />}>
      <View className="gap-6">
        <View className="items-center gap-3 pt-4">
          <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-success/10">
            <Ionicons name="checkmark-circle" size={44} color={colors.success} />
          </View>
          <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
            Feedback sent
          </Text>
        </View>
        <Card>
          {rows.map(([label, value], index) => (
            <View key={label} className={`px-4 py-3 ${index > 0 ? "border-t border-line" : ""}`}>
              <Text className="font-body text-sm text-muted">{label}</Text>
              <Text selectable className="font-body-medium text-base text-ink">
                {value}
              </Text>
            </View>
          ))}
        </Card>
      </View>
    </Screen>
  );
}
