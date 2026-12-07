// Gegenden: Wer in Wattwil wohnt, will die Treffen in St. Gallen sehen, nicht die in Chur.
// Eine Gegend ist eine Stadt mit den Orten, von denen man in einer halben bis einer Stunde dort ist.
// Annahme: Die Liste deckt die Deutschschweiz grob ab. Was fehlt, zählt nur, wenn es genau so heisst.

export interface Gegend {
  name: string;
  orte: string[];
}

export const GEGENDEN: Gegend[] = [
  { name: "Zürich", orte: ["Zürich", "Uster", "Dietikon", "Dübendorf", "Wädenswil", "Horgen", "Thalwil", "Kloten", "Bülach", "Affoltern", "Meilen", "Küsnacht", "Wetzikon", "Schlieren", "Adliswil", "Opfikon", "Wallisellen", "Regensdorf", "Stäfa"] },
  { name: "Winterthur", orte: ["Winterthur", "Effretikon", "Illnau", "Andelfingen", "Seuzach", "Pfungen", "Elgg"] },
  { name: "Basel", orte: ["Basel", "Riehen", "Allschwil", "Liestal", "Muttenz", "Pratteln", "Binningen", "Reinach", "Münchenstein", "Birsfelden", "Rheinfelden", "Sissach"] },
  { name: "Bern", orte: ["Bern", "Köniz", "Wabern", "Ostermundigen", "Muri", "Burgdorf", "Münsingen", "Langnau i.E.", "Langnau", "Worb", "Belp", "Zollikofen", "Ittigen", "Bolligen", "Konolfingen"] },
  { name: "Thun", orte: ["Thun", "Spiez", "Steffisburg", "Interlaken", "Frutigen", "Oberhofen", "Hilterfingen"] },
  { name: "Biel und Solothurn", orte: ["Biel", "Biel/Bienne", "Lyss", "Grenchen", "Solothurn", "Olten", "Zuchwil"] },
  { name: "Luzern", orte: ["Luzern", "Emmen", "Emmenbrücke", "Kriens", "Horw", "Ebikon", "Sursee", "Entlebuch", "Willisau", "Hochdorf", "Wolhusen", "Schüpfheim"] },
  { name: "Zug und Schwyz", orte: ["Zug", "Baar", "Cham", "Steinhausen", "Schwyz", "Einsiedeln", "Goldau", "Arth", "Pfäffikon SZ", "Lachen", "Brunnen"] },
  { name: "Aargau", orte: ["Aarau", "Baden", "Wettingen", "Brugg", "Lenzburg", "Wohlen", "Zofingen", "Bremgarten", "Rheinfelden AG"] },
  { name: "St. Gallen", orte: ["St. Gallen", "Gossau", "Wil", "Appenzell", "Wil SG", "Wattwil", "Herisau", "Rorschach", "Uzwil", "Flawil", "Wildhaus", "Toggenburg", "Teufen", "Arbon", "Rapperswil-Jona", "Buchs", "Buchs SG"] },
  { name: "Thurgau und Schaffhausen", orte: ["Frauenfeld", "Kreuzlingen", "Weinfelden", "Amriswil", "Romanshorn", "Schaffhausen", "Neuhausen"] },
  { name: "Graubünden", orte: ["Chur", "Domat/Ems", "Landquart", "Thusis", "Ilanz", "Disentis", "Davos", "Lenzerheide", "Klosters", "Arosa", "Splügen", "Andeer", "Lumnezia", "Prättigau", "Schiers", "Trin", "Flims", "Laax", "St. Moritz", "Samedan", "Scuol", "Malans", "Bonaduz", "Versam", "Zizers", "Untervaz", "Savognin"] },
  { name: "Glarus", orte: ["Glarus", "Näfels", "Netstal", "Schwanden", "Braunwald"] },
  { name: "Uri und Wallis", orte: ["Altdorf", "Andermatt", "Brig", "Visp", "Naters"] },
];

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const ORT_ZU: Map<string, string> = new Map();
for (const g of GEGENDEN) {
  ORT_ZU.set(norm(g.name), g.name);
  for (const o of g.orte) ORT_ZU.set(norm(o), g.name);
}

/** Die Gegend zu einem Ort oder einer Region, sonst null. «Zürich Kreis 4» gehört zu Zürich. */
/** Die Orte einer Gegend zum Lesen: ohne zweite Schreibweisen («Wil SG» neben «Wil», «Biel/Bienne» neben «Biel»). */
export function ortsnamen(g: Gegend): string[] {
  return g.orte.filter((o) => !g.orte.some((k) => k !== o && (o.startsWith(k + " ") || o.startsWith(k + "/"))));
}

export function gegendVon(ort: string | undefined | null): string | null {
  if (!ort) return null;
  const n = norm(ort);
  const genau = ORT_ZU.get(n);
  if (genau) return genau;
  // «Chur, Bahnhof» oder «Zürich Kreis 4»: der erste Teil zählt.
  const erst = norm(n.split(/[,(]/)[0]);
  if (ORT_ZU.has(erst)) return ORT_ZU.get(erst)!;
  for (const [k, g] of ORT_ZU) if (k.length >= 3 && (erst.startsWith(k + " ") || erst.endsWith(" " + k))) return g;
  return null;
}

/** Liegt ein Treffen in der Gegend? Ohne Gegend liegt alles darin. */
export function liegtIn(region: string, gegend: string | null): boolean {
  if (!gegend) return true;
  return gegendVon(region) === gegend || norm(region) === norm(gegend);
}
