// Die Beispiel-Welt des Prototyps: erfundene Menschen und Treffen rund um Chur,
// so wie sie in den gezeichneten Bildschirmen der Hefte vorkommen.
// Alle Zeiten werden beim Start relativ zu «jetzt» berechnet, damit immer etwas ansteht.
// Die Fotos und Videos sind von Wikimedia Commons (siehe media-credits.json).
// Sie zeigen nicht die erfundenen Menschen und oft nicht den genannten Ort.
// Mit Server ist die Welt die gemeinsame Beispiel-Welt (supabase/beispielwelt.json): Ihre Fotos stehen in beispiel-credits.json.

import type { Comment, Id, LineForm, Media, Meetup, Reel, Story, Track, User, World } from "../domain/types";
import { HOUR, MIN, addDays, atTime } from "../domain/time";
import rawBeispiel from "./beispiel-credits.json";
import rawCredits from "./media-credits.json";

export interface Credit {
  id: string;
  file: string;
  poster?: string;
  kind: "video" | "photo";
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  changes: string;
  place: string;
  seen: string;
}

const EIGENE = rawCredits as unknown as Credit[];
/** Mit Server zeigt die App die gemeinsame Beispiel-Welt, ohne ihn die Welt aus dieser Datei. */
export const MIT_SERVER = !!import.meta.env.VITE_SUPABASE_URL;
/** Diese zwei Bilder stehen auch mit Server ein, wenn sonst keines da ist. */
const IMMER = new Set(["r02", "r09"]);
/** Was unter «Bildnachweise» steht: die Bilder der Welt, die die App gerade zeigt. */
/** Die freien Alltagsbilder beim Einladen (Skatepark, Café, Konzert …): Sie stammen aus den Beispielbildern. */
export const ALLTAG = new Set(["b098", "b013", "b142", "b087", "b057", "b055", "b140", "b071", "b102", "b143", "b041", "b079", "b056"]);
export const CREDITS: Credit[] = MIT_SERVER
  ? [...(rawBeispiel as unknown as Credit[]), ...EIGENE.filter((c) => IMMER.has(c.id))]
  : [...EIGENE, ...(rawBeispiel as unknown as Credit[]).filter((c) => ALLTAG.has(c.id))];
const CREDIT_BY_ID = new Map(EIGENE.map((c) => [c.id, c]));

/** Foto oder Video aus den mitgelieferten Dateien. */
export function media(id: string): Media {
  const c = CREDIT_BY_ID.get(id);
  if (!c) throw new Error(`Bildnachweis fehlt: ${id}`);
  return c.kind === "video" ? { kind: "video", url: c.file, poster: c.poster, credit: c.id } : { kind: "photo", url: c.file, credit: c.id };
}

/** Das Standbild eines Videos als Foto, für Kacheln und Kopfbilder. */
export function still(id: string): Media {
  const c = CREDIT_BY_ID.get(id);
  if (!c) throw new Error(`Bildnachweis fehlt: ${id}`);
  return { kind: "photo", url: c.poster ?? c.file, credit: c.id };
}

// ---------- Menschen ----------

const person = (id: Id, name: string, region: string, followers: number, photo: string, about?: string): User => ({ id, name, region, followers, photo: still(photo), about });

const PEOPLE: User[] = [
  person("u_nina", "Nina Caduff", "Lenzerheide", 240, "r10", "fährt Velo und Langlauf"),
  person("u_luca", "Luca Baselgia", "Chur", 62, "r09"),
  person("u_andri", "Andri Camenisch", "Trin", 118, "r13-1", "geht auf Touren"),
  person("u_mirjam", "Mirjam Tuor", "Chur", 44, "r08", "lädt zum Spielabend"),
  person("u_ladina", "Ladina Derungs", "Chur", 812, "p03", "leitet die Frühschicht"),
  person("u_flurin", "Flurin Bezzola", "Domat/Ems", 36, "r05", "schraubt und spielt Gitarre"),
  person("u_mara", "Mara Riedi", "Chur", 28, "p01"),
  person("u_gian", "Gian Deplazes", "Ilanz", 71, "r17", "paddelt auf dem Vorderrhein"),
  person("u_seraina", "Seraina Cavegn", "Ilanz", 57, "r04-2", "kocht nach Rezepten der Nona"),
  person("u_curdin", "Curdin Arpagaus", "Thusis", 48, "r12", "töpfert in der alten Schreinerei"),
];

