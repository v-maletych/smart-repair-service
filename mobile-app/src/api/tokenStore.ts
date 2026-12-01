import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const KEY = 'srs_token';
let cached: string | null = null;

/** JWT in the OS keychain/keystore (SecureStore). Web build (dev testing only) falls back to localStorage. */
export const tokenStore = {
  async load() {
    cached = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) ?? null : await SecureStore.getItemAsync(KEY);
    return cached;
  },
  get: () => cached,
  async set(token: string) {
    cached = token;
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, token);
    else await SecureStore.setItemAsync(KEY, token);
  },
  async clear() {
    cached = null;
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(KEY);
    else await SecureStore.deleteItemAsync(KEY);
  },
};
