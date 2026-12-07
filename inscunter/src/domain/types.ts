// Fachmodell von inscunter, wie es die Hefte beschreiben.
// Keine Abhängigkeit zu React, Browser oder Speicher.

export type Id = string;

/**
 * Ein Bild oder Video. `url` für mitgelieferte Dateien, `blob` für Hochgeladenes, das (noch) nur auf dem Gerät liegt,
 * `path` für Hochgeladenes im gemeinsamen Speicher.
 */
export interface Media {
  kind: "photo" | "video";
  url?: string;
  blob?: string;
  /** Ort im gemeinsamen Speicher: «Kennung/Datei» */
  path?: string;
  poster?: string;
  /** Standbild eines selbst hochgeladenen Videos */
  posterBlob?: string;
  posterPath?: string;
  /** Länge in Sekunden, nur bei Videos */
  duration?: number;
  /** Schlüssel für die Bildnachweise */
  credit?: string;
  /** Farbstimmung eines Videos. Einem Foto ist sie schon eingerechnet. */
  look?: string;
}

/** Ein Lied zu einem Beitrag oder einer Story: eines der mitgelieferten (`id`) oder eine eigene Tondatei. */
export interface Song {
  id?: string;
  title: string;
  blob?: string;
  /** Ort im gemeinsamen Speicher: «Kennung/Datei» */
  path?: string;
  /** Freie Musik: die Tondatei bei der Quelle (siehe data/musik.ts) */
  url?: string;
  /** Urheber und Lizenz freier Musik, zum Beispiel «by-sa 3.0» */
  von?: string;
  lizenz?: string;
  /** Wo das Lied steht, für den Nachweis */
  quelle?: string;
  /** Ein Lied bei Spotify oder SoundCloud: nur verlinkt, nie gespielt */
  link?: string;
  dienst?: "spotify" | "soundcloud";
}

export interface User {
  id: Id;
  /** Vor- und Nachname. Gezeigt wird «Vorname N.» */
  name: string;
  region: string;
  /** Was die Person in ihrer Runde tut, zum Beispiel «leitet die Frühschicht» */
  about?: string;
  followers: number;
  /** Das Bild oben im Profil */
  photo?: Media;
  /** Benutzername, ohne das Zeichen @ */
  username?: string;
  /** Das runde Profilbild. Ohne Bild stehen die Anfangsbuchstaben da. */
  avatar?: Media;
  /** Ein erfundener Mensch der Beispiel-Welt */
  sample?: boolean;
}

/** Selbst angegebene Altersgruppe: 14 bis 17 oder 18 und älter. */
export type Altersgruppe = "u18" | "ab18";

/** Die Form der Linie über dem Bild: Berg, Welle, Dach, Hügel oder echtes Gelände. */
export type LineForm = "g" | "w" | "d" | "h" | "ski";

export interface Meetup {
  id: Id;
  title: string;
  /** Kurzwort für Listen und die Zeile unter einem Namen: «Skitour» */
  short: string;
  /** Art und Runde, wie sie in der Rubrik stehen: «Schnee · Frühschicht» */
  group: string;
  hostId: Id;
  /** ISO-Zeit */
  start: string;
  durationMin: number;
  /** Der genaue Treffpunkt. Ein Gast sieht ihn nicht. */
  place: string;
  region: string;
  /** Dauer, Anspruch, Anreise, Kosten: was beim Entscheiden hilft */
  facts: string;
  capacity: number;
  attendeeIds: Id[];
  /** Wer zugesagt hat und nicht kam. Das sieht nur die Person selbst, als Tal. */
  missedIds?: Id[];
  cover: Media;
  form: LineForm;
  /** Rubrik nach dem Treffen: «Zurück von der Hütte» */
  after?: string;
  /** Der Weg mit dem öffentlichen Verkehr, als Beispiel: Linie, Einstieg, Ausstieg, Minuten Zeit vor dem Beginn */
  way?: { line: string; from: string; to: string; wait: number };
  /** Ein Treffen der Beispiel-Welt: Es findet nicht statt. */
  sample?: boolean;
  /** Nur für eine Altersgruppe. Ohne Angabe: für alle ab 14. */
  fuer?: Altersgruppe;
  /** Nur für deine Leute: sichtbar für wer einlädt, wer zusagt und wer den Link hat. Nie in der Woche anderer. */
  privat?: boolean;
  /** Bei «Nur deine Leute»: wer über den Link ohne Konto zugesagt hat (nur Vornamen) */
  gaeste?: string[];
  /** Offene Runde: wie viele Zugesagte dort noch niemanden kennen (nur die Zahl, vom Server) */
  neuHier?: number;
  /** Ich habe über den Link ohne Konto zugesagt (dieses Gerät hat den Schlüssel) */
  ichGast?: boolean;
}