// ---------- Treffen ----------

interface M {
  id: Id;
  title: string;
  short?: string;
  group: string;
  host: Id;
  start: Date;
  min: number;
  place: string;
  region: string;
  facts: string;
  cap: number;
  with: Id[];
  missed?: Id[];
  cover: string;
  form: LineForm;
  after?: string;
  way?: Meetup["way"];
}

const meetup = (m: M): Meetup => ({
  id: m.id,
  title: m.title,
  short: m.short ?? m.title.split(" ")[0],
  group: m.group,
  hostId: m.host,
  start: m.start.toISOString(),
  durationMin: m.min,
  place: m.place,
  region: m.region,
  facts: m.facts,
  capacity: m.cap,
  attendeeIds: m.with,
  missedIds: m.missed,
  cover: still(m.cover),
  form: m.form,
  after: m.after,
  way: m.way,
});

/** Der letzte 18. Juli: der Tag der Hütte. */
function lastJuly18(now: Date): Date {
  const y = now.getMonth() > 6 || (now.getMonth() === 6 && now.getDate() > 18) ? now.getFullYear() : now.getFullYear() - 1;
  return new Date(y, 6, 18, 7, 0);
}

function meetups(now: Date): Meetup[] {
  const day = (n: number, h: number, m = 0) => atTime(addDays(now, n), h, m);
  const huette = lastJuly18(now);
  return [
    // Was ansteht
    { id: "m_boulder", title: "Bouldern nach Feierabend", short: "Bouldern", group: "Klettern · Halle", host: "u_andri", start: day(0, 18, 30), min: 120, place: "Kletterhalle, Chur", region: "Chur", facts: "2 Stunden · alle Stufen · Eintritt 18 Franken", cap: 6, with: ["u_andri", "u_luca"], cover: "r07", form: "d" as const },
    { id: "m_jass", title: "Jass im Arcas", short: "Jass", group: "Spiele · Arcas", host: "u_seraina", start: day(0, 20, 0), min: 120, place: "Arcas, Chur", region: "Chur", facts: "2 Stunden · Schieber · ohne Einsatz", cap: 4, with: ["u_seraina", "u_mara", "u_gian"], cover: "r11", form: "d" as const },
    { id: "m_velo", title: "Velo-Werkstatt", short: "Velo-Werkstatt", group: "Velo · Offene Werkstatt", host: "u_flurin", start: day(1, 18, 0), min: 120, place: "Werkstatt am Bahnhof, Domat/Ems", region: "Domat/Ems", facts: "2 Stunden · eigenes Velo mitbringen · gratis", cap: 5, with: ["u_flurin"], cover: "r06", form: "h" as const },
    { id: "m_spiel", title: "Spielabend", short: "Spielabend", group: "Spiele · Bei Mirjam", host: "u_mirjam", start: day(1, 19, 30), min: 180, place: "Bei Mirjam, Chur", region: "Chur", facts: "3 Stunden · bring ein Spiel mit · gratis", cap: 6, with: ["u_mirjam", "u_andri", "u_mara"], cover: "r08", form: "d" as const },
    { id: "m_lauf", title: "Mondscheinlauf", short: "Mondscheinlauf", group: "Laufen · Rossboden", host: "u_nina", start: day(1, 20, 15), min: 50, place: "Rossboden, Chur", region: "Chur", facts: "50 Minuten · so, dass alle reden können · Stirnlampe", cap: 9, with: ["u_nina", "u_luca", "u_gian"], cover: "r09", form: "w" as const },
    { id: "m_ski", title: "Skitour Dreibündenstein", short: "Skitour", group: "Schnee · Frühschicht", host: "u_ladina", start: day(2, 6, 42), min: 240, place: "Talstation Brambrüesch", region: "Chur", facts: "4 Stunden · 780 Höhenmeter · Bus 06:18", cap: 6, with: ["u_ladina", "u_nina", "u_luca", "u_andri"], cover: "r02", form: "ski" as const, way: { line: "Bus 10", from: "Domat/Ems, Unterdorf", to: "Brambrüeschbahn", wait: 35 } },
    { id: "m_capuns", title: "Capuns kochen", short: "Capuns", group: "Kochen · Nonas Küche", host: "u_seraina", start: day(4, 18, 30), min: 180, place: "Bei Seraina, Ilanz", region: "Ilanz", facts: "3 Stunden · wir essen zusammen · 12 Franken", cap: 6, with: ["u_seraina", "u_mirjam"], cover: "r04-2", form: "d" as const },
    { id: "m_foto", title: "Altstadt im Abendlicht", short: "Fotorunde", group: "Foto · Altstadt", host: "u_gian", start: day(5, 17, 30), min: 90, place: "Arcas, Chur", region: "Chur", facts: "90 Minuten · jede Kamera · gratis", cap: 6, with: ["u_gian", "u_curdin"], cover: "p01", form: "h" as const },
    { id: "m_probe", title: "Offene Probe", short: "Probe", group: "Musik · Keller", host: "u_flurin", start: day(5, 19, 30), min: 120, place: "Proberaum, Domat/Ems", region: "Domat/Ems", facts: "2 Stunden · drei Akkorde genügen · gratis", cap: 8, with: ["u_flurin", "u_curdin", "u_mara"], cover: "r05", form: "w" as const },
    { id: "m_ton", title: "Töpfern am Abend", short: "Töpfern", group: "Handwerk · Offene Werkstatt", host: "u_mirjam", start: day(6, 19, 0), min: 120, place: "Werkstatt, Thusis", region: "Thusis", facts: "2 Stunden · ohne Vorkenntnis · 8 Franken", cap: 6, with: ["u_mirjam", "u_seraina", "u_nina"], cover: "r12", form: "d" as const },
    // Was war: jedes ein Gipfel in «Ich», das verpasste ein Tal
    { id: "p_schlitteln", title: "Schlitteln Brambrüesch", group: "Schnee · Frühschicht", host: "u_ladina", start: day(-290, 14, 0), min: 150, place: "Bergstation Brambrüesch", region: "Chur", facts: "", cap: 8, with: ["u_ladina", "u_gian", "u_mara"], cover: "r02", form: "g" as const },
    { id: "p_lauf", title: "Mondscheinlauf", group: "Laufen · Rossboden", host: "u_nina", start: day(-250, 20, 15), min: 50, place: "Rossboden, Chur", region: "Chur", facts: "", cap: 9, with: ["u_nina", "u_luca"], cover: "r09", form: "w" as const },
    { id: "p_boulder", title: "Bouldern nach Feierabend", group: "Klettern · Halle", host: "u_andri", start: day(-200, 18, 30), min: 120, place: "Kletterhalle, Chur", region: "Chur", facts: "", cap: 6, with: ["u_andri", "u_luca"], cover: "r07", form: "d" as const },
    { id: "p_heidsee", title: "Velo zum Heidsee", group: "Velo · Lenzerheide", host: "u_nina", start: day(-165, 9, 0), min: 240, place: "Bahnhof Chur", region: "Chur", facts: "", cap: 6, with: ["u_nina", "u_flurin"], cover: "r10", form: "g" as const },
    { id: "m_huette", title: "Zur Hütte", short: "Hütte", group: "Berg · Zur Hütte", host: "u_andri", start: huette, min: 420, place: "Bahnhof Pontresina", region: "Engadin", facts: "", cap: 4, with: ["u_nina", "u_luca", "u_andri"], cover: "r13-1", form: "g" as const, after: "Zurück von der Hütte" },
    { id: "p_capuns", title: "Capuns kochen", group: "Kochen · Nonas Küche", host: "u_seraina", start: day(-70, 18, 30), min: 180, place: "Bei Seraina, Ilanz", region: "Ilanz", facts: "", cap: 6, with: ["u_seraina", "u_mirjam"], cover: "r04-2", form: "d" as const },
    { id: "p_jass", title: "Jass im Arcas", group: "Spiele · Arcas", host: "u_seraina", start: day(-30, 20, 0), min: 120, place: "Arcas, Chur", region: "Chur", facts: "", cap: 4, with: ["u_seraina", "u_mara", "u_gian"], cover: "r11", form: "d" as const },
    { id: "p_spiel", title: "Spielabend", group: "Spiele · Bei Mirjam", host: "u_mirjam", start: day(-1, 19, 30), min: 180, place: "Bei Mirjam, Chur", region: "Chur", facts: "", cap: 6, with: ["u_mirjam", "u_andri", "u_mara"], cover: "r08", form: "d" as const },
  ].map(meetup);
}

