// Farben für Treffen. Auf Wunsch (Dezember 2026): «Nimm nicht zu viele verschiedene Farben für die App.»
// Statt acht Farben je Art und zehn Zweitfarben gibt es nur noch drei, und jede heisst etwas:
// Gletscher (draussen), Kupfer (drinnen, warmes Licht), Petrol (sonst). Rot bleibt «du» und der wichtigste Knopf.
// Alle drei tragen weisse Schrift mit mindestens 5:1. In hell und dunkel gleich.

import type { Meetup } from "../domain/types";
import type { User } from "../domain/types";
import { AB, WHITE, bildnis, breite, esc, hash, istDunkel, kuerzen, rng, stillOf, umbruch, yAt as yAtKamm } from "./z";

export interface ArtFarbe {
  bg: string;
  fg: string;
  /** Die Schrift in zweiter Reihe: etwas leiser als fg */
  fg2: string;
  name: string;
}

/** Draussen: Gletscher. Drinnen: Kupfer wie Licht hinter Fenstern. Sonst: Petrol. */
// Runde 45 (simuliert): «alles gleich dunkel, nichts springt heraus», «wie ein Spa-Hotel». Dieselben drei Farben, aber satter.
export const GLETSCHER = "#0A7C86", KUPFER = "#B8461B", PETROL = "#1F5F8B";
const DRAUSSEN_F = { bg: GLETSCHER, fg: WHITE, fg2: "#E6F6F6" }, DRINNEN_F = { bg: KUPFER, fg: WHITE, fg2: "#FBEBDF" };
const F = {
  schnee: { ...DRAUSSEN_F, name: "Schnee" },
  sport: { ...DRAUSSEN_F, name: "Sport" },
  wasser: { ...DRAUSSEN_F, name: "Wasser" },
  musik: { ...DRINNEN_F, name: "Musik" },
  spiel: { ...DRINNEN_F, name: "Spiele" },
  essen: { ...DRINNEN_F, name: "Essen" },
  kreativ: { ...DRINNEN_F, name: "Kreativ" },
  sonst: { bg: PETROL, fg: WHITE, fg2: "#E4EEF6", name: "Treffen" },
} satisfies Record<string, ArtFarbe>;

const ARTEN: [keyof typeof F, RegExp][] = [
  ["schnee", /schnee|ski|snowboard|schlitt|eis|freeride|lawine/],
  ["wasser", /wasser|schwimm|baden|paddel|kanu|see\b|aare|rhein/],
  ["musik", /musik|tanz|jam|singen|beats|gitarre|band|hip-hop|klavier/],
  ["spiel", /spiel|gamen|gaming|anime|mario|fifa|jass|programm|code/],
  ["essen", /essen|koch|back|kaffee|fondue|zmorge|latte|pizza|grill/],
  ["kreativ", /foto|zeichn|töpfer|werkstatt|kleider|vintage|lesen|bücher|lernen|basteln|nähen/],
  ["sport", /lauf|renn|kart|kletter|boulder|fussball|kick|basket|skat|velo|bike|biken|töff|pumptrack|pingpong|unihockey|volley|yoga|wander|hinauf|draussen|hund|sport|tour/],
];

/** «Stimmt», «erledigt»: dasselbe Grün wie Sport, mit weissem Haken darauf. */
export const GRUEN = F.sport.bg;

/** Die Farbe eines Treffens nach seiner Art: zuerst die Rubrik («Schnee · …»), dann der Titel. */
export function artFarbe(m: Pick<Meetup, "group" | "title" | "short">): ArtFarbe {
  const f = artNach(m);
  // Was in einer Halle, einem Café oder Keller läuft, steht als Haus da und trägt darum das Kupfer von drinnen.
  return f.bg !== KUPFER && DRINNEN_ORT.test(m.title) ? { ...f, ...DRINNEN_F } : f;
}
function artNach(m: Pick<Meetup, "group" | "title" | "short">): ArtFarbe {
  const quelle = `${m.group.split(" · ")[0]} ${m.short}`.toLowerCase();
  for (const [k, re] of ARTEN) if (re.test(quelle)) return F[k];
  const titel = m.title.toLowerCase();
  for (const [k, re] of ARTEN) if (re.test(titel)) return F[k];
  return F.sonst;
}

