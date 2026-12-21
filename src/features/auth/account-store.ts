import type { Session } from "@supabase/supabase-js";

import { authStorage } from "@/lib/auth-storage";

// The accounts saved on this device (Android and iOS). Everything goes through the encrypted
// session storage: one list of accounts, plus one token slot per account. Passwords are never
// stored. On web authStorage is undefined, so every function here does nothing.

export type SavedAccount = {
  userId: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
  avatarPath: string | null;
  // True when the saved session stopped working and the password is needed again.
  needsLogin: boolean;
  lastUsedAt: number;
};

export type SavedTokens = { access_token: string; refresh_token: string };

export type AccountProfile = Pick<SavedAccount, "username" | "displayName" | "avatarPath">;

export const accountSwitchingAvailable = authStorage !== undefined;

// SecureStore keys allow only letters, numbers, ".", "-" and "_".
const LIST_KEY = "cubemeet.accounts";
const slotKey = (userId: string) => `cubemeet.account.${userId}`;

// Reads and writes run one at a time, so two updates can never overwrite each other.
let queue: Promise<unknown> = Promise.resolve();

function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

async function readList(): Promise<SavedAccount[]> {
  const text = await authStorage?.getItem(LIST_KEY);
  if (!text) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed) ? (parsed as SavedAccount[]) : [];
  } catch {
    return [];
  }
}

async function writeList(accounts: SavedAccount[]): Promise<void> {
  await authStorage?.setItem(LIST_KEY, JSON.stringify(accounts));
}

async function changeAccount(userId: string, change: Partial<SavedAccount>): Promise<void> {
  const accounts = await readList();
  if (!accounts.some((account) => account.userId === userId)) return;
  await writeList(
    accounts.map((account) => (account.userId === userId ? { ...account, ...change } : account)),
  );
}

// Most recently used first.
export function listAccounts(): Promise<SavedAccount[]> {
  return inOrder(async () => (await readList()).sort((a, b) => b.lastUsedAt - a.lastUsedAt));
}

// Adds the account or updates its tokens. Called for every session the app receives, because a
// refresh token works once and the saved copy must stay current.
export function rememberSession(session: Session): Promise<void> {
  return inOrder(async () => {
    if (!authStorage) return;
    const userId = session.user.id;
    const tokens: SavedTokens = {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    };
    await authStorage.setItem(slotKey(userId), JSON.stringify(tokens));

    const accounts = await readList();
    const known = accounts.find((account) => account.userId === userId);
    const entry: SavedAccount = {
      userId,
      username: known?.username ?? null,
      displayName: known?.displayName ?? null,
      avatarPath: known?.avatarPath ?? null,
      email: session.user.email ?? known?.email ?? null,
      needsLogin: false,
      lastUsedAt: Date.now(),
    };
    await writeList([...accounts.filter((account) => account.userId !== userId), entry]);
  });
}

export function readTokens(userId: string): Promise<SavedTokens | null> {
  return inOrder(async () => {
    const text = await authStorage?.getItem(slotKey(userId));
    if (!text) return null;
    try {
      return JSON.parse(text) as SavedTokens;
    } catch {
      return null;
    }
  });
}

export function updateAccountProfile(userId: string, profile: AccountProfile): Promise<void> {
  return inOrder(() => changeAccount(userId, profile));
}

export function markNeedsLogin(userId: string): Promise<void> {
  return inOrder(async () => {
    await authStorage?.removeItem(slotKey(userId));
    await changeAccount(userId, { needsLogin: true });
  });
}

export function forgetAccount(userId: string): Promise<void> {
  return inOrder(async () => {
    await authStorage?.removeItem(slotKey(userId));
    const accounts = await readList();
    await writeList(accounts.filter((account) => account.userId !== userId));
  });
}
