/**
 * Keeps the last JavaScript error so it can be shown (and sent to us) after a crash.
 * A fatal JS error in a release build closes the app; the message is saved first and shown in Settings.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const KEY = 'pathfinder.lastError.v1';

export interface SavedError {
  message: string;
  stack: string;
  when: string;
  fatal: boolean;
  version: string;
}

type Handler = (error: unknown, isFatal?: boolean) => void;
interface ErrorUtilsShape { getGlobalHandler: () => Handler; setGlobalHandler: (h: Handler) => void }

export function saveError(error: unknown, fatal: boolean): Promise<void> {
  const e = error instanceof Error ? error : new Error(String(error));
  const entry: SavedError = {
    message: e.message,
    stack: (e.stack ?? '').split('\n').slice(0, 12).join('\n'),
    when: new Date().toISOString(),
    fatal,
    version: `${Constants.expoConfig?.version ?? '?'} (${Platform.OS} ${String(Platform.Version)})`,
  };
  return AsyncStorage.setItem(KEY, JSON.stringify(entry)).catch(() => {});
}

let installed = false;
export function installCrashLog(): void {
  if (installed) return;
  installed = true;
  const eu = (globalThis as unknown as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
  if (!eu) return;
  const prev = eu.getGlobalHandler();
  eu.setGlobalHandler((error, isFatal) => {
    saveError(error, !!isFatal);
    prev(error, isFatal);
  });
}

export async function readLastError(): Promise<SavedError | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedError) : null;
  } catch {
    return null;
  }
}

export function clearLastError(): Promise<void> {
  return AsyncStorage.removeItem(KEY).catch(() => {});
}
