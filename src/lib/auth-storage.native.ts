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

class LargeSecureStore implements SupportedStorage {
  async getItem(key: string): Promise<string | null> {
    const encryptedHex = await AsyncStorage.getItem(key);
    if (!encryptedHex) {
      return null;
    }

    let keyHex: string | null;
    try {
      keyHex = await SecureStore.getItemAsync(key, SECURE_OPTIONS);
    } catch {
      // The key cannot be read right now. Keep the stored data and act signed out for now.
      return null;
    }

    if (!keyHex) {
      // The data exists but its key is gone (for example after a restore). It can never be read.
      await this.removeItem(key);
      return null;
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
      return text.slice(MARKER.length);
    } catch {
      await this.removeItem(key);
      return null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    const keyBytes = randomKey();
    const cipher = new aesjs.ModeOfOperation.ctr(keyBytes, new aesjs.Counter(1));
    const encryptedBytes = cipher.encrypt(aesjs.utils.utf8.toBytes(MARKER + value));

    await SecureStore.setItemAsync(key, aesjs.utils.hex.fromBytes(keyBytes), SECURE_OPTIONS);
    await AsyncStorage.setItem(key, aesjs.utils.hex.fromBytes(encryptedBytes));
  }

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(key, SECURE_OPTIONS);
  }
}

export const authStorage: SupportedStorage | undefined = new LargeSecureStore();
