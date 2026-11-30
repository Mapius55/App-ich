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
  { id: "huefte", label: "Seitliche Hüfte", line: "Dein Schwerpunkt: dehnen und ansteuern", face: "hs-stand-ueberkreuzt", kinds: ["statisch", "dynamisch", "aktiv"], focus: ["huefte_seitlich", "lws_ql", "gesaess_rotatoren"], focusShare: 0.85 },
  { id: "dehnen", label: "Dehnen", line: "Ruhig halten, nach dem Paddeln", face: "hb-halbkniestand", kinds: ["statisch"] },
  { id: "mobil", label: "Mobilisieren", line: "Beweglich machen, vor dem Paddeln", face: "bw-paddel-rotation-sitz", kinds: ["dynamisch", "aktiv"] },
  { id: "kraft", label: "Kräftigen", line: "Aktivieren und leicht kräftigen", face: "kr-seitstuetz", kinds: ["kraft", "aktiv"] },
];

export const DEFAULT_THEME: ThemeId = "huefte";

export function themeById(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
