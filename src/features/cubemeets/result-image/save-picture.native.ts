import { File, Paths } from "expo-file-system";
import { requestPermissionsAsync, saveToLibraryAsync } from "expo-media-library/legacy";
import { shareAsync } from "expo-sharing";
import { PixelRatio, Platform } from "react-native";
import type Svg from "react-native-svg";

import type { PictureFile, SaveAnswer } from "./save-picture-types";

// Android and iOS version. Web uses save-picture.ts instead.
// "legacy" because Expo Go does not have the new part of expo-media-library (SDK 57).

// Since Android 13 an app may add its own pictures without asking.
const ASKS = Platform.OS !== "android" || Number(Platform.Version) < 33;

export const canSharePicture = () => true;

function toFile(svg: Svg, { width, height, name }: PictureFile): Promise<File> {
  // iOS counts in points, Android in pixels.
  const scale = Platform.OS === "ios" ? PixelRatio.get() : 1;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("No picture")), 15000);
    svg.toDataURL(
      (data) => {
        clearTimeout(timer);
        try {
          const file = new File(Paths.cache, name);
          file.create({ overwrite: true });
          file.write(data.replace(/\s/g, ""), { encoding: "base64" });
          resolve(file);
        } catch (error) {
          reject(error);
        }
      },
      { width: width / scale, height: height / scale },
    );
  });
}

export async function savePicture(svg: Svg, picture: PictureFile): Promise<SaveAnswer> {
  try {
    // Only to add a picture; the photos on the phone are never read.
    if (ASKS) {
      const { granted } = await requestPermissionsAsync(true, []);
      if (!granted) return "refused";
    }
    const file = await toFile(svg, picture);
    await saveToLibraryAsync(file.uri);
    return "done";
  } catch {
    return "failed";
  }
}

export async function sharePicture(svg: Svg, picture: PictureFile): Promise<SaveAnswer> {
  try {
    const file = await toFile(svg, picture);
    await shareAsync(file.uri, {
      mimeType: "image/png",
      UTI: "public.png",
      dialogTitle: "Share results",
    });
    return "done";
  } catch {
    return "failed";
  }
}
