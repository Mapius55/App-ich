// The four themes of the quick start on Heute: how much time, what kind of session, go.
import type { Kind, Region } from "../types.ts";

export type ThemeId = "dehnen" | "mobil" | "kraft" | "huefte";

export interface Theme {
  id: ThemeId;
  label: string;
  /** one short line under the label */
  line: string;
  /** an exercise whose figure stands for the theme */
  face: string;
  kinds?: Kind[];
  focus?: Region[];
  focusShare?: number;
}

export const THEMES: Theme[] = [
  { id: "huefte", label: "Seitliche Hüfte", line: "Dein Schwerpunkt: dehnen und ansteuern", face: "hs-stand-ueberkreuzt", kinds: ["statisch", "dynamisch", "aktiv"], focus: ["huefte_seitlich"], focusShare: 0.9 },
  { id: "dehnen", label: "Dehnen", line: "Ruhig halten, mit seitlicher Hüfte", face: "hb-halbkniestand", kinds: ["statisch"], focus: ["huefte_seitlich"], focusShare: 0.35 },
  { id: "mobil", label: "Mobilisieren", line: "Beweglich machen, mit seitlicher Hüfte", face: "bw-paddel-rotation-sitz", kinds: ["dynamisch", "aktiv"], focus: ["huefte_seitlich"], focusShare: 0.35 },
  { id: "kraft", label: "Kräftigen", line: "Aktivieren, auch die seitliche Hüfte", face: "kr-seitstuetz", kinds: ["kraft", "aktiv"], focus: ["huefte_seitlich"], focusShare: 0.35 },
];

export const DEFAULT_THEME: ThemeId = "huefte";

export function themeById(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
