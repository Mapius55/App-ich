// The four themes of the quick start on Heute: how much time, what kind of session, go.
import type { ExerciseText, Kind, Region } from "../types.ts";

export type ThemeId = "dehnen" | "mobil" | "kraft" | "huefte";

export interface Theme {
  id: ThemeId;
  label: string;
  /** one short line under the label: what the word means, in plain words */
  line: string;
  /** an exercise whose figure stands for the theme */
  face: string;
  kinds?: Kind[];
  focus?: Region[];
  focusShare?: number;
}

export const THEMES: Theme[] = [
  { id: "huefte", label: "Seitliche Hüfte", line: "Dein Schwerpunkt: lockern, halten, aktivieren", face: "hs-stand-ueberkreuzt", kinds: ["statisch", "dynamisch", "aktiv"], focus: ["huefte_seitlich"], focusShare: 0.9 },
  { id: "dehnen", label: "Dehnen", line: "Ruhig halten, lang werden lassen", face: "hb-halbkniestand", kinds: ["statisch"], focus: ["huefte_seitlich"], focusShare: 0.35 },
  { id: "mobil", label: "Mobilisieren", line: "In Bewegung lockern, nichts lange halten", face: "bw-paddel-rotation-sitz", kinds: ["dynamisch", "aktiv"], focus: ["huefte_seitlich"], focusShare: 0.35 },
  { id: "kraft", label: "Kräftigen", line: "Leichte Kraft, kleine Muskeln wecken", face: "kr-seitstuetz", kinds: ["kraft", "aktiv"], focus: ["huefte_seitlich"], focusShare: 0.35 },
];

export const DEFAULT_THEME: ThemeId = "huefte";

export function themeById(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** "Nur im Stehen" (a warm-up at the river, in wetsuit and life vest): only exercises done standing go into the mix. */
export function themePool(exercises: ExerciseText[], standing: boolean): ExerciseText[] {
  return standing ? exercises.filter((e) => e.position === "stehend") : exercises;
}

/** The real length of a session, honest about rounding: "ca. 5 Min", under a minute "ca. 45 Sek". */
export function aboutMinutes(seconds: number): string {
  const s = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0;
  if (s < 60) return `ca. ${s} Sek`;
  return `ca. ${Math.round(s / 60)} Min`;
}