// ---------- Reels ----------

// Die Spur ist ein Entwurf, keine echte Aufzeichnung: hin über Kehren, zurück auf dem anderen Weg.
const SPUR_HUETTE: [number, number][] = [[.10, .94], [.15, .87], [.19, .80], [.27, .76], [.32, .68], [.38, .62], [.45, .58], [.55, .54], [.43, .49], [.56, .44], [.44, .39], [.58, .34],
  [.47, .29], [.60, .24], [.66, .18], [.74, .13], [.82, .08], [.88, .17], [.90, .29], [.85, .40], [.78, .50], [.70, .59], [.61, .66], [.49, .72], [.37, .80], [.24, .87], [.13, .93]];
const SPUR_SKI: [number, number][] = [[.16, .92], [.24, .84], [.20, .76], [.30, .70], [.26, .62], [.37, .56], [.33, .48], [.45, .42], [.41, .34], [.53, .28], [.50, .21], [.62, .15], [.70, .09],
  [.76, .16], [.72, .26], [.80, .35], [.74, .46], [.82, .55], [.73, .64], [.62, .72], [.50, .79], [.36, .86], [.22, .91]];

// Das Höhenprofil der Beispiele folgt der Zeichnung: oben im Feld ist oben am Berg. Auch das ist ein Entwurf.
function profilAusLinie(points: [number, number][]): number[] {
  const bis = [0];
  for (let i = 1; i < points.length; i++) bis.push(bis[i - 1] + Math.hypot((points[i][0] - points[i - 1][0]) * 256, (points[i][1] - points[i - 1][1]) * 400));
  const ys = points.map((p) => p[1]), tief = Math.max(...ys), hoch = Math.min(...ys), lang = bis[bis.length - 1];
  return Array.from({ length: 48 }, (_, k) => {
    const d = (k / 47) * lang;
    let j = 0;
    while (j < points.length - 2 && bis[j + 1] < d) j++;
    const f = bis[j + 1] > bis[j] ? (d - bis[j]) / (bis[j + 1] - bis[j]) : 0;
    const y = ys[j] + (ys[j + 1] - ys[j]) * f;
    return Math.round(((tief - y) / (tief - hoch)) * 100) / 100;
  });
}
const track = (km: number, up: number, minutes: number, points: [number, number][], pins: number[]): Track => ({ km, up, minutes, points, pins, hoehen: profilAusLinie(points) });

