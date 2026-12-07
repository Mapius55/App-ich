// Alles, was eine Person in der App selbst anlegt oder verändert.
// Dieser Teil wird auf dem Gerät gespeichert, je Konto getrennt. Mit einem Server ist er für alles,
// was andere sehen, nur die Abschrift: Die Wahrheit liegt dort (siehe `sync.ts`).

import type { Altersgruppe, Comment, Id, Media, Meetup, Page, Reel, Story } from "../domain/types";

export const STATE_VERSION = 3;

export interface UserState {
  version: number;
  /** null heisst Gast: schauen ja, Herz, Kommentar, Zusage und «Ich» nein. Das Passwort steht nie hier. */
  account: { id: Id; email: string; username: string } | null;
  /** Die eigene Altersgruppe, einmal angegeben. Treffen einer anderen Gruppe zeigt die App nicht. */
  alter?: Altersgruppe;
  me: {
    name: string;
    /** Das Bild oben über der Bergkette */
    photo?: Media;
    /** Das runde Profilbild */
    avatar?: Media;
    /** Ein Satz über mich */
    about?: string;
    /** Mit Server: die Gegend aus dem Profil. Ohne Server steht Chur da. */
    region?: string;
    /** Mit Server: wie viele mir folgen */
    followers?: number;
  };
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
  /** eigene Stories; nach 24 Stunden zeigt sie niemand mehr */
  stories: Story[];
  /** Stories, die ich schon angesehen habe */
  seenStories: Id[];
  comments: Comment[];
  /** Blätter im Notizbuch, die ich angelegt oder verändert habe */
  pages: Record<Id, Page>;
  /** «Wie war’s?» nach einem Treffen */
  answers: Record<Id, "gern" | "nichts">;
  /** Wo ich einsteige. Nur die App kennt den Ort. */
  stop: string;
  /** Der Rundgang nach dem Erstellen des Kontos ist gesehen oder übersprungen. */
  tourDone: boolean;
  /** Welche Gegend die Woche zeigt (siehe domain/gegend.ts). null: noch nicht gewählt, dann alle. Auch ein Gast wählt sie. */
  gegend: string | null;
}

/** Der Einstieg, solange niemand einen eigenen genannt hat. Eine Annahme: Die App sagt das auch so. */
export const DEFAULT_STOP = "Domat/Ems, Crusch";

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
    stories: [],
    seenStories: [],
    comments: [],
    pages: {},
    answers: {},
    stop: DEFAULT_STOP,
    tourDone: false,
    gegend: null,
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
