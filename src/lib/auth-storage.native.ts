import "react-native-get-random-values";

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SupportedStorage } from "@supabase/supabase-js";
import * as aesjs from "aes-js";
import * as SecureStore from "expo-secure-store";

// Native (Android and iOS) session storage.
// Expo SecureStore cannot hold values over about 2048 bytes and a session is larger, so a random
// AES-256 key lives in SecureStore (Keychain or Keystore) and the encrypted session lives in
// AsyncStorage. Pattern from the Supabase React Native authentication guide.

const MARKER = "cmss1:";

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

type RandomSource = { getRandomValues: (array: Uint8Array) => Uint8Array };

function randomKey(): Uint8Array {
  const source = (globalThis as unknown as { crypto?: RandomSource }).crypto;
  if (!source) {
    throw new Error("No secure random source is available.");
  }
  return source.getRandomValues(new Uint8Array(256 / 8));
}

// What is stored, unlocked once. Supabase asks for the session with every request, and unlocking it takes a
// moment on a phone. It is only in memory, and goes with the app.
const known = new Map<string, string | null>();
// The reads that are going on, so several at once share one.
const reading = new Map<string, Promise<string | null>>();

class LargeSecureStore implements SupportedStorage {
  getItem(key: string): Promise<string | null> {
    const value = known.get(key);
    if (value !== undefined) return Promise.resolve(value);
    const going = reading.get(key);
    if (going) return going;
    const read: Promise<string | null> = this.unlock(key).then((result) => {
      // Written or removed meanwhile: that is the newer one.
      const newer = known.get(key);
      if (newer !== undefined) return newer;
      if (result.kept) known.set(key, result.value);
      return result.value;
    });
    const done = () => {
      if (reading.get(key) === read) reading.delete(key);
    };
    reading.set(key, read);
    read.then(done, done);
    return read;
  }

  // `kept` off: it could not be read right now, so the next one tries again.
  private async unlock(key: string): Promise<{ value: string | null; kept: boolean }> {
    const nothing = { value: null, kept: true };
    const encryptedHex = await AsyncStorage.getItem(key);
    if (!encryptedHex) {
      return nothing;
    }

    let keyHex: string | null;
    try {
      keyHex = await SecureStore.getItemAsync(key, SECURE_OPTIONS);
    } catch {
      // The key cannot be read right now. Keep the stored data and act signed out for now.
      return { value: null, kept: false };
    }

    if (!keyHex) {
      // The data exists but its key is gone (for example after a restore). It can never be read.
      await this.forget(key);
      return nothing;
    }

    try {
      const cipher = new aesjs.ModeOfOperation.ctr(
        aesjs.utils.hex.toBytes(keyHex),
        new aesjs.Counter(1),
      );
      const text = aesjs.utils.utf8.fromBytes(
        cipher.decrypt(aesjs.utils.hex.toBytes(encryptedHex)),
      );
      if (!text.startsWith(MARKER)) {
        throw new Error("Stored session failed the marker check.");
      }
      return { value: text.slice(MARKER.length), kept: true };
    } catch {
      await this.forget(key);
      return nothing;
    }
  }

  // Not when something was written while it was read: that one is good.
  private async forget(key: string): Promise<void> {
    if (!known.has(key)) await this.removeItem(key);
  }

  async setItem(key: string, value: string): Promise<void> {
    known.set(key, value);
    const keyBytes = randomKey();
    const cipher = new aesjs.ModeOfOperation.ctr(keyBytes, new aesjs.Counter(1));
    const encryptedBytes = cipher.encrypt(aesjs.utils.utf8.toBytes(MARKER + value));

    await SecureStore.setItemAsync(key, aesjs.utils.hex.fromBytes(keyBytes), SECURE_OPTIONS);
    await AsyncStorage.setItem(key, aesjs.utils.hex.fromBytes(encryptedBytes));
  }

  async removeItem(key: string): Promise<void> {
    known.set(key, null);
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(key, SECURE_OPTIONS);
  }
}

export const authStorage: SupportedStorage | undefined = new LargeSecureStore();
