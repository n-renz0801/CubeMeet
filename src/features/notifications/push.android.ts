import AsyncStorage from "@react-native-async-storage/async-storage";
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import { ActivityAction, startActivityAsync } from "expo-intent-launcher";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";
import { AppState, Linking, Platform } from "react-native";

import { useSession } from "@/features/auth/auth-provider";
import { useComing, useOpened } from "@/features/home/coming-up";
import { supabase } from "@/lib/supabase";

import { markNotificationRead } from "./notifications-api";
import { NO_PUSH, type Push, type PushProblem } from "./push-state";

// Notifications on the phone, also when the app is closed. The switch in Settings belongs to the phone:
// it stays as it is when someone switches account or logs out and in again. The database keeps the
// address of the phone (its token) with the account in use, and none while nobody is logged in.

const KEY = "cubemeet.push";
// Logging out never waits longer than this for the database.
const PATIENCE = 4000;
// Expo may give a phone another token, so now and then it is asked again.
const FRESH = 6 * 60 * 60_000;

// Expo Go cannot get them.
export const pushAvailable: boolean = !isRunningInExpoGo();

// What this phone remembers.
type Saved = {
  // The person wants them.
  on: boolean;
  // The token that may stand in the database.
  token: string | null;
};
let saved: Saved | null = null;

let user: string | null = null;
// The database has this phone with this account.
let done: { user: string; at: number } | null = null;
let state: Push = NO_PUSH;
const listeners = new Set<() => void>();
function change(next: Push) {
  if (next.on === state.on && next.blocked === state.blocked) return;
  state = next;
  listeners.forEach((listener) => listener());
}
function listen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function usePush(): Push {
  return useSyncExternalStore(
    listen,
    () => state,
    () => state,
  );
}

async function read(): Promise<Saved> {
  if (saved) return saved;
  let found: Partial<Saved> = {};
  try {
    found = JSON.parse((await AsyncStorage.getItem(KEY)) ?? "{}") as Partial<Saved>;
  } catch {
    // Unreadable: as if it was never turned on.
  }
  saved = { on: found.on === true, token: found.token ?? null };
  return saved;
}
async function write(next: Partial<Saved>) {
  saved = { ...(await read()), ...next };
  await AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
}

// One thing at a time, so that a late answer never undoes what came after it.
let last: Promise<unknown> = Promise.resolve();
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const next = last.then(work, work);
  last = next.catch(() => {});
  return next;
}

// The two kinds a person can turn off one by one in Android's settings. The Edge Function `push` names
// them; Android shows nothing for a channel that does not exist.
async function makeChannels() {
  await Notifications.setNotificationChannelAsync("your-cubemeets", {
    name: "Your Cubemeets",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  await Notifications.setNotificationChannelAsync("new-cubemeets", {
    name: "New Cubemeets",
    importance: Notifications.AndroidImportance.LOW,
  });
}

async function look(): Promise<{ allowed: boolean }> {
  const { on } = await read();
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  change({ on: on && granted, blocked: !granted && (on || !canAskAgain) });
  return { allowed: granted };
}

async function remove(token: string): Promise<boolean> {
  const { error } = await supabase.rpc("remove_push_device", { p_token: token });
  return !error;
}

// Brings the database in line: this phone with the account in use, or not at all. False: no connection.
async function settle(): Promise<boolean> {
  const { allowed } = await look();
  const { on, token } = await read();
  const me = user;
  if (me === null || !on) {
    done = null;
    if (token === null) return true;
    if (!(await remove(token))) return false;
    await write({ token: null });
    return true;
  }
  if (!allowed || (done?.user === me && Date.now() - done.at < FRESH)) return true;
  try {
    await makeChannels();
    const { data } = await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    });
    // Remembered before it is saved: if the answer gets lost, it can still be removed.
    await write({ token: data });
    const { error } = await supabase.rpc("save_push_device", { p_token: data });
    if (error) return false;
    done = { user: me, at: Date.now() };
    if (token !== null && token !== data) await remove(token);
    return true;
  } catch {
    return false;
  }
}

// Brings up Android's own question when it was not answered yet.
export function turnPushOn(): Promise<PushProblem | null> {
  return inTurn(async () => {
    const before = await Notifications.getPermissionsAsync();
    if (!before.granted) {
      // Android 13 asks only for an app that has a channel.
      await makeChannels();
      const { granted } = await Notifications.requestPermissionsAsync();
      if (!granted) {
        // Older versions never ask: there it can only be changed in the settings.
        if (Number(Platform.Version) < 33) await write({ on: true });
        await look();
        return null;
      }
    }
    await write({ on: true });
    if (await settle()) return null;
    await write({ on: false });
    await look();
    return "failed" as const;
  }).catch(() => "failed" as const);
}

export function turnPushOff(): Promise<PushProblem | null> {
  return inTurn(async () => {
    await write({ on: false });
    if (await settle()) return null;
    await write({ on: true });
    await look();
    return "failed" as const;
  }).catch(() => "failed" as const);
}

// Whoever goes there wants them: when Android allows them on the way back, they are on.
export async function openPushSettings(): Promise<void> {
  await inTurn(() => write({ on: true }));
  try {
    await startActivityAsync(ActivityAction.APP_NOTIFICATION_SETTINGS, {
      extra: { "android.provider.extra.APP_PACKAGE": Constants.expoConfig?.android?.package },
    });
  } catch {
    await Linking.openSettings().catch(() => {});
  }
}

// Before logging out. Without a connection the phone does it at its next start.
export async function leavePush(): Promise<void> {
  if (!pushAvailable) return;
  user = null;
  await Promise.race([
    inTurn(settle).catch(() => false),
    new Promise((resolve) => setTimeout(resolve, PATIENCE)),
  ]);
}
// Logging out did not work.
export function stayWithPush(userId: string): void {
  if (!pushAvailable) return;
  user = userId;
  void inTurn(settle).catch(() => {});
}

if (pushAvailable) {
  // While the app is open the bell tells it.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function useAccount() {
  const { session, isLoading } = useSession();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (isLoading) return;
    user = userId;
    void inTurn(settle).catch(() => {});
    // Also when someone comes back from Android's settings, or has a connection again.
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void inTurn(settle).catch(() => {});
    });
    return () => subscription.remove();
  }, [userId, isLoading]);
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

// A tap opens the Cubemeet, or the rankings of the event that ended, once the app has come up.
function useTaps() {
  const { isLoading } = useSession();
  const opened = useOpened();
  const coming = useComing();
  const ready = !isLoading && opened && coming === null;
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!ready || !response) return;
    const { cubemeetId, eventCode, notificationId } =
      response.notification.request.content.data ?? {};
    Notifications.clearLastNotificationResponse();
    const id = text(cubemeetId);
    if (id === null) return;
    const event = text(eventCode);
    router.navigate({ pathname: "/cubemeet", params: event ? { id, event } : { id } });
    const read = text(notificationId);
    if (read !== null) void markNotificationRead(read);
  }, [ready, response]);
}

// Once, in the root layout, and only where `pushAvailable`.
export function PhoneNotifications(): null {
  useAccount();
  useTaps();
  return null;
}