function reels(now: Date): Reel[] {
  const ago = (h: number) => new Date(now.getTime() - h * HOUR).toISOString();
  return [
    {
      id: "r_huette", authorId: "u_andri", slides: [media("r13-1"), media("r13-2"), media("r13-3")], caption: "Um sieben los, um zehn Kaffee oben.", takenAt: ago(5), meetupId: "m_huette",
      track: track(11.4, 860, 250, SPUR_HUETTE, [4, 10, 16]),
      // Das Beispiel aus dem Heft: die Hütte im Kreis, der Weg als Linie, ein Wort.
      parts: [[], [], [
        { kind: "kreis", at: 0, x: 240, y: 524, r: 80, wide: 1.6 },
        { kind: "linie", at: 0, a: [120, 340], m: [103, 418], b: [112, 490] },
        { kind: "wort", at: 0, x: 24, y: 644, text: "Kaffee um zehn.", align: "links" },
      ]],
    },
    { id: "r_ski", authorId: "u_ladina", slides: [media("r02")], caption: "Erste Spur, noch vor der Sonne.", takenAt: ago(9), meetupId: "p_schlitteln", track: track(9.2, 780, 220, SPUR_SKI, [11]) },
    { id: "r_trail", authorId: "u_nina", slides: [media("r06")], caption: "Trail acht, zweimal hintereinander.", takenAt: ago(14) },
    { id: "r_capuns", authorId: "u_seraina", slides: [media("r04-1"), media("r04-2"), media("r04-3")], caption: "Capuns nach dem Rezept der Nona.", takenAt: ago(20) },
    { id: "r_lauf", authorId: "u_luca", slides: [media("r09")], caption: "Sieben Kilometer vor dem Znacht.", takenAt: ago(26) },
    { id: "r_ton", authorId: "u_curdin", slides: [media("r12")], caption: "Die erste Schale, die stehen bleibt.", takenAt: ago(31) },
    { id: "r_rhein", authorId: "u_gian", slides: [media("r17"), media("p02")], caption: "Ruinaulta bei wenig Wasser.", takenAt: ago(44) },
    { id: "r_spiel", authorId: "u_mirjam", slides: [media("r08")], caption: "Burgund, dritte Runde.", takenAt: ago(50) },
    { id: "r_probe", authorId: "u_flurin", slides: [media("r05")], caption: "Drei Akkorde, vier Leute.", takenAt: ago(58) },
    { id: "r_heidsee", authorId: "u_nina", slides: [media("r10")], caption: "Heidsee, kurz nach acht.", takenAt: ago(70) },
  ];
}

