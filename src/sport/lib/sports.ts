// The sports Linie knows, in four categories, and how names from the training platform map to them.
import type { Category, Moment, PhaseKind, Priority } from "./types";
import type { IconName } from "../ui/Icon";

export interface Sport {
  key: string;
  label: string;
  category: Category;
}

export const SPORTS: Sport[] = [
  { key: "slalom-ww", label: "Slalom Wildwasser", category: "wasser" },
  { key: "slalom-fw", label: "Slalom Flachwasser", category: "wasser" },
  { key: "kajak-ww", label: "Kajak Wildwasser", category: "wasser" },
  { key: "kajak-fw", label: "Kajak Flachwasser", category: "wasser" },
  { key: "kajak-cross", label: "Kajak Cross", category: "wasser" },
  { key: "kanu", label: "Kanu", category: "wasser" },
  { key: "ergometer", label: "Paddelergometer", category: "wasser" },
  { key: "kraft", label: "Kraft", category: "kraft" },
  { key: "rumpf", label: "Rumpf", category: "kraft" },
  { key: "laufen", label: "Laufen", category: "ausdauer" },
  { key: "rad", label: "Rad", category: "ausdauer" },
  { key: "langlauf", label: "Langlauf", category: "ausdauer" },
  { key: "skitour", label: "Skitour", category: "ausdauer" },
  { key: "schwimmen", label: "Schwimmen", category: "ausdauer" },
  { key: "rudern", label: "Rudern", category: "ausdauer" },
  { key: "wandern", label: "Wandern", category: "ausdauer" },
  { key: "mobility", label: "Beweglichkeit", category: "anderes" },
  { key: "anderes", label: "Anderes", category: "anderes" },
];

const BY_KEY = new Map(SPORTS.map((s) => [s.key, s]));
export const sportByKey = (key: string): Sport => BY_KEY.get(key) ?? { key, label: "Anderes", category: "anderes" };

export const CATEGORIES: Category[] = ["wasser", "kraft", "ausdauer", "anderes"];
export const CATEGORY_LABEL: Record<Category, string> = { wasser: "Wasser", kraft: "Kraft", ausdauer: "Ausdauer", anderes: "Anderes" };
export const CATEGORY_ICON: Record<Category, IconName> = { wasser: "wave", kraft: "dumbbell", ausdauer: "pulse", anderes: "dots" };

/** rules for names as the training platform writes them (English catalogue, German and French custom names) */
const RULES: [RegExp, string][] = [
  [/kayak\s*cross|kajak\s*cross|boater/i, "kajak-cross"],
  [/wildwater gates|\bwtt\b|slalom.*(wild|eau vive)/i, "slalom-ww"],
  [/flat ?water gates|\bftt\b|slalom.*(flach|plat)/i, "slalom-fw"],
  [/slalom/i, "slalom-ww"],
  [/kayak.*(sea|flat|lake)|kajak.*(see|flach)|stausee/i, "kajak-fw"],
  [/kayak.*river|kajak.*(wild|fluss)/i, "kajak-ww"],
  // an ergometer is the paddle machine unless its name says rowing or cycling
  [/(ruder|rowing|aviron).*ergo|ergo.*(ruder|rowing|aviron)/i, "rudern"],
  [/(\brad|fahrrad|velo|vélo|bike|cycling).*ergo|ergo.*(\brad|fahrrad|velo|vélo|bike|cycling)/i, "rad"],
  [/ergo/i, "ergometer"],
  [/kayak|kajak|paddl|paddel/i, "kajak-ww"],
  [/cano[eë]|kanu|canadier/i, "kanu"],
  [/rumpf|core/i, "rumpf"],
  [/strength|bodybuilding|kraft|crossfit|hyrox|musculation|gym/i, "kraft"],
  [/roller ?ski|xc ski|langlauf|ski de fond|biathlon/i, "langlauf"],
  [/ski mountaineering|skitour|ski de rando/i, "skitour"],
  [/running|\brun\b|trail|lauf|jogging|course/i, "laufen"],
  [/cycling|rad|velo|vélo|bike|mtb|home trainer|elliptical/i, "rad"],
  [/swim|schwimm|open water|natation/i, "schwimmen"],
  [/rowing|ruder/i, "rudern"],
  [/hiking|walking|wander|marche/i, "wandern"],
  [/stretch|mobil|yoga|beweglich/i, "mobility"],
];

/** the catalogue sport for a name from the training platform; unknown names fall to "anderes" */
export function sportFromName(...names: (string | null | undefined)[]): Sport {
  for (const name of names) {
    if (!name) continue;
    for (const [re, key] of RULES) if (re.test(name)) return sportByKey(key);
  }
  return sportByKey("anderes");
}

export const MOMENTS: Moment[] = ["morgen", "mittag", "nachmittag", "abend"];
export const MOMENT_LABEL: Record<Moment, string> = { morgen: "Morgen", mittag: "Mittag", nachmittag: "Nachmittag", abend: "Abend" };
/** a rough hour for sorting entries without a time */
export const MOMENT_HOUR: Record<Moment, number> = { morgen: 8, mittag: 12, nachmittag: 15, abend: 18 };

export const PHASE_KINDS: PhaseKind[] = ["grundlage", "aufbau", "spezifisch", "wettkampf", "tapering", "erholung"];
export const PHASE_LABEL: Record<PhaseKind, string> = {
  grundlage: "Grundlage",
  aufbau: "Aufbau",
  spezifisch: "Spezifisch",
  wettkampf: "Wettkampf",
  tapering: "Tapering",
  erholung: "Erholung",
};
/** usual hours per week, offered when a new phase is created */
export const PHASE_HOURS: Record<PhaseKind, number> = { grundlage: 13, aufbau: 12, spezifisch: 10, wettkampf: 8, tapering: 6, erholung: 5 };

export const PRIORITY_LABEL: Record<Priority, string> = { A: "A-Rennen", B: "B-Rennen", C: "C-Rennen" };
export const PRIORITY_HINT: Record<Priority, string> = {
  A: "Saisonhöhepunkt: darauf baust du auf",
  B: "Wichtig, aber kein Tapering",
  C: "Training unter Wettkampfbedingungen",
};
export const DISCIPLINES = ["K1", "C1", "C2", "Kajak Cross", "Abfahrt", "Team"];

export const RPE_LABEL = ["", "sehr leicht", "leicht", "locker", "mässig", "etwas hart", "hart", "sehr hart", "extrem hart", "fast maximal", "maximal"];
export const FEELING_LABEL = ["", "schlecht", "müde", "okay", "gut", "sehr gut"];
