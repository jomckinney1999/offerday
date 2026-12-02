"use client";

import { useSyncExternalStore } from "react";

/**
 * Everything Offerday keeps lives in this browser's localStorage and nowhere
 * else: no server, no account. Each store is one key, shared by every page
 * and every component that reads it, so the tracker and the resume builder
 * always see the same data. Changes made in another tab arrive through the
 * "storage" event.
 */
export type Store<T> = {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  clear: () => void;
  subscribe: (fn: () => void) => () => void;
  serverSnapshot: () => T;
  key: string;
};

export function createStore<T>(key: string, initial: () => T, revive: (raw: unknown) => T | null = (r) => r as T): Store<T> {
  let value: T | undefined;
  const server = initial();
  const listeners = new Set<() => void>();

  const load = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const v = revive(JSON.parse(raw));
        if (v !== null) return v;
      }
    } catch { /* blocked storage or damaged JSON: start fresh */ }
    return initial();
  };

  const get = () => {
    if (typeof window === "undefined") return server;
    if (value === undefined) value = load();
    return value;
  };

  const notify = () => listeners.forEach((l) => l());

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key === key) {
        value = load();
        notify();
      }
    });
  }

  return {
    key,
    get,
    serverSnapshot: () => server,
    set(next) {
      value = typeof next === "function" ? (next as (p: T) => T)(get()) : next;
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full or blocked: keeps working for this visit */ }
      notify();
    },
    clear() {
      try { localStorage.removeItem(key); } catch { /* fine */ }
      value = initial();
      notify();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.serverSnapshot);
}

/** True once the page is running in the browser (stores show their real values from then on). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