/** Unten läuft jeder Berg in die Nacht aus; wie tief, kommt aus dem Titel. So bleibt jeder Berg etwas anders,
 *  ohne eine zweite Farbe. */
const NACHT_GRUND = "#071319";
const tiefe = (m: Pick<Meetup, "title">, basis: number) => basis - (hash(m.title.trim().toLowerCase()) % 4) * 0.05;
/**
 * Runde 22 (simuliert): «Pingpong sieht gleich aus wie autorennen», «alle Berge grün». Jeder Berg läuft jetzt schräg
 * von der Farbe seiner Art in eine zweite Farbe aus seinem Titel, unten etwas dunkler. Die Art bleibt oben erkennbar,
 * und kein Treffen sieht aus wie das nächste. Gibt die Verlauf-Definition zurück; gefüllt wird mit url(#id).
 */
export function bergVerlauf(m: Pick<Meetup, "group" | "title" | "short">, id: string, x1: number, y1: number, x2: number, y2: number, tief = 0.8): string {
  const f = artFarbe(m), unten = AB.misch(f.bg, tiefe(m, tief), NACHT_GRUND);
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0.05" stop-color="${f.bg}"/><stop offset="0.5" stop-color="${AB.misch(f.bg, 0.92, NACHT_GRUND)}"/><stop offset="1" stop-color="${unten}"/></linearGradient></defs>`;
}

/**
 * Runde 24 (simuliert): «Die Bögen sehen aus wie Grabsteine», «wie Torbögen oder Kirchenfenster», «mehr wie echte Berge».
 * Ein Berg ist jetzt ein Kamm: ein Hauptgipfel, zwei oder drei Nebengipfel und Sättel dazwischen, alles aus seiner
 * Kennung, also bei jedem Treffen anders und bei jedem Öffnen gleich. Draussen kantig wie Fels, drinnen weich wie
 * Hügel. Unten bleibt ein breiter Sockel, damit Zeit und Titel Platz haben. Offener Pfad von links unten nach rechts unten.
 */
