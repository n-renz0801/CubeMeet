import { Image } from "expo-image";
import { useRef, useState } from "react";
import { AccessibilityInfo, Pressable, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { goBackOr } from "@/components/ui/go-back";
import { Icon } from "@/components/ui/icon";
import { Page } from "@/components/ui/page";
import { SectionHeading } from "@/components/ui/section-heading";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import { Toolbar } from "@/components/ui/toolbar";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";
import {
  MAX_SCREENSHOTS,
  PICK_FAILED_MESSAGE,
  pickScreenshots,
  sendFeedback,
  type FeedbackCategory,
  type Screenshot,
} from "@/features/feedback/feedback-api";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { FeedbackSent } from "./feedback-sent";

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 2000;
const PICTURE = { width: 88, height: 88 };

const CATEGORIES = [
  { key: "bug", label: "Bug" },
  { key: "feature", label: "Feature" },
  { key: "improvement", label: "Improvement" },
] as const;

const back = () => goBackOr("/settings");

// How much is written, once the end comes near.
const counterOf = (text: string, most: number) =>
  text.length > most * 0.8 ? text.length + "/" + most : null;

export function FeedbackForm({ userId }: { userId: string }) {
  const [category, setCategory] = useState<FeedbackCategory>("bug");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The number of what was sent.
  const [sent, setSent] = useState<string | null>(null);
  const titleRef = useRef<TextInput>(null);
  const descriptionRef = useRef<TextInput>(null);

  const { dialog } = useDiscardGuard({
    changed:
      sent === null && (title.trim() !== "" || description.trim() !== "" || screenshots.length > 0),
    busy: sending,
    title: "Discard this feedback?",
    message: "It is not sent yet.",
  });

  async function addScreenshots() {
    if (sending) return;
    setProblem(null);
    const uris = await pickScreenshots(MAX_SCREENSHOTS - screenshots.length);
    if (uris === null) {
      setProblem(PICK_FAILED_MESSAGE);
      return;
    }
    setScreenshots((current) =>
      [...current, ...uris.map((uri) => ({ uri }))].slice(0, MAX_SCREENSHOTS),
    );
  }

  function removeScreenshot(index: number) {
    if (sending) return;
    setScreenshots((current) => current.filter((_, place) => place !== index));
  }

  async function send() {
    if (sending) return;
    setTried(true);
    setProblem(null);
    // The field that is empty comes into view.
    if (!title.trim()) return titleRef.current?.focus();
    if (!description.trim()) return descriptionRef.current?.focus();
    setSending(true);
    const result = await sendFeedback(userId, {
      category,
      title: title.trim(),
      description: description.trim(),
      screenshots,
    });
    setSending(false);
    if (result.kind === "error") {
      setProblem(result.message);
      return;
    }
    feel.done();
    setSent(result.reference);
    AccessibilityInfo.announceForAccessibility("Sent. Your number is " + result.reference + ".");
  }

  if (sent !== null) return <FeedbackSent reference={sent} onDone={back} />;

  return (
    <Page
      toolbar={<Toolbar title="Send feedback" onBack={back} />}
      footer={
        <View className="gap-3">
          {problem ? <FormError message={problem} /> : null}
          <Button label="Send" onPress={() => void send()} loading={sending} />
        </View>
      }
    >
      <View className="gap-5">
        <SegmentedControl
          options={CATEGORIES}
          value={category}
          onChange={setCategory}
          disabled={sending}
        />
        <TextField
          label="Title"
          inputRef={titleRef}
          value={title}
          onChangeText={setTitle}
          maxLength={TITLE_MAX}
          counter={counterOf(title, TITLE_MAX)}
          error={tried && !title.trim() ? "Enter a title." : null}
          returnKeyType="next"
          onSubmitEditing={() => descriptionRef.current?.focus()}
          editable={!sending}
        />
        <TextField
          label="What happened"
          inputRef={descriptionRef}
          value={description}
          onChangeText={setDescription}
          maxLength={DESCRIPTION_MAX}
          counter={counterOf(description, DESCRIPTION_MAX)}
          error={tried && !description.trim() ? "Say what happened." : null}
          editable={!sending}
          multiline
        />
        <View>
          <SectionHeading title="Screenshots" />
          <View className="flex-row gap-2.5">
            {screenshots.map((shot, index) => (
              <View key={shot.uri + index} style={PICTURE}>
                <Image
                  source={{ uri: shot.uri }}
                  contentFit="cover"
                  accessibilityLabel={"Screenshot " + (index + 1)}
                  style={{ ...PICTURE, borderRadius: 18, backgroundColor: colors.bone }}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Remove screenshot " + (index + 1)}
                  onPress={() => removeScreenshot(index)}
                  className="absolute right-0 top-0 h-11 w-11 items-end p-1.5 active:opacity-70"
                >
                  <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-card">
                    <Icon name="close" size={16} color={colors.primary} />
                  </View>
                </Pressable>
              </View>
            ))}
            {screenshots.length < MAX_SCREENSHOTS ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Add screenshots, up to " + MAX_SCREENSHOTS}
                onPress={() => void addScreenshots()}
                style={PICTURE}
                className="items-center justify-center rounded-tile bg-bone active:bg-line"
              >
                <Icon name="plus" size={24} color={colors.primary} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
      {dialog}
    </Page>
  );
}
