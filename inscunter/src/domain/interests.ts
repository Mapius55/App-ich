import type { InterestId, Level } from "./types";

export interface Interest {
  id: InterestId;
  label: string;
  /** Beispiele, damit klar ist, was alles dazugehört */
  examples: string;
}

/** inscunter ist für alle: vom Gipfel über die Garage bis zum Brettspielabend. */
export const INTERESTS: Interest[] = [
  { id: "berg", label: "Berg", examples: "Wandern, Hütte, Gipfel" },
  { id: "schnee", label: "Schnee", examples: "Skitour, Langlauf, Schlitteln" },
  { id: "wasser", label: "Wasser", examples: "Kanu, Schwimmen, SUP" },
  { id: "velo", label: "Velo", examples: "Bike, Gravel, Rennvelo" },
  { id: "klettern", label: "Klettern", examples: "Bouldern, Halle, Fels" },
  { id: "laufen", label: "Laufen", examples: "Joggen, Trail, Spazieren" },
  { id: "ball", label: "Ball", examples: "Fussball, Volley, Unihockey" },
  { id: "motor", label: "Motor", examples: "Oldtimer, Töff, Schrauben" },
  { id: "musik", label: "Musik", examples: "Band, Chor, Jam" },
  { id: "kochen", label: "Kochen", examples: "Capuns, Backen, Grillieren" },
  { id: "spiele", label: "Spiele", examples: "Brettspiel, Jass, Schach" },
  { id: "foto", label: "Foto", examples: "Fotowalk, Film, Drohne" },
  { id: "werken", label: "Werken", examples: "Töpfern, Holz, Nähen" },
  { id: "garten", label: "Garten", examples: "Gemüse, Imkern, Pilze" },
  { id: "tanz", label: "Tanz", examples: "Salsa, Volkstanz, Hip-Hop" },
  { id: "tiere", label: "Tiere", examples: "Hunderunde, Reiten, Vögel" },
];

const BY_ID = new Map(INTERESTS.map((i) => [i.id, i]));

export function interestLabel(id: InterestId): string {
  return BY_ID.get(id)?.label ?? id;
}

export const LEVEL_LABEL: Record<Level, string> = {
  1: "Zum ersten Mal",
  2: "Regelmässig",
  3: "Kann es zeigen",
};

export const LEVEL_SHORT: Record<Level, string> = {
  1: "Einstieg",
  2: "Mittel",
  3: "Geübt",
};

export const WEEKDAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const WEEKDAYS_LONG = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];
