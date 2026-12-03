// Fachmodell von inscunter. Keine Abhängigkeit zu React, Browser oder Speicher.

export type Id = string;

export type InterestId =
  | "berg"
  | "schnee"
  | "wasser"
  | "velo"
  | "klettern"
  | "laufen"
  | "ball"
  | "motor"
  | "musik"
  | "kochen"
  | "spiele"
  | "foto"
  | "werken"
  | "garten"
  | "tanz"
  | "tiere";

/** 1 = zum ersten Mal dabei, 2 = mache ich regelmässig, 3 = kann ich anderen zeigen */
export type Level = 1 | 2 | 3;

export type AgeGroup = "15-17" | "18-30" | "30+";

/** Ein Bild oder Video. `url` für mitgelieferte Dateien, `blob` für selbst Hochgeladenes. */
export interface Media {
  kind: "photo" | "video";
  url?: string;
  blob?: string;
  poster?: string;
  posterBlob?: string;
  /** Länge in Sekunden, nur bei Videos */
  duration?: number;
  /** Quellen-Schlüssel für die Bildnachweise */
  credit?: string;
}

export interface User {
  id: Id;
  name: string;
  handle: string;
  bio: string;
  region: string;
  ageGroup: AgeGroup;
  interests: InterestId[];
  levels: Partial<Record<InterestId, Level>>;
  /** 0 = Montag … 6 = Sonntag */
  freeDays: number[];
  avatar?: Media;
  /** Farbton für die Initialen, 0–359 */
  hue: number;
  /** Leitung mit geprüftem Ausweis */
  verifiedHost?: boolean;
  followers: number;
  following: number;
  met: number;
}

export interface Place {
  id: Id;
  name: string;
  region: string;
  about: string;
  lat: number;
  lon: number;
  cover?: Media;
}

export interface Group {
  id: Id;
  name: string;
  interest: InterestId;
  region: string;
  /** crew = feste Gruppe mit Aufnahme, offen = jede:r kann dazu */
  kind: "crew" | "offen";
  about: string;
  memberIds: Id[];
  cover?: Media;
  createdBy?: Id;
}

export interface Meetup {
  id: Id;
  title: string;
  interest: InterestId;
  hostId: Id;
  groupId?: Id;
  /** ISO-Zeit */
  start: string;
  durationMin: number;
  placeId?: Id;
  placeName: string;
  meetPoint: string;
  lat: number;
  lon: number;
  level: Level;
  material: string[];
  capacity: number;
  attendeeIds: Id[];
  waitlistIds: Id[];
  /** Anreise: ÖV oder Fahrgemeinschaft */
  travel?: string;
  note?: string;
  weather?: string;
  cover?: Media;
}

export interface Reel {
  id: Id;
  authorId: Id;
  slides: Media[];
  caption: string;
  interest: InterestId;
  placeId?: Id;
  placeName: string;
  /** Aufnahmezeit, ISO */
  takenAt: string;
  meetupId?: Id;
  groupId?: Id;
  likes: number;
}

export interface Story {
  id: Id;
  authorId: Id;
  media: Media;
  text?: string;
  placeName: string;
  at: string;
  meetupId?: Id;
}

export interface Chat {
  id: Id;
  kind: "dm" | "group" | "meetup";
  /** userId, groupId oder meetupId */
  refId: Id;
}

export interface Message {
  id: Id;
  chatId: Id;
  fromId: Id;
  text: string;
  at: string;
}

export interface Notice {
  id: Id;
  text: string;
  at: string;
  meetupId?: Id;
}

export interface Settings {
  /** Tagesziel für die Zeit in der App, Minuten */
  dailyGoalMin: number;
  /** Ruhe von 22 bis 7 Uhr */
  quietHours: boolean;
  /** Modus Draussen: Feed zu, nur Kamera, Karte, Notfall */
  outsideMode: boolean;
  /** Foto erst für Leute sichtbar, die ich getroffen habe */
  photoAfterMeet: boolean;
  /** «Gelesen» anzeigen */
  readReceipts: boolean;
  emergencyContact: string;
  /** Farbwelt aus dem Logo-Handbuch */
  palette: PaletteId;
  /** Aufbau der App: womit sie startet und wie die Tabs stehen */
  layout: LayoutId;
}

export type PaletteId =
  | "bergweg"
  | "schneestange"
  | "haltestelle"
  | "arvenstube"
  | "schiefer"
  | "gletschermilch"
  | "laerchen"
  | "foehnfenster"
  | "hochnebel"
  | "sternennacht"
  | "alpenrose"
  | "granit"
  | "sgraffito"
  | "rheinschlucht"
  | "maiensaess";

/** treffen: Treffen zuerst. reels: Reels als Einladung. draussen: Karte und Wochenende zuerst. */
export type LayoutId = "treffen" | "reels" | "draussen";

/** Die Welt, wie sie die App zeigt: Beispiel-Inhalte plus alles Eigene. */
export interface World {
  users: Record<Id, User>;
  places: Record<Id, Place>;
  groups: Record<Id, Group>;
  meetups: Record<Id, Meetup>;
  reels: Reel[];
  stories: Story[];
  chats: Record<Id, Chat>;
  messages: Message[];
}

export const ME: Id = "me";
