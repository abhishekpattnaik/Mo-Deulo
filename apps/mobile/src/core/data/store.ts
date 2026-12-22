import { useSyncExternalStore } from "react";

/** A tiny observable value. Components that read it with useStore re-render when it changes. */
export interface Store<T> {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useStore = <T,>(store: Store<T>): T => useSyncExternalStore(store.subscribe, store.get, store.get);

/** Caches a value derived from a store until the store's value changes (e.g. a lookup map). */
export function derive<T, R>(store: Store<T>, compute: (value: T) => R): () => R {
  let source: T | undefined;
  let result: R;
  let ready = false;
  return () => {
    const current = store.get();
    if (!ready || current !== source) {
      source = current;
      result = compute(current);
      ready = true;
    }
    return result;
  };
}
