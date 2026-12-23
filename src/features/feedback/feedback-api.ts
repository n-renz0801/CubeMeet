import { randomUUID } from "expo-crypto";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { launchImageLibraryAsync } from "expo-image-picker";

import { readBytes } from "@/lib/read-bytes";
import { supabase } from "@/lib/supabase";

const BUCKET = "feedback";
// The longest side of a saved screenshot. Keeps text readable and the file under 2 MB.
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.7;

export const MAX_SCREENSHOTS = 3;

export type FeedbackCategory = "bug" | "feature" | "improvement";

// `path` is set once the file is uploaded, so a retry does not upload it again.
export type Screenshot = { uri: string; path?: string };

export type FeedbackInput = {
  category: FeedbackCategory;
  title: string;
  description: string;
  extraInfo: string;
  screenshots: Screenshot[];
};

export type SendResult = { kind: "sent"; reference: string } | { kind: "error"; message: string };

export const PICK_FAILED_MESSAGE = "We couldn't open your photos. Try again.";
const UPLOAD_FAILED_MESSAGE =
  "We couldn't upload a screenshot. Check your connection and try again.";
const SEND_FAILED_MESSAGE = "We couldn't send your feedback. Check your connection and try again.";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_category: "Choose a category.",
  invalid_title: "Enter a title of up to 100 characters.",
  invalid_description: "Enter a description of up to 2000 characters.",
  invalid_extra_info: "Keep more details to 1000 characters or fewer.",
  invalid_screenshots: "A screenshot couldn't be attached. Tap Send to try again.",
  rate_limited: "You've sent 10 reports in the last 24 hours. Try again later.",
  not_signed_in: "Your session ended. Log in again to send feedback.",
};

// Returns the chosen pictures, an empty list when canceled, or null when the library failed.
export async function pickScreenshots(limit: number): Promise<string[] | null> {
  try {
    const result = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: limit,
      quality: 1,
    });
    if (result.canceled) return [];
    // Web ignores the limit.
    return result.assets.slice(0, limit).map((asset) => asset.uri);
  } catch {
    return null;
  }
}

async function toSmallJpeg(uri: string): Promise<string> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  let image = original;
  if (Math.max(original.width, original.height) > MAX_SIDE) {
    const size = original.width >= original.height ? { width: MAX_SIDE } : { height: MAX_SIDE };
    image = await ImageManipulator.manipulate(original).resize(size).renderAsync();
  }
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}

// The app can only upload to this bucket. It cannot read or delete the files.
async function upload(userId: string, uri: string): Promise<string | null> {
  const path = `${userId}/${randomUUID().toLowerCase()}.jpg`;
  try {
    const bytes = await readBytes(await toSmallJpeg(uri));
    const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
      contentType: "image/jpeg",
      upsert: false,
    });
    return error ? null : path;
  } catch {
    return null;
  }
}

// Uploads what is not uploaded yet (writing each path into its item), then submits.
export async function sendFeedback(userId: string, input: FeedbackInput): Promise<SendResult> {
  const paths: string[] = [];
  for (const shot of input.screenshots) {
    shot.path ??= (await upload(userId, shot.uri)) ?? undefined;
    if (!shot.path) return { kind: "error", message: UPLOAD_FAILED_MESSAGE };
    paths.push(shot.path);
  }

  try {
    const { data, error } = await supabase.rpc("submit_feedback", {
      p_category: input.category,
      p_title: input.title,
      p_description: input.description,
      p_extra_info: input.extraInfo,
      p_screenshot_paths: paths,
    });
    if (!error && data) return { kind: "sent", reference: data };
    const code = error?.message ?? "";
    // The stored files were not accepted: upload them again next time.
    if (code === "invalid_screenshots") {
      for (const shot of input.screenshots) shot.path = undefined;
    }
    return { kind: "error", message: ERROR_MESSAGES[code] ?? SEND_FAILED_MESSAGE };
  } catch {
    return { kind: "error", message: SEND_FAILED_MESSAGE };
  }
}
