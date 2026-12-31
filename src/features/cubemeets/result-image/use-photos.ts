import { useEffect, useState } from "react";

import { avatarUrl } from "@/features/auth/avatar-api";

// A photo that takes longer than this is left out: initials take its place.
const PATIENCE = 6000;

async function read(path: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(avatarUrl(path), { signal });
  if (!response.ok) throw new Error("No photo");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No photo"));
    reader.readAsDataURL(blob);
  });
}

// The photos of these people, read whole: a picture can only be saved with what is inside it. Null
// until all are in.
export function usePhotos(paths: string[]): Map<string, string> | null {
  const [photos, setPhotos] = useState<Map<string, string> | null>(null);
  // Read once, when the sheet opens.
  const [wanted] = useState(paths);
  useEffect(() => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), PATIENCE);
    let gone = false;
    void Promise.allSettled(wanted.map((path) => read(path, stop.signal))).then((all) => {
      clearTimeout(timer);
      if (gone) return;
      const found = new Map<string, string>();
      all.forEach((one, index) => {
        if (one.status === "fulfilled") found.set(wanted[index], one.value);
      });
      setPhotos(found);
    });
    return () => {
      gone = true;
      clearTimeout(timer);
      stop.abort();
    };
  }, [wanted]);
  return photos;
}
