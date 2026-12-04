// Alles, was eine Person in der App selbst anlegt oder verändert.
// Nur dieser Teil wird auf dem Gerät gespeichert; die Beispiel-Welt wird
// bei jedem Start neu aus `data/seed.ts` gebaut.

import type { Comment, Id, Media, Meetup, Page, Reel } from "../domain/types";

export const STATE_VERSION = 2;

export type SignInWay = "apple" | "google" | "email";

export interface UserState {
  version: number;
  /** null heisst Gast: schauen ja, Herz, Kommentar, Zusage und «Ich» nein. */
  account: { via: SignInWay } | null;
  me: { name: string; photo?: Media };
  liked: Id[];
  /** gemerkte Reels */
  saved: Id[];
  /** gemerkte Treffen */
  savedMeetups: Id[];
  following: Id[];
  /** Zusagen bei Treffen der Beispiel-Welt */
  joined: Id[];
  /** selbst angelegte Treffen */
  meetups: Meetup[];
  /** eigene Reels */
  reels: Reel[];
  comments: Comment[];
  /** Blätter im Notizbuch, die ich angelegt oder verändert habe */
  pages: Record<Id, Page>;
  /** «Wie war’s?» nach einem Treffen */
  answers: Record<Id, "gern" | "nichts">;
  /** Wo ich einsteige. Nur die App kennt den Ort. */
  stop: string;
}

export function initialState(): UserState {
  return {
    version: STATE_VERSION,
    account: null,
    me: { name: "" },
    liked: [],
    saved: [],
    savedMeetups: [],
    following: [],
    joined: [],
    meetups: [],
    reels: [],
    comments: [],
    pages: {},
    answers: {},
    stop: "Domat/Ems, Crusch",
  };
}

/** Macht aus gespeicherten Daten einen gültigen Zustand; fehlende Felder werden ergänzt. */
export function reviveState(raw: unknown): UserState {
  const base = initialState();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<UserState>;
  if (r.version !== STATE_VERSION) return base;
  return { ...base, ...r, me: { ...base.me, ...(r.me ?? {}) }, pages: r.pages ?? {}, answers: r.answers ?? {} };
}
