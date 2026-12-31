// Phone notifications exist only in the Android app (push.android.ts). On the web, and so on an iPhone,
// there are none.

import { NO_PUSH, type Push, type PushProblem } from "./push-state";

export const pushAvailable: boolean = false;

export const usePush = (): Push => NO_PUSH;
export const PhoneNotifications = (): null => null;
export async function turnPushOn(): Promise<PushProblem | null> {
  return null;
}
export async function turnPushOff(): Promise<PushProblem | null> {
  return null;
}
export async function openPushSettings(): Promise<void> {}
export async function leavePush(): Promise<void> {}
export function stayWithPush(_userId: string): void {}