// ---------- Stories: was heute war, 24 Stunden lang ----------

function stories(now: Date): Story[] {
  const ago = (h: number) => new Date(now.getTime() - h * HOUR).toISOString();
  return [
    { id: "s_kajak", authorId: "u_gian", media: media("r01"), at: ago(2) },
    { id: "s_setzling", authorId: "u_seraina", media: media("r16"), at: ago(3), meetupId: "m_capuns", parts: [{ kind: "wort", at: 0, x: 24, y: 644, text: "Mangold für die Capuns.", align: "links" }] },
    { id: "s_pass", authorId: "u_flurin", media: media("r14"), at: ago(7) },
    { id: "s_porsche", authorId: "u_flurin", media: media("r03"), at: ago(5), parts: [{ kind: "kreis", at: 0, x: 196, y: 470, r: 78, wide: 1.5 }] },
    { id: "s_beach", authorId: "u_luca", media: media("r15"), at: ago(11) },
  ];
}

function comments(now: Date): Comment[] {
  const ago = (min: number) => new Date(now.getTime() - min * MIN).toISOString();
  const c = (id: Id, reelId: Id, fromId: Id, min: number, text: string, extra: Partial<Comment> = {}): Comment => ({ id, reelId, fromId, text, at: ago(min), ...extra });
  return [
    c("c1", "r_huette", "u_nina", 125, "Die Kehren unter dem Fels. So schön."),
    c("c2", "r_huette", "u_luca", 62, "", { loop: media("r06") }),
    c("c3", "r_huette", "u_ladina", 40, "Nächstes Mal komm ich mit."),
    c("c4", "r_huette", "u_andri", 12, "Samstag früh Skitour. Zwei Plätze frei.", { meetupId: "m_ski" }),
    c("c5", "r_capuns", "u_mirjam", 300, "Ich bringe den Mangold."),
    c("c6", "r_capuns", "u_seraina", 280, "Am Dienstag kochen wir wieder.", { meetupId: "m_capuns" }),
    c("c7", "r_spiel", "u_andri", 900, "Revanche am nächsten Spielabend."),
  ];
}

export function buildSeed(now: Date): World {
  const users: Record<Id, User> = {};
  for (const u of PEOPLE) users[u.id] = u;
  const ms: Record<Id, Meetup> = {};
  for (const m of meetups(now)) ms[m.id] = m;
  // Die Beispiel-Welt gehört den Beispiel-Leuten. Wer ein Konto erstellt, beginnt leer: keine fremden Treffen, kein fremdes Blatt im Notizbuch.
  return { users, meetups: ms, reels: reels(now), stories: stories(now), comments: comments(now), pages: [] };
}