export function kamm(cx: number, hw: number, boden: number, h: number, seed: string, o: { weich?: boolean; schief?: number; sockel?: number } = {}): string {
  const r = rng(hash(seed)), weich = !!o.weich, a = o.schief ?? (r() - 0.5) * 0.3, sockel = o.sockel ?? 0.46;
  const gipfel = [{ c: a, s: 1, w: weich ? 0.7 : 1.02 }];
  const n = weich ? 2 : 2 + Math.floor(r() * 2);
  for (let k = 0; k < n; k++) {
    const seite = k % 2 ? 1 : -1, c = a + seite * (weich ? 0.5 + r() * 0.16 : 0.32 + r() * 0.36);
    gipfel.push({ c, s: (weich ? 0.66 : 0.55) + r() * (weich ? 0.16 : 0.24), w: weich ? 0.42 + r() * 0.1 : 0.3 + r() * 0.18 });
  }
  const N = weich ? 40 : 30, pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = -1 + (2 * i) / N;
    let f = sockel * (1 - Math.abs(u) ** 5);
    for (const g of gipfel) {
      const t = 1 - Math.abs(u - g.c) / g.w;
      if (t > 0) f = Math.max(f, weich ? g.s * Math.sin((t * Math.PI) / 2) ** 1.25 : g.s * t ** 1.06);
    }
    f *= 1 - Math.abs(u) ** 4;
    if (!weich && i > 0 && i < N) f += (r() - 0.5) * 0.035 * f;
    pts.push([cx + u * hw, boden - f * h]);
  }
  const p = (v: [number, number]) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`;
  if (!weich) return "M" + pts.map(p).join("L");
  let d = `M${p(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${p([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${p([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${p(p2)}`;
  }
  return d;
}
/**
 * Ein Mass für alle Treffen (Wunsch Dezember 2026: «nichts harmonisch, viele Köche verderben den Brei»).
 * Jedes Treffen ist eine Kachel mit senkrechten Seiten; oben eine Kappe, immer gleich hoch und im gleichen Winkel:
 * draussen eine Bergkappe aus Fels (ein Gipfel, ein, zwei kleine daneben), drinnen das Pultdach (siehe hausForm).
 * Wie viele kommen, zeigt die Höhe der Kachel, nicht die Steilheit. So gibt es keine Nadeln und keine Ausreisser.
 */
export const kappeVon = (hw: number, h: number): number => Math.min(h * 0.45, hw * 0.6);
export function turm(cx: number, hw: number, boden: number, h: number, seed: string, kappeFest?: number): string {
  const r = rng(hash("turm" + seed)), kappe = kappeFest ?? kappeVon(hw, h), schulter = boden - h + kappe, a = (r() - 0.5) * 0.36;
  const neben = [{ c: a + (r() < 0.5 ? -1 : 1) * (0.42 + r() * 0.2), s: 0.42 + r() * 0.18, w: 0.36 }];
  const N = 28, pts: [number, number][] = [[cx - hw, boden]];
  for (let i = 0; i <= N; i++) {
    const u = -1 + (2 * i) / N;
    let f = Math.max(0, 1 - Math.abs(u - a) / 1.05);
    for (const g of neben) f = Math.max(f, g.s * Math.max(0, 1 - Math.abs(u - g.c) / g.w));
    if (i > 0 && i < N) f += (r() - 0.5) * 0.05;
    pts.push([cx + u * hw, schulter - Math.max(0, f) * kappe]);
  }
  pts.push([cx + hw, boden]);
  return "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
}
/** Was drinnen läuft (Spiele, Essen, Musik, Kreatives), steht als Haus; was draussen läuft, als Fels. */
const DRINNEN = new Set(["Spiele", "Essen", "Musik", "Kreativ"]);
/** Runde 32 (simuliert): «Skaten in der Halle als Berg?». Was im Titel eine Halle, ein Café, einen Keller nennt, ist auch drinnen. */
const DRINNEN_ORT = /(\bHalle\b|\bHallen|Café|Jugendhaus|Keller|Museum)/i;
export const drinnen = (m: Pick<Meetup, "group" | "title" | "short">): boolean => DRINNEN.has(artFarbe(m).name) || DRINNEN_ORT.test(m.title);
/** Wo jemand auf einem Kamm sitzt: auf dem Grat, aber nie tiefer als ein flacher Bogen um den Gipfel. So rutscht an
 *  einer steilen Flanke niemand den Berg hinunter, die Leute stehen dicht als Seilschaft oben. */
export function sitzY(d: string, x: number, top: number, schritt: number): number {
  return Math.min(yAtKamm(d, x), top + 9 * Math.abs(schritt));
}

/**
 * Runde 24/25 (simuliert): «Der grüne Berg klebt mitten über dem Foto wie aus Powerpoint», «grosses grünes Dreieck wie
 * aus einem Diagramm». Unter der Linie eines Treffens
 * liegt jetzt nur unten ein Schleier: unten die Farbe der Art und die zweite Farbe aus dem Titel. Das Foto atmet oben,
 * unten trägt der Berg die Farbe. Runde 31 (simuliert): «die weisse Linie wirkt wie ein Kabel». Gleich unter der Linie ist
 * der Berg jetzt schon getönt, wie Glas in der Farbe der Art. Senkrecht von y1 (oben) bis y2 (unten).
 */
export function bergSchleier(m: Pick<Meetup, "group" | "title" | "short">, id: string, y1: number, y2: number): string {
  const f = artFarbe(m);
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="${f.bg}" stop-opacity="0.46"/><stop offset="0.5" stop-color="${f.bg}" stop-opacity="0.34"/><stop offset="1" stop-color="${AB.misch(f.bg, tiefe(m, 0.8), NACHT_GRUND)}" stop-opacity="0.72"/></linearGradient></defs>`;
}

/** Ein abgerundetes Rechteck, glatt (keine Hand). */
export const feld = (x: number, y: number, w: number, h: number, r: number, fill: string, extra = ""): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${extra}/>`;

/** Eine kleine Marke («Beispiel», «14–17») als Kapsel. Gibt die Breite mit zurück. */
export function marke(x: number, y: number, wort: string, o: { bg: string; fg: string; opacity?: number }): { svg: string; b: number } {
  const b = Math.ceil(breite(wort, "klein", true) * 0.86) + 16;
  return {
    b,
    svg:
      feld(x, y, b, 22, 11, o.bg, o.opacity != null ? ` fill-opacity="${o.opacity}"` : "") +
      `<text x="${x + b / 2}" y="${y + 15.5}" font-size="12" font-weight="700" fill="${o.fg}" text-anchor="middle" font-family="Inter, sans-serif">${esc(wort)}</text>`,
  };
}

/** Bis zu vier Menschen als Stapel: jeder mit Ring in der Farbe darunter. */
export function stapel(leute: (User | undefined)[], x: number, y: number, r: number, ring: string): string {
  return leute
    .slice(0, 4)
    .map((u, i) => {
      const cx = x + r + i * (r * 1.35);
      return `<circle cx="${cx}" cy="${y}" r="${r + 2}" fill="${ring}"/>` + (bildnis(u, cx, y, r) || `<circle cx="${cx}" cy="${y}" r="${r}" fill="${WHITE}" fill-opacity="0.9"/>` + `<text x="${cx}" y="${y + 4}" font-size="${Math.round(r * 0.9)}" font-weight="800" fill="#1A1C20" text-anchor="middle" font-family="Inter, sans-serif">${esc((u?.name ?? "?").trim().charAt(0).toUpperCase())}</text>`);
    })
    .join("");
}

/**
 * Eine hohe Karte für die Reihe «Bald» auf Start: Foto oben, darunter gross wann, dann was.
 * Unten, wer schon kommt, und wie viele Plätze frei sind.
 */
export function hochKarte(
  m: Meetup,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { tag: string; zeit: string; leute: (User | undefined)[]; rechts: string; marken: string[]; dabei: boolean },
): string {
  const f = artFarbe(m), P = 8, FH = Math.round(h * 0.42);
  const zeilen = umbruch(m.title, "text", w - 32, true);
  const titel = zeilen.length <= 2 ? zeilen : [zeilen[0], kuerzen(zeilen.slice(1).join(" "), "text", w - 32, true)];
  let mx = x + P + 8;
  const marken = o.marken
    .map((wort) => {
      const k = marke(mx, y + P + 8, wort, { bg: "#0B0C0E", fg: WHITE, opacity: 0.55 });
      mx += k.b + 6;
      return k.svg;
    })
    .join("");
  const ty = y + FH + P + 26;
  return (
    feld(x, y, w, h, 26, f.bg) +
    AB.bild(stillOf(m.cover), x + P, y + P, w - 2 * P, FH, { r: 19, amp: 0, ecke: 0, seed: "hk" + m.id }) +
    marken +
    (o.dabei ? `<circle cx="${x + w - P - 18}" cy="${y + P + 18}" r="11" fill="${WHITE}"/><path d="M${x + w - P - 23} ${y + P + 18}l3.6 3.6 6.4-7" fill="none" stroke="${f.bg}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : "") +
    AB.t(x + 16, ty, o.tag, "klein", { fill: f.fg2, stark: true }) +
    AB.t(x + 16, ty + 32, o.zeit, "zahl", { fill: f.fg }) +
    titel.map((z, i) => AB.t(x + 16, ty + 58 + i * 19, z, "text", { fill: f.fg, stark: true })).join("") +
    stapel(o.leute, x + 14, y + h - 22, 10, f.bg) +
    AB.t(x + w - 16, y + h - 17, o.rechts, "klein", { fill: f.fg2, stark: true, anchor: "end" })
  );
}

/** Die Zeitkachel einer Zeile in der Woche: farbig nach Art, die Zeit gross darin. */
export function zeitKachel(m: Pick<Meetup, "group" | "title" | "short">, x: number, y: number, zeit: string, unter = ""): string {
  const f = artFarbe(m);
  // Runde 6 (simuliert): Die farbigen Kästen lasen sich wie Abfahrtszeiten. Jetzt ist jede Zeit ein kleiner Berg in der
  // Farbe ihrer Art, wie die Bergreihe auf «Start».
  const w = 64, h = 56;
  return (
    `<path d="M${x} ${y + h - 12}L${x} ${y + 22}C${x + w * 0.16} ${y + 18} ${x + w * 0.3} ${y + 2} ${x + w * 0.4} ${y}C${x + w * 0.5} ${y + 2} ${x + w * 0.58} ${y + 13} ${x + w * 0.68} ${y + 13}C${x + w * 0.76} ${y + 13} ${x + w * 0.8} ${y + 7} ${x + w * 0.86} ${y + 7}C${x + w * 0.93} ${y + 7} ${x + w * 0.97} ${y + 14} ${x + w} ${y + 17}L${x + w} ${y + h - 12}Q${x + w} ${y + h} ${x + w - 12} ${y + h}L${x + 12} ${y + h}Q${x} ${y + h} ${x} ${y + h - 12}Z" fill="${f.bg}"/>` +
    AB.t(x + 32, y + (unter ? 36 : 41), zeit, "titel", { fill: f.fg, anchor: "middle" }) +
    (unter ? AB.t(x + 32, y + 51, unter, "klein", { fill: f.fg2, anchor: "middle", stark: true }) : "")
  );
}

/** Die Schneegrenze: Darüber das Foto, darunter die Farbe der Art. */
type HausArt = "pult" | "flach" | "giebel";
/**
 * Runde 30 (simuliert und auf Wunsch): «überall Berge wirkt wie ein Gag». Was drinnen läuft, steht als Haus da.
 * Runde 31 (simuliert): «braucht ein richtiges Dach». Runde 32 (simuliert): «Ziegeldach und Kamin wirken wie ein
 * Bauernhof», «Giebel mit Fensterkreuz eher nach Kinderzeichnung», «lieber Glas und farbiges Licht».
 * Ein Haus ist jetzt ein Neubau: Pultdach (eine Seite höher) oder Flachdach mit Vorsprung und hellem Aufbau.
 * Unter der dunklen Dachplatte läuft ein Lichtband, die Front ist Glas mit feinen Sprossen (glasBis = Unterkante).
 * Der Umriss (für Foto und Sitzplätze) endet oben auf dem Dach.
 */
const LICHT = "#FFE2A8", PLATTE = "#1B1F2A";
function hausForm(cx: number, hw: number, boden: number, h: number, seed: string, art?: HausArt, glasBis?: number): { d: string; dach: string } {
  const r = rng(hash("haus" + seed)), wahl: HausArt = art ?? "giebel";
  const p: [number, number][] = [], L = cx - hw, R_ = cx + hw, ein = Math.min(6, hw * 0.08), t = Math.max(5, Math.min(9, h * 0.05));
  const f = (x: number) => x.toFixed(1);
  const schnee = (pts: [number, number][]) => `<path d="M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`;
  const band = (x0: number, y0: number, x1: number, y1: number) =>
    `<path d="M${f(x0)} ${f(y0 + 2)}L${f(x1)} ${f(y1 + 2)}" stroke="${LICHT}" stroke-width="9" stroke-opacity="0.16" stroke-linecap="round"/>` +
    `<path d="M${f(x0)} ${f(y0 + 1)}L${f(x1)} ${f(y1 + 1)}" stroke="${LICHT}" stroke-width="2"/>`;
  // Runde 36 (simuliert): «die Sprossen zerschneiden das Foto», «das Dach allein reicht». Das Foto bleibt randlos;
  // das Haus erkennt man an Dachplatte und Lichtband.
  void glasBis;
  if (wahl === "giebel") {
    // Runde 50 (simuliert): «die rechte Kachel sieht aus wie ein Brett», «die Drinnen-Kacheln als richtige moderne
    // Häuser». Ein steiles, schlichtes Satteldach ohne Kamin und ohne Fensterkreuz, darunter warmes Licht. Es ist so
    // hoch wie die Felskappe draussen (kappeVon): Berg und Haus enden beide in einer Spitze und passen nebeneinander.
    const top = boden - h, eW = top + kappeVon(hw, h), Lt = L - 5, Rt = R_ + 5;
    const yO = (x: number) => eW - (eW - top) * (1 - Math.abs(x - cx) / (cx - Lt));
    const tk = t * 1.25;
    p.push([L + ein, boden], [L + ein, yO(L + ein) + tk], [Lt, eW + tk], [Lt, eW], [cx, top], [Rt, eW], [Rt, eW + tk], [R_ - ein, yO(R_ - ein) + tk], [R_ - ein, boden]);
    const dach =
      `<path d="M${f(Lt)} ${f(eW)}L${f(cx)} ${f(top)}L${f(Rt)} ${f(eW)}L${f(Rt)} ${f(eW + tk)}L${f(cx)} ${f(top + tk * 1.3)}L${f(Lt)} ${f(eW + tk)}Z" fill="${PLATTE}" stroke-linejoin="round"/>` +
      band(L + ein + 2, yO(L + ein + 2) + tk, cx, top + tk * 1.3) + band(cx, top + tk * 1.3, R_ - ein - 2, yO(R_ - ein - 2) + tk) +
      schnee([[Lt + 1, eW - 0.5], [cx, top], [Rt - 1, eW - 0.5]]);
    return { d: "M" + p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L"), dach };
  }
  if (wahl === "pult") {
    // Runde 43 (simuliert): «das Pultdach ist nur ein schräger Strich, wirkt schief». Das Dach liegt jetzt fast flach.
    const links = r() < 0.5, hoch = boden - h + t, tief = hoch + Math.min(5, kappeVon(hw, h) - t);
    const Lt = L - (links ? 4 : 2), Rt = R_ + (links ? 2 : 4);
    const yU = (x: number) => (links ? hoch + ((tief - hoch) * (x - Lt)) / (Rt - Lt) : tief + ((hoch - tief) * (x - Lt)) / (Rt - Lt));
    p.push([L + ein, boden], [L + ein, yU(L + ein)], [Lt, yU(Lt)], [Lt, yU(Lt) - t], [Rt, yU(Rt) - t], [Rt, yU(Rt)], [R_ - ein, yU(R_ - ein)], [R_ - ein, boden]);
    const dach =
      `<path d="M${f(Lt)} ${f(yU(Lt))}L${f(Rt)} ${f(yU(Rt))}L${f(Rt)} ${f(yU(Rt) - t)}L${f(Lt)} ${f(yU(Lt) - t)}Z" fill="${PLATTE}"/>` +
      band(L + ein + 2, yU(L + ein + 2), R_ - ein - 2, yU(R_ - ein - 2)) +
      schnee([[Lt + 1, yU(Lt + 1) - t], [Rt - 1, yU(Rt - 1) - t]]);
    return { d: "M" + p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L"), dach };
  }
  const oben = boden - h * 0.86, aw = hw * (0.62 + r() * 0.18), rechts = r() < 0.5, ax = cx + (rechts ? 1 : -1) * hw * (0.2 + r() * 0.15);
  const a0 = ax - aw / 2, a1 = ax + aw / 2, at = boden - h, Lt = L - (rechts ? 3 : 12), Rt = R_ + (rechts ? 12 : 3);
  p.push([L + ein, boden], [L + ein, oben + t], [Lt, oben + t], [Lt, oben], [a0, oben], [a0, at], [a1, at], [a1, oben], [Rt, oben], [Rt, oben + t], [R_ - ein, oben + t], [R_ - ein, boden]);
  const dach =
    `<rect x="${f(a0)}" y="${f(at)}" width="${f(aw)}" height="${f(oben - at)}" fill="${PLATTE}"/>` +
    `<rect x="${f(a0 + 4)}" y="${f(at + (oben - at) * 0.34)}" width="${f(aw - 8)}" height="${f(Math.max(3, (oben - at) * 0.3))}" rx="1" fill="${LICHT}" opacity="0.9"/>` +
    `<rect x="${f(a0 - 2)}" y="${f(at - 3)}" width="${f(aw + 4)}" height="3" fill="${PLATTE}"/>` +
    `<rect x="${f(Lt)}" y="${f(oben)}" width="${f(Rt - Lt)}" height="${f(t)}" fill="${PLATTE}"/>` +
    band(L + ein + 2, oben + t, R_ - ein - 2, oben + t) +
    schnee([[Lt + 1, oben], [a0, oben]]) + schnee([[a1, oben], [Rt - 1, oben]]) + schnee([[a0 - 1, at - 3], [a1 + 1, at - 3]]);
  return { d: "M" + p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L"), dach };
}
export function haus(cx: number, hw: number, boden: number, h: number, seed: string, art?: HausArt): string {
  return hausForm(cx, hw, boden, h, seed, art).d;
}
/** Dachplatte, Lichtband und (mit glasBis) die Glasfront über dem Foto im Haus. Gehört zum selben Umriss wie haus(). */
export function hausDach(cx: number, hw: number, boden: number, h: number, seed: string, art?: HausArt, glasBis?: number): string {
  return hausForm(cx, hw, boden, h, seed, art, glasBis).dach;
}

/** Unter dem Fenster: die Hauswand mit einem geraden Sims statt der gewellten Schneegrenze. */
export function hausWand(cx: number, hw: number, boden: number, y: number): string {
  return `M${cx - hw - 2} ${y}H${cx + hw + 2}V${boden + 2}H${cx - hw - 2}Z`;
}

/** Eine Dachlinie über die ganze Breite (Treffen drinnen, gross): Häuser nebeneinander, das mittlere am höchsten. */
export function dachlinie(x0: number, x1: number, base: number, hh: number, seed: string): string {
  const r = rng(hash("dach" + seed)), p: [number, number][] = [[x0, base]];
  let x = x0;
  const mitte = (x0 + x1) / 2;
  while (x < x1) {
    const b = 34 + r() * 44, nah = 1 - Math.min(1, Math.abs(x + b / 2 - mitte) / ((x1 - x0) / 2)), hoch = hh * (0.28 + 0.62 * nah) * (0.75 + r() * 0.25);
    const art = r();
    if (art < 0.45) p.push([x, base - hoch * 0.62], [x + b / 2, base - hoch], [x + b, base - hoch * 0.62]);
    else if (art < 0.8) p.push([x, base - hoch], [x + b, base - hoch]);
    else p.push([x, base - hoch * 0.7], [x + b * 0.5, base - hoch], [x + b * 0.5, base - hoch * 0.7], [x + b, base - hoch]);
    x += b;
  }
  p.push([x, base]);
  return "M" + p.map(([a, y]) => `${a.toFixed(1)} ${y.toFixed(1)}`).join("L");
}

export function schneegrenze(cx: number, hw: number, boden: number, y: number): string {
  const x0 = cx - hw - 2, w = 2 * hw + 4;
  return `M${x0} ${y + 4}C${x0 + w * 0.22} ${y - 9} ${x0 + w * 0.4} ${y + 11} ${x0 + w * 0.58} ${y}S${x0 + w * 0.86} ${y - 8} ${x0 + w} ${y + 3}L${x0 + w} ${boden + 2}L${x0} ${boden + 2}Z`;
}

/**
 * Runde 14 (simuliert): «zwei Berge und viel Weiss», «Berge, die sich nach Tageszeit färben». Hinter jeder Bergreihe steht
 * der Himmel der Stunde: früh und nachts gletscherblau, tags blau, abends orange, nachts mit Sternen und Mond. Oben läuft er ins Blatt aus.
 */
const HIMMEL = {
  frueh: { hell: ["#BFD9DC", "#EAF4F4"], dunkel: ["#16303A", "#2A4A52"] },
  tag: { hell: ["#BFDCDF", "#EAF4F4"], dunkel: ["#132A32", "#22424A"] },
  abend: { hell: ["#E7B394", "#F6E3D3"], dunkel: ["#2A2220", "#5A3A28"] },
  nacht: { hell: ["#4F7A82", "#9DBDC2"], dunkel: ["#0C1A20", "#1C3A42"] },
} as const;
export function himmelZeit(stunde: number): keyof typeof HIMMEL {
  return stunde >= 5 && stunde < 9 ? "frueh" : stunde >= 9 && stunde < 17 ? "tag" : stunde >= 17 && stunde < 20 ? "abend" : "nacht";
}
/**
 * Runde 20 (simuliert): «so mutig wie die Strecke», «oben weiss wirkt wie eine Bank-App». Auf Start steht der Himmel
 * der Stunde als Kopf ganz oben, tief und satt in beiden Modi, damit weisse Schrift darauf gut lesbar bleibt.
 * Der Grund der Seite folgt weiter dem Gerät; nur dieser Kopf ist immer ein Himmel.
 */
// Runde 32 (simuliert): «weg vom lila Standard-Nachthimmel hin zu einer eigenen Farbe», «nicht alles in Lila».
// Alle Stunden in einer Familie: früh und nachts Gletscherblau, tags heller Petrol, abends unten Kupfer.
const HIMMEL_TIEF = {
  frueh: ["#0E3450", "#5CA6B8"],
  tag: ["#0F5878", "#7DC0D0"],
  // Runde 43 (simuliert): «das Orange am Horizont wirkt wie ein Filter, wie ein Fleck». Abends wird es unten nur heller.
  // Runde 44 (simuliert): «wie wenn immer Nacht wäre», «tagsüber hell und frisch». Tag und Abend sind heller und klarer.
  abend: ["#0E3350", "#4A92A8"],
  nacht: ["#0A1C2C", "#24566E"],
} as const;
// Runde 49 (simuliert, 100 Personas): «zu dunkel» war einer der vier häufigsten Befunde. Im hellen Modus des Geräts steht
// jetzt immer ein klarer Taghimmel (weisse Schrift darauf bleibt über 6:1); Abend und Nacht gibt es im dunklen Modus.
const HIMMEL_HELL = ["#13607E", "#7CC3CF"] as const;
function tiefFarben(stunde: number): readonly [string, string] {
  return istDunkel() ? HIMMEL_TIEF[himmelZeit(stunde)] : HIMMEL_HELL;
}
export function himmelTief(b: number, hoch: number, stunde: number, dichte = 1): string {
  const zeit = istDunkel() ? himmelZeit(stunde) : "tag", [oben, unten] = tiefFarben(stunde);
  const z = rng(hash("sterne-tief"));
  // Sterne nur nachts und in der Frühe, oben, wo der Himmel am dunkelsten ist.
  const n = Math.round((zeit === "nacht" ? b / 9 : zeit === "frueh" ? b / 30 : 0) * dichte);
  let sterne = "";
  for (let k = 0; k < n; k++) sterne += `<circle cx="${(z() * b).toFixed(1)}" cy="${(8 + z() * hoch * 0.5).toFixed(1)}" r="${(0.6 + z() * 1.1).toFixed(1)}" fill="#FFFFFF" opacity="${(0.35 + z() * 0.55).toFixed(2)}"/>`;
  return (
    `<defs><linearGradient id="himmel-tief" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${oben}"/><stop offset="0.5" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/>` +
    `</linearGradient></defs>` +
    `<rect x="0" y="0" width="${b}" height="${hoch}" fill="url(#himmel-tief)"/>` +
    sterne
  );
}
/**
 * Runde 28 (simuliert): «unter den Bergen wird es plötzlich weiss, wo die Einblicke anfangen». Unter dem Fuss der Berge
 * läuft der Himmel weiter und verliert sich langsam in der Fläche der Seite (hell oder dunkel, wie das Gerät).
 */
export function himmelAuslauf(b: number, y: number, h: number, stunde: number): string {
  // Runde 31 (simuliert): «das braun-rosa Feld hinter Einblicke». Unter den Bergen liegt jetzt der dunkle Talboden
  // (die tiefe Farbe des Himmels), nicht mehr der helle Horizont; er verliert sich langsam in der Fläche der Seite.
  const tal = tiefFarben(stunde)[0];
  return (
    `<defs><linearGradient id="himmel-aus" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${tal}"/><stop offset="0.3" stop-color="${tal}" stop-opacity="0.9"/><stop offset="0.7" stop-color="${tal}" stop-opacity="0.32"/><stop offset="1" stop-color="${tal}" stop-opacity="0"/>` +
    `</linearGradient></defs>` +
    `<rect x="0" y="${y}" width="${b}" height="${h}" fill="url(#himmel-aus)"/>`
  );
}
export function himmel(b: number, boden: number, stunde: number): string {
  const zeit = himmelZeit(stunde), [oben, unten] = HIMMEL[zeit][istDunkel() ? "dunkel" : "hell"];
  const nacht = zeit === "nacht";
  let sterne = "";
  if (nacht) {
    const z = rng(hash("sterne"));
    for (let k = 0; k < Math.round(b / 22); k++) sterne += `<circle cx="${(z() * b).toFixed(1)}" cy="${(24 + z() * 120).toFixed(1)}" r="${(0.7 + z() * 1.1).toFixed(1)}" fill="#FFFFFF" opacity="${(0.45 + z() * 0.5).toFixed(2)}"/>`;
  }
  // Runde 15 (simuliert): Neunmal «wie die Wetter-App». Sonne und Mond sind weg; die Sterne bleiben (sie gefielen).
  return (
    `<defs><linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${oben}" stop-opacity="0"/><stop offset="0.22" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/>` +
    `</linearGradient></defs>` +
    `<rect x="0" y="0" width="${b}" height="${boden}" fill="url(#himmel)"/>` +
    sterne
  );
}
