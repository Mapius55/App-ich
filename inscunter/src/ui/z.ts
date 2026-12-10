// Das Zeichenwerkzeug der App. Masse, Zeichen und Bausteine kommen aus denselben
// Dateien wie das Heft «Gestaltungsprinzipien» (siehe vite.config.ts): eine Quelle für beides.

import { AB, GELAENDE, INK3, dot, MASS, RED, WHITE, esc, hash, setBildUrl, type Art, type FormArt, type Punkt } from "virtual:zeichnung";
import { ME, type Id, type LineForm, type Media, type Song, type User } from "../domain/types";
import { initials } from "../domain/rules";
import { istTonUrl } from "../data/musik";

export { AB, MASS };
export { INK, INK2, INK3, RED, HAIR, WHITE, NIGHT, GRUND, FLAECHE, LICHT, TINTE, setThema, istDunkel, blob, dot, esc, f1, yAt, sample, rng, hash } from "virtual:zeichnung";
export type { Art, Punkt, ZeichenName, O } from "virtual:zeichnung";

export const M = MASS;
/** Die drei Linien: linker Rand, rechter Rand, dazwischen die Breite. */
export const R = M.rand;
export const RE = M.B - M.rand;
export const BR = RE - R;
/** Drei Kacheln nebeneinander: Rand, Lücke 8, Rand. */
export const K3 = (BR - 2 * 8) / 3;
export const k3x = (i: number) => R + i * (K3 + 8);
/** Zahl als Wort, wie man sie spricht: «Die vier sehen es». */
export const ZAHLWORT = ["null", "eine", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];

// Die App gibt fertige Adressen an: mitgelieferte Dateien oder selbst Hochgeladenes.
setBildUrl((name) => name);

/** Echtes Gelände vom Dreibündenstein, wie im Heft: ab der Talstation. */
const SKI: Punkt[] = [[1618, 1380], ...GELAENDE.dreibuendenstein.filter(([x]) => x > 1618)];
export const formOf = (f: LineForm): FormArt => (f === "ski" ? SKI : f);

// ---------- Dateien ----------

const blobUrls = new Map<string, string>();
const waiting = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
let loader: ((id: string) => Promise<Blob | undefined>) | null = null;

/** Verbindet das Zeichenwerkzeug mit dem Speicher für Hochgeladenes. */
export function setBlobLoader(f: (id: string) => Promise<Blob | undefined>): void {
  loader = f;
}
export function rememberBlob(id: string, blob: Blob): void {
  if (!blobUrls.has(id) && blob instanceof Blob) blobUrls.set(id, URL.createObjectURL(blob));
}
export const blobStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  version: () => version,
};

function blobUrl(id: string): string {
  const hit = blobUrls.get(id);
  if (hit) return hit;
  if (loader && !waiting.has(id)) {
    waiting.add(id);
    void loader(id).then((b) => {
      // Was im Speicher steht, muss eine Datei sein: Ein beschädigter Eintrag bleibt leer, statt die App zu stören.
      if (b instanceof Blob) blobUrls.set(id, URL.createObjectURL(b));
      version++;
      listeners.forEach((l) => l());
    });
  }
  return "";
}

// Dateien im gemeinsamen Speicher: Die Adresse baut die App aus dem Ort, nie umgekehrt.
const pathUrls = new Map<string, string>();
let fromPath: (path: string) => string = () => "";
export function setMediaUrl(f: (path: string) => string): void {
  fromPath = f;
}
/** Eben selbst hochgeladen: Die App zeigt die Datei vom Gerät, statt sie wieder zu holen. */
export function rememberPath(path: string, blob: Blob): void {
  if (!pathUrls.has(path) && blob instanceof Blob) pathUrls.set(path, URL.createObjectURL(blob));
}
const pathUrl = (path: string): string => pathUrls.get(path) ?? fromPath(path);

/** Adresse eines Fotos oder Videos. Leer, solange Hochgeladenes noch geladen wird. */
export function srcOf(m: Media | undefined): string {
  if (!m) return "";
  if (m.blob) return blobUrl(m.blob);
  if (m.path) return pathUrl(m.path);
  return m.url ? `media/${m.url}` : "";
}

