// Cofre do aparelho. No Android/iOS usa expo-secure-store; na web (só para
// desenvolvimento/capturas) cai para localStorage — claramente menos seguro,
// nunca usar o build web com token real. Tokens nunca são logados.

import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const isWeb = Platform.OS === 'web';

export async function vaultGet(key: string): Promise<string | null> {
  if (isWeb) {
    try { return globalThis.localStorage?.getItem(key) ?? null; } catch { return null; }
  }
  try { return await SecureStore.getItemAsync(key); } catch { return null; }
}

export async function vaultSet(key: string, value: string): Promise<void> {
  if (isWeb) {
    try { globalThis.localStorage?.setItem(key, value); } catch { /* ignore */ }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function vaultDelete(key: string): Promise<void> {
  if (isWeb) {
    try { globalThis.localStorage?.removeItem(key); } catch { /* ignore */ }
    return;
  }
  try { await SecureStore.deleteItemAsync(key); } catch { /* ignore */ }
}

export const tokenKey = (computerId: string) => `token:${computerId}`;
export const META_KEY = 'pocketcode:meta:v1';
