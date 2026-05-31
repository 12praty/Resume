"use client";

import { useSyncExternalStore } from "react";

/** Returns true after the component has mounted on the client. SSR-safe. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

const localStorageListeners = new Set<() => void>();
function notifyLocalStorage() {
  for (const cb of localStorageListeners) cb();
}

/**
 * Read a localStorage value reactively. SSR-safe (returns null on server).
 * Re-renders subscribers when `setLocalStorage` (below) writes to the same key
 * or when another tab updates it.
 */
export function useLocalStorage(key: string): string | null {
  return useSyncExternalStore(
    (cb) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) cb();
      };
      window.addEventListener("storage", onStorage);
      localStorageListeners.add(cb);
      return () => {
        window.removeEventListener("storage", onStorage);
        localStorageListeners.delete(cb);
      };
    },
    () => globalThis.localStorage?.getItem(key) ?? null,
    () => null
  );
}

export function setLocalStorage(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  if (value === null) window.localStorage.removeItem(key);
  else window.localStorage.setItem(key, value);
  notifyLocalStorage();
}