/** Die Strecke am Schluss eines Reels: eine Linie ohne Karte, mit drei Zahlen. */
export interface Track {
  km: number;
  up: number;
  minutes: number;
  /** Die Linie in einem Feld von 0 bis 1. Anfang und Ende hat die Person selbst abgeschnitten. */
  points: [number, number][];
  /** Stelle auf der Linie je Bild */
  pins: number[];
  /**
   * Das Höhenprofil der gezeigten Strecke: gleich weit auseinander, 0 = tiefster Punkt. 1 heisst 100 m oder mehr über
   * dem tiefsten Punkt, damit eine flache Runde flach bleibt. Fehlt, wenn die Datei keine Höhen hat.
   */
  hoehen?: number[];
}

/**
 * Eine Vorlage auf einem Bild: Wort, Linie, Kreis oder ein freier Strich mit dem Stift. Orte in Punkt des Bezugstelefons.
 * `c` ist die Stelle in der Farbreihe (siehe INKS); ohne Angabe weiss.
 */
export type Part =
  | { kind: "wort"; at: number; x: number; y: number; text: string; align: "links" | "mitte" | "rechts"; c?: number }
  | { kind: "linie"; at: number; a: [number, number]; m: [number, number]; b: [number, number]; c?: number }
  | { kind: "kreis"; at: number; x: number; y: number; r: number; wide: number; c?: number }
  | { kind: "strich"; at: number; points: [number, number][]; c?: number };

export interface Reel {
  id: Id;
  authorId: Id;
  slides: Media[];
  /** Vorlagen je Bild */
  parts?: Part[][];
  /** Der Satz zum Bild: eine Zeile */
  caption: string;
  /** Aufnahmezeit, ISO */
  takenAt: string;
  /** Das Treffen, von dem das Reel stammt */
  meetupId?: Id;
  track?: Track;
  /** Das Lied dazu. Es ersetzt den Ton eines Videos. */
  song?: Song;
}

export interface Comment {
  id: Id;
  reelId: Id;
  fromId: Id;
  text: string;
  at: string;
  /** Eine eigene kurze Schleife, ohne Ton */
  loop?: Media;
  /** Aus einem Kommentar wird ein Treffen */
  meetupId?: Id;
}

/** Was auf einem Blatt im Notizbuch klebt oder steht. Orte in Punkt des Bezugstelefons. */
export type PageItem =
  | { kind: "foto"; id: Id; media: Media; x: number; y: number; w: number; h: number; rot: number }
  | { kind: "text"; id: Id; text: string; x: number; y: number; size: number; rot: number }
  | { kind: "zettel"; id: Id; lines: string[]; x: number; y: number; rot: number }
  | { kind: "strich"; id: Id; points: [number, number][] };

/** Ein Blatt je Treffen, dazu freie Blätter. Es gehört dir, bis du es der Runde zeigst. */
export interface Page {
  id: Id;
  /** Das Treffen, zu dem das Blatt gehört. Leer bei einem freien Blatt. */
  meetupId: Id;
  title: string;
  items: PageItem[];
  /** der Runde gezeigt */
  shown: boolean;
  /** Wann ein freies Blatt angelegt wurde, ISO */
  at?: string;
}

/** Eine Story: ein Foto oder Video, das nach 24 Stunden verschwindet. */
export interface Story {
  id: Id;
  authorId: Id;
  media: Media;
  /** Vorlagen auf dem Bild, wie beim Reel */
  parts?: Part[];
  /** Wann sie gezeigt wurde, ISO */
  at: string;
  /** Das Treffen, zu dem sie einlädt */
  meetupId?: Id;
  /** Das Lied dazu. Es ersetzt den Ton eines Videos. */
  song?: Song;
}

/** Die Welt, wie sie die App zeigt: Beispiel-Inhalte plus alles Eigene. */
export interface World {
  users: Record<Id, User>;
  meetups: Record<Id, Meetup>;
  reels: Reel[];
  stories: Story[];
  comments: Comment[];
  pages: Page[];
}

export const ME: Id = "me";
