// The Android app looks for a new version of itself (new-version.android.ts). The web is always the
// newest one, and an iPhone uses the web: there is never a new version there.

import { NOTHING, type NewVersion } from "./versions";

// The version of this app, to show in Settings. Null: it has none to show.
export const ownVersion: string | null = null;

export const useNewVersion = (): NewVersion => NOTHING;
export async function lookForNewVersion(): Promise<void> {}
export function openNewVersion(): void {}
export function closeNewVersion(): void {}
export function cancelDownload(): void {}
export async function download(): Promise<void> {}
export async function install(): Promise<void> {}
export function updatedSeen(): void {}
