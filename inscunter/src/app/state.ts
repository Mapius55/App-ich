// Alles, was eine Person in der App selbst anlegt oder verändert.
// Nur dieser Teil wird auf dem Gerät gespeichert; die Beispiel-Welt wird
// bei jedem Start neu aus `data/seed.ts` gebaut.

import type { Group, Id, Meetup, Message, Notice, Reel, Settings, User } from "../domain/types";
import { ME } from "../domain/types";

export const STATE_VERSION = 1;

export interface Attendance {
  attendeeIds: Id[];
  waitlistIds: Id[];
}

export interface UserState {
  version: number;
  onboarded: boolean;
  me: User;
  settings: Settings;
  /** eigene Reels */
  reels: Reel[];
  /** selbst angelegte Treffen */
  meetups: Meetup[];
  /** selbst gegründete Gruppen */
  groups: Group[];
  /** Zusagen und Wartelisten bei Beispiel-Treffen */
  attendance: Record<Id, Attendance>;
  /** Mitglieder von Beispiel-Gruppen, sobald ich bei- oder ausgetreten bin */
  memberships: Record<Id, Id[]>;
  liked: Id[];
  following: Id[];
  /** Menschen, die ich getroffen habe (Check-in vor Ort) */
  met: Id[];
  blocked: Id[];
  /** Kontaktanfragen über eine gemeinsame Gruppe */
  requested: Id[];
  /** Reels, bei denen ich «Ich komm mit» gesagt habe, ohne dass ein Treffen dranhing */
  comeWith: Id[];
  checkedIn: Id[];
  /** Die eine Einladung des Tages; bleibt gleich, bis der Tag um ist */
  invitation: { day: string; meetupId: Id | null };
  /** Einladungen, die ich heute auf später verschoben habe */
  postponed: { day: string; meetupIds: Id[] };
  messages: Message[];
  /** Chat -> Zeitpunkt, bis zu dem ich gelesen habe */
  readAt: Record<Id, string>;
  notices: Notice[];
  /** Zeit in der App, pro Tag */
  screen: { day: string; seconds: number };
}

export const DEFAULT_SETTINGS: Settings = {
  dailyGoalMin: 20,
  quietHours: true,
  outsideMode: false,
  photoAfterMeet: false,
  readReceipts: false,
  emergencyContact: "",
  palette: "bergweg",
  layout: "treffen",
};

export function emptyProfile(): User {
  return {
    id: ME,
    name: "",
    handle: "",
    bio: "",
    region: "Chur",
    ageGroup: "18-30",
    interests: [],
    levels: {},
    freeDays: [5, 6],
    hue: 12,
    followers: 0,
    following: 0,
    met: 0,
  };
}

export function initialState(): UserState {
  return {
    version: STATE_VERSION,
    onboarded: false,
    me: emptyProfile(),
    settings: { ...DEFAULT_SETTINGS },
    reels: [],
    meetups: [],
    groups: [],
    attendance: {},
    memberships: {},
    liked: [],
    following: [],
    met: [],
    blocked: [],
    requested: [],
    comeWith: [],
    checkedIn: [],
    invitation: { day: "", meetupId: null },
    postponed: { day: "", meetupIds: [] },
    messages: [],
    readAt: {},
    notices: [],
    screen: { day: "", seconds: 0 },
  };
}

/** Macht aus gespeicherten Daten einen gültigen Zustand; fehlende Felder werden ergänzt. */
export function reviveState(raw: unknown): UserState {
  const base = initialState();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<UserState>;
  if (r.version !== STATE_VERSION) return base;
  return {
    ...base,
    ...r,
    me: { ...base.me, ...(r.me ?? {}), id: ME },
    settings: { ...base.settings, ...(r.settings ?? {}) },
    invitation: r.invitation ?? base.invitation,
    postponed: r.postponed ?? base.postponed,
    screen: r.screen ?? base.screen,
  };
}