/** Adresse eines stehenden Bildes: bei einem Video das Standbild. */
export function stillOf(m: Media | undefined): string {
  if (!m) return "";
  if (m.kind === "video") return m.posterBlob ? blobUrl(m.posterBlob) : m.posterPath ? pathUrl(m.posterPath) : m.poster ? `media/${m.poster}` : m.path ? standbildVon(m.path) : "";
  return srcOf(m);
}

// Ein Video ohne Standbild (Befund: ein iPhone-Video zeigte im Profil nur leere Felder). Beim Hochladen gelang das
// Standbild nicht; die App holt es nach, sobald sie das Video zeigt. Eines nach dem anderen, jedes nur einmal.
const standbilder = new Map<string, string>();
const reihe: string[] = [];
let macher: ((src: string) => Promise<Blob | undefined>) | null = null;
let arbeitet = false;
export function setStandbildMacher(f: (src: string) => Promise<Blob | undefined>): void {
  macher = f;
}
function standbildVon(path: string): string {
  const hit = standbilder.get(path);
  if (hit !== undefined) return hit;
  standbilder.set(path, "");
  if (macher) {
    reihe.push(path);
    void abarbeiten();
  }
  return "";
}
async function abarbeiten(): Promise<void> {
  if (arbeitet || !macher) return;
  arbeitet = true;
  while (reihe.length) {
    const path = reihe.shift() as string, src = pathUrl(path);
    if (!src) continue;
    const b = await macher(src).catch(() => undefined);
    if (b instanceof Blob) {
      standbilder.set(path, URL.createObjectURL(b));
      version++;
      listeners.forEach((l) => l());
    }
  }
  arbeitet = false;
}

/** Das Standbild eines Beitrags in seinem Feld. Hat ein Video (noch) keines, steht eine dunkle Fläche mit dem
 *  Spiel-Zeichen da: Ein Einblick ist nie eine leere Stelle. */
export function kachel(m: Media | undefined, x: number, y: number, w: number, h: number, o: { r?: number; seed?: string; ueber?: string } = {}): string {
  const still = stillOf(m);
  if (still) return AB.bild(still, x, y, w, h, o);
  return AB.flaeche(x, y, w, h, AB.DUNKEL, { r: o.r, seed: o.seed }) + (m?.kind === "video" ? AB.ikon("spiel", x + w / 2, y + h / 2, Math.min(24, w / 4), { c: WHITE, voll: true }) : "");
}

/** Adresse eines Liedes: ein mitgeliefertes, oder die eigene Tondatei. Leer, solange sie noch geladen wird. */
export function tonOf(s: Song | undefined): string {
  if (!s) return "";
  if (s.blob) return blobUrl(s.blob);
  if (s.path) return pathUrl(s.path);
  // Freie Musik spielt von ihrer Quelle; ein Link zu Spotify oder SoundCloud hat hier keinen Ton.
  if (s.url) return istTonUrl(s.url) ? s.url : "";
  if (s.link) return "";
  return s.id && /^l[0-9]{2}$/.test(s.id) ? `lied/${s.id}.mp3` : "";
}

// ---------- Menschen ----------

/** Das runde Profilbild eines Menschen an seinem Ort. Leer, wenn er keines hat. */
export function bildnis(u: User | undefined, x: number, y: number, r: number): string {
  const src = stillOf(u?.avatar);
  return src ? AB.bild(src, x - r, y - r, 2 * r, 2 * r, { r, amp: 0.4, ecke: 0.6, seed: `bn${r}` }) : "";
}

/** Jeder Mensch hat seinen Ton: vier kühle Töne aus derselben Familie (Gletscher, Petrol, Stahl, Tanne), damit die
 *  App nicht bunt wird (Wunsch: «nicht zu viele verschiedene Farben»). Rot bleibt dir. Alle tragen weisse
 *  Buchstaben mit mindestens 5 : 1. */
