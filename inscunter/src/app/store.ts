// Kleiner Speicher für den Zustand: lesen, abonnieren, verändern.
// Jede Änderung wird leicht verzögert auf dem Gerät gesichert.

import type { Persistence } from "./ports";
import { initialState, reviveState, type UserState } from "./state";

const KEY = "state";

export interface Store {
  getState(): UserState;
  subscribe(listener: () => void): () => void;
  update(change: (s: UserState) => UserState): void;
  /** Schreibt sofort, ohne auf die Verzögerung zu warten. */
  flush(): Promise<void>;
  reset(): Promise<void>;
}

export function createStore(persistence: Persistence, loaded?: unknown, saveDelayMs = 250): Store {
  let state = reviveState(loaded);
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const write = async () => {
    timer = undefined;
    try {
      await persistence.save(KEY, state);
    } catch {
      // Speicher voll oder gesperrt: Die App läuft mit dem Stand im Arbeitsspeicher weiter.
    }
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update(change) {
      const next = change(state);
      if (next === state) return;
      state = next;
      listeners.forEach((l) => l());
      if (timer === undefined) timer = setTimeout(write, saveDelayMs);
    },
    async flush() {
      if (timer !== undefined) clearTimeout(timer);
      await write();
    },
    async reset() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      try {
        await persistence.clear();
      } catch {
        // siehe oben
      }
      state = initialState();
      listeners.forEach((l) => l());
    },
  };
}

export async function loadStore(persistence: Persistence): Promise<Store> {
  let raw: unknown;
  try {
    raw = await persistence.load(KEY);
  } catch {
    raw = undefined;
  }
  return createStore(persistence, raw);
}
