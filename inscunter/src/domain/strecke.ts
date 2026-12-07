// Eine Strecke aus einer GPX-Datei (Strava, Komoot, die Uhr): Rückmeldung aus dem ersten Test, «ich habe keine
// Möglichkeit gefunden, Strava-Daten hinzuzufügen». Strava gibt jede eigene Aktivität als GPX heraus.
//
// Gespeichert wird nur die Form der Linie in einem Feld von 0 bis 1, drei Zahlen und ein Höhenprofil ohne Meter über
// Meer (nur wie viel höher als der tiefste Punkt). Keine Koordinaten, keine Zeiten, keine Karte. Anfang und Ende (dort wohnt man oft) schneidet die App weg, bevor die Form entsteht.

import type { Track } from "./types";

/** Das Feld, in dem «Umschau» die Linie zeichnet (Punkt). Die Form behält darin ihr Seitenverhältnis. */
export const STRECKE_FELD = { b: 256, h: 400 };
/** So viel fällt am Anfang und am Ende weg. */
export const STRECKE_WEG_M = 200;
/** Höchstens so viele Punkte und Stellen für Bilder. Die gleichen Grenzen liest der Server (sync.trackFrom). */
export const STRECKE_PUNKTE = 200;
export const STRECKE_PINS = 8;
/** So viele Werte hat das Höhenprofil. Ein Meter Unterschied ist darin nicht zu sehen, 100 m füllen es ganz. */
export const STRECKE_HOEHEN = 48;
export const STRECKE_HOEHE_VOLL = 100;
/** Grösser ist keine Strecke mehr, die jemand zeigen will. */
export const GPX_MAX_BYTES = 15 * 1024 * 1024;

interface Punkt {
  lat: number;
  lon: number;
  ele?: number;
  zeit?: number;
}

const ZAHL = /^-?\d+(\.\d+)?$/;

/** Liest die Punkte aus dem Text einer GPX-Datei: zuerst die aufgezeichnete Spur, sonst eine geplante Route. */
export function gpxPunkte(text: string): Punkt[] {
  for (const tag of ["trkpt", "rtept"]) {
    const re = new RegExp(`<${tag}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${tag}>)`, "g");
    const P: Punkt[] = [];
    for (const m of text.matchAll(re)) {
      const attr = m[1] ?? "", innen = m[2] ?? "";
      const lat = attr.match(/\blat\s*=\s*["']([^"']+)["']/)?.[1]?.trim();
      const lon = attr.match(/\blon\s*=\s*["']([^"']+)["']/)?.[1]?.trim();
      if (!lat || !lon || !ZAHL.test(lat) || !ZAHL.test(lon)) continue;
      const p: Punkt = { lat: Number(lat), lon: Number(lon) };
      if (Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) continue;
      const ele = innen.match(/<ele>\s*([^<]+?)\s*<\/ele>/)?.[1];
      if (ele && ZAHL.test(ele)) p.ele = Number(ele);
      const zeit = innen.match(/<time>\s*([^<]+?)\s*<\/time>/)?.[1];
      const t = zeit ? Date.parse(zeit) : NaN;
      if (Number.isFinite(t)) p.zeit = t;
      P.push(p);
    }
    if (P.length >= 2) return P;
  }
  return [];
}