// Runde 40 (simuliert): «die Leute sind kalte blaue Kreise». Die Hälfte trägt jetzt das Kupfer der Palette, nicht nur Blau.
const KETTE_FARBEN = ["#0A7C86", "#1F5F8B", "#2F6F9C", "#0E6670"];
export const LEUTE_FARBEN = ["#0A7C86", "#B8461B", "#1F5F8B", "#9A3F17"];
export function farbe(id: Id | undefined): string {
  if (!id) return LEUTE_FARBEN[0];
  if (id === ME) return RED;
  return LEUTE_FARBEN[hash(id) % LEUTE_FARBEN.length];
}

/** Ein Mensch als Kreis in seiner Farbe, mit seinen Anfangsbuchstaben (beim Gast ohne). */
export function kopf(id: Id | undefined, name: string | undefined, x: number, y: number, r = 10, ohneName = false): string {
  // Runde 11 (simuliert): «Braune Kreise mit zwei Buchstaben sehen aus wie 2015.» Jetzt ein Verlauf aus zwei Farben
  // des Menschen und nur der erste Buchstabe, gross. Das eigene Rot bleibt flach.
  if (id === ME) return AB.mensch(x, y, ohneName ? "" : initials(name ?? ""), { r, fill: farbe(id), ink: WHITE });
  const h = hash(id ?? "?"), a = LEUTE_FARBEN[h % LEUTE_FARBEN.length], b = LEUTE_FARBEN[(h + 2) % LEUTE_FARBEN.length], gid = `kv${h % 997}`;
  const zeichen = ohneName ? "" : (name ?? "").trim().charAt(0).toUpperCase();
  return (
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${gid})"/>` +
    (zeichen
      ? `<text x="${x}" y="${(y + r * 0.36).toFixed(1)}" font-size="${(r * 1.05).toFixed(1)}" font-weight="800" fill="${WHITE}" text-anchor="middle" font-family="Inter, sans-serif">${esc(zeichen)}</text>`
      : // Runde 46 (simuliert): «für Gäste statt leerer Kreise wenigstens etwas, sonst wirkt es unfertig». Ohne Namen steht
        // eine kleine Gestalt im Kreis: Man sieht, dass dort ein Mensch ist, aber nicht wer (die Gast-Sperre bleibt).
        `<circle cx="${x}" cy="${(y - r * 0.2).toFixed(1)}" r="${(r * 0.3).toFixed(1)}" fill="${WHITE}" opacity="0.88"/>` +
        `<path d="M${(x - r * 0.56).toFixed(1)} ${(y + r * 0.62).toFixed(1)}Q${x} ${(y + r * 0.02).toFixed(1)} ${(x + r * 0.56).toFixed(1)} ${(y + r * 0.62).toFixed(1)}Z" fill="${WHITE}" opacity="0.88"/>`)
  );
}

/** Ein Mensch als Punkt: sein Profilbild, sonst die Anfangsbuchstaben in seiner Farbe. */
export function gesicht(u: User | undefined, x: number, y: number, o: { r?: number; fill?: string; ink?: string } = {}): string {
  return bildnis(u, x, y, o.r ?? 10) || (u ? kopf(u.id, u.name, x, y, o.r ?? 10) : AB.mensch(x, y, "?", o));
}

// ---------- Schrift messen ----------

const GEWICHT: Record<Art, number> = { rubrik: 800, klein: 400, text: 400, titel: 700, kopf: 800, zahl: 800 };
const SPERRUNG: Record<Art, number> = { rubrik: -0.1, klein: 0, text: 0, titel: -0.3, kopf: -0.7, zahl: -1.1 };
let mess: CanvasRenderingContext2D | null = null;

/** Breite einer Zeile in Punkt, in der Schrift der App. */
export function breite(s: string, art: Art = "text", stark = false): number {
  mess ??= document.createElement("canvas").getContext("2d");
  if (!mess) return s.length * M.schrift[art] * 0.54;
  mess.font = `${stark ? M.gewicht.stark : GEWICHT[art]} ${M.schrift[art]}px Inter, sans-serif`;
  return mess.measureText(s).width + SPERRUNG[art] * s.length;
}

