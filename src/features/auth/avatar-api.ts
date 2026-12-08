import { randomUUID } from "expo-crypto";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { launchImageLibraryAsync } from "expo-image-picker";

import { readBytes } from "@/lib/read-bytes";
import { supabase } from "@/lib/supabase";

const BUCKET = "avatars";
// The saved picture is a square of this many pixels.
const AVATAR_SIZE = 512;
const JPEG_QUALITY = 0.8;
// Seconds a picture may be cached. Short, so a removed picture stops loading soon.
const CACHE_SECONDS = "60";

export const AVATAR_PICK_FAILED_MESSAGE = "We couldn't open that photo. Try another one.";
export const AVATAR_SAVE_FAILED_MESSAGE =
  "We couldn't save your photo. Check your connection and try again.";
export const AVATAR_REMOVE_FAILED_MESSAGE =
  "We couldn't remove your photo. Check your connection and try again.";

export type PickResult = { kind: "picked"; uri: string } | { kind: "canceled" } | { kind: "error" };

// The address the picture loads from. The bucket is public, so no signed link is needed.
export function avatarUrl(path: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

// Opens the photo library. Android and iOS show a crop screen; web has none. Call this straight
// from a press: a browser only opens the file dialog in response to one.
export async function pickPhoto(): Promise<PickResult> {
  try {
    const result = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (result.canceled) return { kind: "canceled" };
    return { kind: "picked", uri: result.assets[0].uri };
  } catch {
    return { kind: "error" };
  }
}

// Crops the centre to a square, resizes it and saves it as a JPEG. This also covers web and any
// phone whose crop screen did not return an exact square. Returns the address of the new file.
async function toSquareJpeg(uri: string): Promise<string> {
  // Rendering first gives the real width and height of the picture.
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const side = Math.min(original.width, original.height);
  const square = await ImageManipulator.manipulate(original)
    .crop({
      originX: Math.floor((original.width - side) / 2),
      originY: Math.floor((original.height - side) / 2),
      width: side,
      height: side,
    })
    .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE })
    .renderAsync();
  const saved = await square.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}

// Best effort: a file that stays behind has a random name and nothing points to it.
async function deleteFile(path: string): Promise<void> {
  try {
    await supabase.storage.from(BUCKET).remove([path]);
  } catch {
    // Nothing to tell the person: their profile is already correct.
  }
}

// A blocked update matches zero rows without an error, so the result must contain one row.
async function setAvatarPath(userId: string, path: string | null): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .update({ avatar_path: path })
      .eq("id", userId)
      .select("id");
    return !error && data !== null && data.length === 1;
  } catch {
    return false;
  }
}

// Order: upload the new file, point the profile at it, then delete the old file. Returns the new
// path, or null when nothing changed.
export async function saveAvatar(
  userId: string,
  localUri: string,
  oldPath: string | null,
): Promise<string | null> {
  // Lower case is required by the database rule, and iOS makes upper-case ids.
  const path = `${userId}/${randomUUID().toLowerCase()}.jpg`;
  try {
    const bytes = await readBytes(await toSquareJpeg(localUri));
    const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
      contentType: "image/jpeg",
      cacheControl: CACHE_SECONDS,
      upsert: false,
    });
    if (error) return null;
  } catch {
    return null;
  }

  if (!(await setAvatarPath(userId, path))) {
    await deleteFile(path);
    return null;
  }
  if (oldPath) await deleteFile(oldPath);
  return path;
}

export async function removeAvatar(userId: string, oldPath: string): Promise<boolean> {
  if (!(await setAvatarPath(userId, null))) return false;
  await deleteFile(oldPath);
  return true;
}
