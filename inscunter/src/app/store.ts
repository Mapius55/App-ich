// Kleiner Speicher für den Zustand: lesen, abonnieren, verändern.
// Jede Änderung wird leicht verzögert auf dem Gerät gesichert.

import type { Persistence } from "./ports";
import { reviveState, type UserState } from "./state";

/** Unter diesem Schlüssel liegt der Stand eines Gastes; der eines Kontos liegt unter `stateKey(id)`. */
export const GUEST_KEY = "state";
export const stateKey = (accountId: string | null): string => (accountId ? `state:${accountId}` : GUEST_KEY);

export interface Store {
  getState(): UserState;
  subscribe(listener: () => void): () => void;
  update(change: (s: UserState) => UserState): void;
  /** Schreibt sofort, ohne auf die Verzögerung zu warten. */
  flush(): Promise<void>;
  /** Wechselt zu einem anderen Stand (anderes Konto oder Gast). Der bisherige wird vorher gesichert, ausser er soll verworfen werden. */
  use(key: string, loaded: unknown, discard?: boolean): Promise<void>;
}

export function createStore(persistence: Persistence, loaded?: unknown, saveDelayMs = 250, startKey = GUEST_KEY): Store {
  let key = startKey;
  let state = reviveState(loaded);
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const write = async () => {
    timer = undefined;
    try {
      await persistence.save(key, state);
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
    async use(nextKey, nextLoaded, discard) {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      if (!discard) await write();
      key = nextKey;
      state = reviveState(nextLoaded);
      listeners.forEach((l) => l());
    },
  };
}

export async function loadStore(persistence: Persistence, key = GUEST_KEY): Promise<Store> {
  let raw: unknown;
  try {
    raw = await persistence.load(key);
  } catch {
    raw = undefined;
  }
  return createStore(persistence, raw, 250, key);
}