/** Abstand zweier Punkte auf der Erde in Metern. */
function meter(a: Punkt, b: Punkt): number {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Höhenmeter hinauf. Kleines Zittern der Messung (unter 3 m) zählt nicht. */
function hinauf(P: Punkt[]): number {
  const H = P.map((p) => p.ele).filter((e): e is number => e !== undefined);
  if (H.length < 2) return 0;
  let summe = 0, tief = H[0], hoch = H[0];
  for (const e of H) {
    if (e > hoch) hoch = e;
    if (hoch - e >= 3 || e < tief) {
      // Es geht wieder hinunter: Der Anstieg bis hier zählt.
      if (hoch - tief >= 3) summe += hoch - tief;
      tief = hoch = e;
    }
  }
  if (hoch - tief >= 3) summe += hoch - tief;
  return Math.round(summe);
}

/**
 * Das Höhenprofil: Höhe an STRECKE_HOEHEN gleich weit auseinander liegenden Stellen. 0 ist der tiefste Punkt; durch
 * den grösseren Wert von Unterschied und 100 m geteilt. Ohne Höhen in der Datei: nichts.
 */
export function hoehenProfil(teil: Punkt[], bis: number[]): number[] | undefined {
  const mit = teil.map((p, i) => [bis[i] - bis[0], p.ele] as const).filter((x): x is readonly [number, number] => x[1] !== undefined);
  if (mit.length < 2) return undefined;
  const lang = mit[mit.length - 1][0] || 1;
  const roh: number[] = [];
  let j = 0;
  for (let k = 0; k < STRECKE_HOEHEN; k++) {
    const d = (k / (STRECKE_HOEHEN - 1)) * lang;
    while (j < mit.length - 2 && mit[j + 1][0] < d) j++;
    const [d0, e0] = mit[j], [d1, e1] = mit[j + 1];
    roh.push(d1 > d0 ? e0 + ((e1 - e0) * (d - d0)) / (d1 - d0) : e0);
  }
  const tief = Math.min(...roh), spanne = Math.max(Math.max(...roh) - tief, STRECKE_HOEHE_VOLL);
  return roh.map((e) => Math.round(((e - tief) / spanne) * 100) / 100);
}

/** Vereinfacht eine Linie (Ramer-Douglas-Peucker): Es bleiben die Punkte, die die Form tragen. */
function vereinfache(P: [number, number][], eps: number): number[] {
  const bleibt = new Uint8Array(P.length);
  bleibt[0] = bleibt[P.length - 1] = 1;
  const stapel: [number, number][] = [[0, P.length - 1]];
  while (stapel.length) {
    const [a, b] = stapel.pop() as [number, number];
    const [ax, ay] = P[a], [bx, by] = P[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    let weit = -1, wo = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (P[i][0] - ax) - dx * (P[i][1] - ay)) / L;
      if (d > weit) {
        weit = d;
        wo = i;
      }
    }
    if (wo > 0 && weit > eps) {
      bleibt[wo] = 1;
      stapel.push([a, wo], [wo, b]);
    }
  }
  const out: number[] = [];
  bleibt.forEach((v, i) => v && out.push(i));
  return out;
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** Macht aus einer GPX-Datei die Strecke am Schluss eines Einblicks. `bilder`: so viele Stellen für Fotos. */
export function gpxZuStrecke(text: string, bilder: number): Track | { fehler: string } {
  const P = gpxPunkte(text);
  if (P.length < 2) return { fehler: "In dieser Datei steht keine Strecke. Bei Strava: Aktivität öffnen, «GPX exportieren»." };
  // Die ganze Länge zählt, gezeigt wird die Linie ohne Anfang und Ende.
  const bis: number[] = [0];
  for (let i = 1; i < P.length; i++) bis.push(bis[i - 1] + meter(P[i - 1], P[i]));
  const ganz = bis[bis.length - 1];
  if (ganz < 100) return { fehler: "Diese Strecke ist kürzer als 100 m." };
  const weg = Math.min(STRECKE_WEG_M, ganz * 0.1);
  let von = bis.findIndex((d) => d >= weg), zu = P.length - 1;
  while (zu > von && ganz - bis[zu] < weg) zu--;
  if (zu - von < 1) {
    von = 0;
    zu = P.length - 1;
  }
  const teil = P.slice(von, zu + 1);

  // Flach gelegt (bei so kurzen Wegen genau genug) und ins Feld gesetzt: Norden oben, Seitenverhältnis bleibt.
  const lat0 = (teil.reduce((s, p) => s + p.lat, 0) / teil.length) * (Math.PI / 180);
  const flach = teil.map((p): [number, number] => [p.lon * Math.cos(lat0), -p.lat]);
  const xs = flach.map((p) => p[0]), ys = flach.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1e-9, h = Math.max(...ys) - y0 || 1e-9;
  const k = Math.min(STRECKE_FELD.b / w, STRECKE_FELD.h / h);
  const rx = (STRECKE_FELD.b - w * k) / 2, ry = (STRECKE_FELD.h - h * k) / 2;
  const feld = flach.map(([x, y]): [number, number] => [(rx + (x - x0) * k) / STRECKE_FELD.b, (ry + (y - y0) * k) / STRECKE_FELD.h]);

  // Auf höchstens 200 Punkte: zuerst fein, dann gröber, bis es passt.
  let eps = 0.0008, idx = vereinfache(feld, eps);
  while (idx.length > STRECKE_PUNKTE) {
    eps *= 1.6;
    idx = vereinfache(feld, eps);
  }
  const points = idx.map((i): [number, number] => [r3(feld[i][0]), r3(feld[i][1])]);

  // Die Bilder gleichmässig entlang der Linie: Wo ein Foto entstand, steht nicht in der Datei.
  const n = Math.max(0, Math.min(STRECKE_PINS, Math.floor(bilder)));
  const lang = idx.map((i) => bis[von + i] - bis[von]), gesamt = lang[lang.length - 1] || 1;
  const pins: number[] = [];
  for (let j = 0; j < n; j++) {
    const ziel = ((j + 0.5) / n) * gesamt;
    let best = 0;
    for (let i = 0; i < lang.length; i++) if (Math.abs(lang[i] - ziel) < Math.abs(lang[best] - ziel)) best = i;
    pins.push(best);
  }

  const t0 = P.find((p) => p.zeit !== undefined)?.zeit, t1 = [...P].reverse().find((p) => p.zeit !== undefined)?.zeit;
  const minutes = t0 !== undefined && t1 !== undefined && t1 > t0 ? Math.round((t1 - t0) / 60000) : 0;
  const hoehen = hoehenProfil(teil, bis.slice(von, zu + 1));
  return { km: Math.round(ganz / 100) / 10, up: hinauf(P), minutes, points, pins, ...(hoehen ? { hoehen } : {}) };
}