/** Bricht einen Text in Zeilen, die höchstens `max` Punkt breit sind. */
export function umbruch(s: string, art: Art, max: number, stark = false): string[] {
  const lines: string[] = [];
  for (const absatz of s.split("\n")) {
    let line = "";
    for (const wort of absatz.split(/\s+/).filter(Boolean)) {
      const versuch = line ? `${line} ${wort}` : wort;
      if (line && breite(versuch, art, stark) > max) {
        lines.push(line);
        line = wort;
      } else line = versuch;
    }
    lines.push(line);
  }
  return lines;
}

/** Kürzt eine Zeile mit drei Punkten, wenn sie nicht passt. */
export function kuerzen(s: string, art: Art, max: number, stark = false): string {
  if (breite(s, art, stark) <= max) return s;
  let t = s;
  while (t.length > 1 && breite(`${t}…`, art, stark) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Punkte je Tag in der Wochenzeile, Lichter unter der Bergkette und Ähnliches: ganze Zahl in Grenzen. */
export const grenze = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Rechts in derselben Zeile wie ein Knopf stehen oft zwei Zeichen (Gespräch, Merken): So viel Platz bleibt dem Text daneben. */
export const NEBEN_ZEICHEN = BR - 48 - 92;
/**
 * Der Knopf unten, mit Wort und Satz darunter. Beide werden gekürzt, bevor sie an etwas anderes stossen:
 * Text läuft nie unter ein Zeichen.
 */
export function knopf(y: number, label: string, sub?: string, o: Parameters<typeof AB.knopf>[3] & { breit?: number; wartet?: boolean } = {}): string {
  const breit = o.breit ?? BR - 48;
  if (o.wartet)
    // Während es läuft: statt des Pfeils ein Ring, darin steigt der Punkt. Kein Knopf, der nach Tippen aussieht.
    return AB.ring(R + 16, y, 15, { c: AB.GRAU }) + wartet(R + 3, y + 6) + AB.t(R + 48, y + (sub ? -3 : 6), kuerzen(label, "titel", breit, true), "titel") + (sub ? AB.t(R + 48, y + 15, kuerzen(sub, "klein", breit), "klein", { fill: INK3 }) : "");
  // Der Hauptschritt liegt auf einer weichen Karte: Man sieht ihm an, dass man ihn tippen kann (Apple: prominenter Stil für den wahrscheinlichsten Schritt).
  // Runde 41 (simuliert): «die grauen Kapseln brechen den Look, sie sehen aus wie eine Notiz-App». Der Hauptschritt ist
  // jetzt ein Stück Nachthimmel wie der Knopf beim Konto: dunkel, rechts ein leiser Grat, Wort und Pfeil weiss.
  // Runde 45 (simuliert): «nichts springt heraus ausser Rot». Der Hauptschritt leuchtet jetzt von Gletscher zu Blau.
  const ende = Math.min(RE + 8, R + 48 + breit + 8), x0 = R - 8, b = ende - x0, id = `kn${hash(label + y)}`;
  const gx = x0 + b - 70, grat = `M${gx - 70} ${y + 30}L${gx - 30} ${y + 12}L${gx - 12} ${y + 18}L${gx + 14} ${y + 2}L${gx + 40} ${y + 16}L${gx + 80} ${y + 8}V${y + 30}Z`;
  return (
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0A7C86"/><stop offset="1" stop-color="#1F5F8B"/></linearGradient>` +
    `<clipPath id="${id}c"><rect x="${x0}" y="${y - 30}" width="${b}" height="60" rx="22"/></clipPath></defs>` +
    `<rect x="${x0}" y="${y - 30}" width="${b}" height="60" rx="22" fill="url(#${id})"/>` +
    `<g clip-path="url(#${id}c)"><path d="${grat}" fill="#FFFFFF" opacity="0.14"/></g>` +
    dot(R + 16, y, 16, (o.fill as string | undefined) ?? WHITE, "k" + label) +
    AB.ikon((o.zeichen as Parameters<typeof AB.ikon>[0] | undefined) ?? "weiter", R + 16.5, y, 18, { c: "#071319", w: 2.4 }) +
    AB.t(R + 48, y + (sub ? -3 : 6), kuerzen(label, "titel", breit, true), "titel", { fill: WHITE }) +
    (sub ? AB.t(R + 48, y + 15, kuerzen(sub, "klein", breit), "klein", { fill: WHITE, opacity: 0.92 }) : "")
  );
}

/** Der eine hervorgehobene Schritt eines Bildschirms: eine volle Kapsel in Rot (Rot heisst: du tust es). */
export function kapsel(x: number, y: number, b: number, wort: string, rechts = ""): string {
  return (
    AB.flaeche(x, y - 26, b, 52, RED, { r: 26 }) +
    AB.t(x + 22, y + 6, wort, "titel", { fill: WHITE }) +
    (rechts ? AB.t(x + b - 20, y + 5, kuerzen(rechts, "klein", b - 44 - breite(wort, "titel", true)), "klein", { fill: WHITE, anchor: "end", stark: true }) : "")
  );
}

/**
 * Warten: eine kleine Bergkante, an der der rote Punkt hinauf- und hinuntersteigt (CSS «.wartet» in app.css).
 * x, y: Fuss links, 26 breit, 12 hoch. Mit «Bewegung reduzieren» steigt nichts, der Punkt blendet nur auf und ab.
 */
export function wartet(x: number, y: number, o: { hell?: boolean } = {}): string {
  const c = o.hell ? "rgba(255,255,255,.78)" : INK3;
  return `<g transform="translate(${x} ${y})"><path d="M0 0L13 -12L26 0" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle class="wartet" cx="-0.4" cy="-5.6" r="3.4" fill="${RED}"/></g>`;
}
/** Ein Satz, davor die Ladeanzeige. y ist die Grundlinie der Schrift. */
export const wartetSatz = (x: number, y: number, satz: string, art: Art = "text", o: { hell?: boolean; fill?: string; anchor?: "middle" } = {}): string => {
  const w = 36 + breite(satz, art), x0 = o.anchor === "middle" ? x - w / 2 : x;
  return wartet(x0, y, o) + AB.t(x0 + 36, y, satz, art, { fill: o.fill ?? (o.hell ? WHITE : INK3) });
};

/**
 * Ein Gipfelstempel, wie im Wanderpass an der Hütte (Runde 17, simuliert: «Klebeband kenne ich von Pinterest»).
 * Er sitzt halb auf der Ecke eines Fotos: Hier warst du. Rote Tinte, zwei Ringe, darin der Berg mit dem Punkt.
 */
export function stempel(cx: number, cy: number, r: number, rot: number): string {
  const RT = RED;
  const m = `M${cx - r * 0.52} ${cy + r * 0.28}L${cx - r * 0.16} ${cy - r * 0.26}L${cx + r * 0.04} ${cy - r * 0.02}L${cx + r * 0.24} ${cy - r * 0.36}L${cx + r * 0.56} ${cy + r * 0.28}`;
  return (
    `<g transform="rotate(${rot} ${cx} ${cy})" opacity="0.9">` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" fill-opacity="0.82" stroke="${RT}" stroke-width="${Math.max(1.4, r * 0.1)}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r - Math.max(3, r * 0.2)}" fill="none" stroke="${RT}" stroke-width="0.9"/>` +
    `<path d="${m}" fill="none" stroke="${RT}" stroke-width="${Math.max(1.3, r * 0.09)}" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<circle cx="${cx + r * 0.24}" cy="${cy - r * 0.36 - 2.2}" r="${Math.max(1.4, r * 0.1)}" fill="${RT}"/>` +
    "</g>"
  );
}

/** Zwei Farben aus einem Namen: dieselben im Konto, auf dem ersten Blatt und überall, wo der Name Farbe bekommt. */
export function nameFarben(name: string): [string, string] {
  const hn = hash(name.trim().toLowerCase() || "inscunter");
  // Runde 41 (simuliert): «der orange Hügel sieht aus wie ein Sandhaufen». Flächen bleiben kühl; Kupfer tragen nur die Köpfe.
  const F = KETTE_FARBEN;
  return [F[hn % F.length], F[(hn + 1 + ((hn >> 4) % (F.length - 1))) % F.length]];
}
