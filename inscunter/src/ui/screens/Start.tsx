// «Start»: was heute los ist. Oben ein Satz, darunter die Menschen mit einer Spur auf einer gezeichneten Linie.
// Darunter die nächsten Treffen als Bergreihe: jedes ein Berg in seiner Farbe, wer kommt, sitzt auf dem Gipfel.
// Darunter die Beiträge.
// Ein Beitrag ist ein Reel im Format eines Fotos: Er steht still in der Reihe, ein Tipp öffnet ihn gross unter «Entdecken».
// Im Heft «Gestaltungsprinzipien» ist dieser Ort nicht gezeichnet. Er besteht aus dessen Bausteinen und Massen:
// das Foto oben wie bei «Treffen» (Regel 10), Menschen als Punkte auf einer Linie, gross nur «wann» und «was» (Regel 7).

import { memo, useEffect, useMemo, useState } from "react";
import type { Id, Meetup, Reel, User } from "../../domain/types";
import { ME } from "../../domain/types";
import { FUER_WORT, firstUnseen, nextLine, nextMeetupOf, placesLeft, shortName, storyRows } from "../../domain/rules";
import { MONTHS_SHORT, WEEKDAYS, dayDiff, fmtAgo, fmtDay, fmtRelDay, fmtTime, weekdayIndex } from "../../domain/time";
import { toggleLike, toggleSave } from "../../app/actions";
import { upcomingMeetups, wochenRueckblick } from "../../app/world";
import { useChat } from "./Chat";
import { ORT, Szene, Tipp, useApp, useEinmal, useEndlos, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { StandZeile, beschreibung, useAuswahl } from "../bild";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, bildnis, breite, dot, gesicht, kuerzen, srcOf, stillOf, umbruch, GRUND, hash, yAt, kopf as farbKopf } from "../z";
import { PETROL, artFarbe, bergVerlauf, drinnen, feld, haus, hausDach, hausWand, himmelAuslauf, himmelTief, kamm, marke, sitzY, turm } from "../karte";
import { Zeichen } from "./Reel";
import { FerneKette, Schnee } from "../ferne";

/** Der feste Kopf, sobald der Satz oben weggerollt ist: die Rubrik und zwei Zeichen. */
const KOPF = 96;
/** Gleich unter dem Satz kommt das Panorama der nächsten Treffen. Runde 12 (simuliert): Jede eigene Reihe für Spuren
 *  las sich als Story-Leiste, ob Zettel, Kreis oder Dreieck. Jetzt gibt es keine Reihe mehr: Eine Spur steht als Foto
 *  im Berg des Treffens, zu dem ihr Mensch kommt. Was zu keinem Treffen gehört, steht als kleiner Hügel am Ende. */
const FOBEN = 146;
/**
 * Die nächsten Treffen als Bergreihe (Runde 6, simuliert: «jedes Treffen so gross wie oben im Treffen, mit den Leuten
 * drauf»). Jeder Berg trägt die Farbe seiner Art und wird höher, je mehr Leute kommen. Die Leute sitzen auf dem Gipfel.
 */
const TREFFEN_Y = FOBEN + 40, KY = TREFFEN_Y + 4, BERG_H = 280, BODEN = BERG_H - 2, HW = 83, BSCHRITT = 2 * 83 + 10, KARTEN = 8;
/** Runde 17 (simuliert): «mehr offene Runden sehen». Die Berge sind schmaler, der eigene Hügel vorne kleiner: So stehen
 *  neben ihm ein ganzer Berg und der nächste fast ganz im Bild. */
// Runde 20 (simuliert): «In 4 Ta…», der zweite Berg war abgeschnitten. Jetzt stehen der eigene Hügel und zwei Treffen ganz im Bild.
const HWA = 46;
// Runde 40 (simuliert): «die Kachel rechts halb abgeschnitten, Heu…, 4 sind au…». Die Treffen stehen vorne, zwei ganz im Bild;
// «Mit deinen Leuten abmachen» steht am Ende der Reihe (und oben bleibt das Plus).
const bx = (i: number, n = 0) => (i === 0 ? R + n * BSCHRITT + HWA : R + HW + (i - 1) * BSCHRITT);
/** Runde 21 (simuliert): «alle gleich grün und gleich geformt». Jeder Berg hat aus seiner Kennung eine eigene Form
 *  und einen Verlauf von seiner Farbe hinunter ins Dunkel des Himmels. */
// Runde 24 (simuliert): «Grabsteine», «Kirchenfenster». Statt einer Kuppe ein Kamm mit Nebengipfeln (siehe kamm);
// was drinnen läuft, steht als weiche Hügel, was draussen läuft, als Fels.
function bergForm(m: Meetup): { weich: boolean; tief: number } {
  return { weich: drinnen(m), tief: 0.72 + ((hash(m.id) >> 6) % 3) * 0.06 };
}
// Runde 11: Die Berge auf Start waren «nur Farbe mit Text». Jetzt höher, oben mit dem Foto des Treffens wie in der Woche.
// Runde 43 (simuliert): «verschieden hoch wirkt wie ein Fehler». Alle Kacheln gleich hoch; die Gesichter zeigen, wer kommt.
const bergHoehe = (n: number) => (void n, 214);
/** Halbmesser der Gesichter auf den Gipfeln (Runde 31, simuliert: «die Leute grösser sehen»). */
const GR = 20;
const SCHNEE = BODEN - 112;
/** Spuren ohne Treffen: kleine Hügel aus ihrem Foto, hinten im Panorama. */
const SHW = 54, SSCHRITT = 120, SHOCH = 132;
function spurHuegel(cx: number, src: string, wort: string, blass: boolean, seed: string, k: number, neu: boolean): string {
  const top = BODEN - SHOCH, d = kamm(cx, SHW, BODEN, SHOCH, "sh" + seed, { weich: true }) + "Z";
  const mk = marke(0, 0, wort, { bg: "#FFFFFF", fg: "#0B0C0E" });
  return (
    `<g class="${neu ? "berg berg--neu" : "berg"}" style="animation-delay:${(0.3 + 0.06 * k).toFixed(2)}s"${blass ? ' opacity="0.55"' : ""}>` +
    `<defs><clipPath id="sh${seed}"><path d="${d}"/></clipPath></defs>` +
    `<g clip-path="url(#sh${seed})"><path d="${d}" fill="${AB.SOFT}"/>` +
    (src ? AB.bild(src, cx - SHW, top, 2 * SHW, SHOCH, { r: 0, amp: 0, ecke: 0, seed: "shb" + seed }) : "") +
    "</g>" +
    marke(cx - mk.b / 2, BODEN - 34, wort, { bg: "#FFFFFF", fg: "#0B0C0E", opacity: 0.92 }).svg +
    "</g>"
  );
}

/** Der erste Berg: selbst abmachen, mit den eigenen Leuten. Er ist dunkel, wo die anderen farbig sind; auf dem Gipfel du. */
function abmachBerg(n: number): string {
  const cx = bx(0, n), d = turm(cx, HWA, BODEN, 168, "abmachen"), gy = yAt(d, cx);
  return (
    `<path d="${d}Z" fill="${PETROL}"/>` +
    dot(cx, gy - 18, 22, GRUND, "abm-w") +
    dot(cx, gy - 18, 19, RED, "abm") +
    AB.ikon("plus", cx, gy - 18, 18, { c: WHITE, w: 2.6 }) +
    AB.t(cx, BODEN - 64, "Mit deinen", "text", { fill: WHITE, stark: true, anchor: "middle" }) +
    AB.t(cx, BODEN - 45, "Leuten", "text", { fill: WHITE, stark: true, anchor: "middle" }) +
    AB.t(cx, BODEN - 26, "abmachen", "text", { fill: WHITE, stark: true, anchor: "middle" }) +
    AB.t(cx, BODEN - 9, "per Link", "klein", { fill: "#D6E6EA", anchor: "middle" })
  );
}

/** Ein Treffen als Berg. Gäste sehen auf dem Gipfel nur Farben: Gesichter gibt es mit Konto. */
/** Wer seit dem letzten Blick auf Start zu einem Treffen dazugekommen ist (je Gerät gemerkt). */
const LEUTE_KEY = "inscunter:startLeute";
const NIEMAND: ReadonlySet<Id> = new Set();
function useDazu(karten: readonly Meetup[]): { dazu: ReadonlyMap<Id, ReadonlySet<Id>>; jetzt: boolean } {
  const [basis] = useState<Record<Id, Id[]>>(() => {
    try {
      const r: unknown = JSON.parse(localStorage.getItem(LEUTE_KEY) ?? "{}");
      return r && typeof r === "object" ? (r as Record<Id, Id[]>) : {};
    } catch {
      return {};
    }
  });
  const dazu = useMemo(() => {
    const neu = new Map<Id, ReadonlySet<Id>>();
    for (const m of karten) {
      const vorher = basis[m.id];
      if (!Array.isArray(vorher)) continue;
      const da = m.attendeeIds.filter((x) => x !== ME && !vorher.includes(x));
      if (da.length) neu.set(m.id, new Set(da));
    }
    return neu;
  }, [karten, basis]);
  // Gemerkt wird, wer jetzt da ist: Beim nächsten Öffnen ist nur neu, wer danach dazukommt.
  useEffect(() => {
    try {
      const alt: Record<Id, Id[]> = JSON.parse(localStorage.getItem(LEUTE_KEY) ?? "{}") ?? {};
      const jetzt: Record<Id, Id[]> = {};
      for (const m of karten) jetzt[m.id] = m.attendeeIds;
      for (const [k, v] of Object.entries(alt)) if (!(k in jetzt) && Object.keys(jetzt).length < 40) jetzt[k] = v;
      localStorage.setItem(LEUTE_KEY, JSON.stringify(jetzt));
    } catch {
      /* ohne Speicher eben ohne «neu» */
    }
  }, [karten]);
  // Die Bewegung läuft nur kurz nach dem Öffnen oder wenn eben jemand dazukam, sonst springt bei jedem Neuzeichnen alles.
  const schluessel = [...dazu].map(([k, v]) => k + ":" + [...v].join(",")).join(";");
  const [jetzt, setJetzt] = useState(true);
  useEffect(() => {
    setJetzt(true);
    const t = setTimeout(() => setJetzt(false), 2200);
    return () => clearTimeout(t);
  }, [schluessel]);
  return { dazu, jetzt };
}

function berg(
  m: Meetup,
  i: number,
  o: { tag: string; zeit: string; leute: (User | undefined)[]; mehr: number; frei: number; bild: string; spur: string; spurNeu: boolean; marke: string; dabei: boolean; gast: boolean; neu: boolean; dazu: ReadonlySet<Id>; jetzt: boolean; neu2: number },
): string {
  const f = artFarbe(m), cx = bx(i), hoch = bergHoehe(m.attendeeIds.length), form = bergForm(m), innen = form.weich;
  const d = innen ? haus(cx, HW, BODEN, hoch, m.id) : turm(cx, HW, BODEN, hoch, m.id), top = BODEN - hoch;
  const fid = `bf${m.id}`, fuell = bergVerlauf(m, fid, cx - HW, SCHNEE - 10, cx + HW, BODEN, form.tief);
  // Wer seit dem letzten Mal dazukam, trägt einen Ring in der Farbe des Bergs und springt beim Öffnen auf den Gipfel.
  const wachs = o.jetzt && o.dazu.size > 0, warte = (o.neu ? 0.7 : 0.15) + 0.08 * i;
  const sitz: ((x: number, y: number, k: number) => string)[] = o.leute.map((u, k) => (x, y) => {
    const neu = !!u && o.dazu.has(u.id);
    const kopf =
      (neu ? `<circle cx="${x}" cy="${y}" r="${GR + 4}" fill="none" stroke="${f.bg}" stroke-width="3"/>` : "") +
      dot(x, y, GR + 2, GRUND, `bw${m.id}${k}`) +
      (o.gast ? farbKopf(u?.id, undefined, x, y, GR, true) : gesicht(u, x, y, { r: GR }));
    return neu && wachs ? `<g class="landet" style="animation-delay:${(warte + 0.35 + 0.12 * k).toFixed(2)}s">${kopf}</g>` : kopf;
  });
  if (o.dabei) sitz.push((x, y) => dot(x, y, GR + 2, GRUND, `bwi${m.id}`) + dot(x, y, GR, RED, `bi${m.id}`) + AB.t(x, y + 4.5, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" }));
  // Freie Plätze: ein leiser, gestrichelter Kreis neben den Gesichtern, darin wie viele noch frei sind (Runde 31, simuliert:
  // «Gesichter grösser, die gestrichelten Plätze leiser»).
  const leer = o.mehr > 0 || o.frei === 0 || sitz.length >= 4 ? 0 : 1;
  if (leer)
    sitz.push((x, y) =>
      dot(x, y, GR - 1, GRUND, `bl${m.id}`) +
      `<circle cx="${x}" cy="${y}" r="${GR - 3}" fill="none" stroke="${INK3}" stroke-opacity="0.7" stroke-width="1.4" stroke-dasharray="3.5 3.5"/>` +
      (o.frei > 1 ? AB.t(x, y + 4, `+${o.frei}`, "klein", { fill: INK2, stark: true, anchor: "middle" }) : `<path d="M${x - 6} ${y}H${x + 6}M${x} ${y - 6}V${y + 6}" stroke="${INK2}" stroke-width="2" stroke-linecap="round"/>`),
    );
  // Die Gesichter stehen eng wie ein Stapel, damit sie gross sein dürfen.
  const c = sitz.length, schritt = c >= 4 ? 32 : 37, xs = sitz.map((_, k) => cx + (k - (c - 1) / 2) * schritt);
  // Auf einem Haus sitzen alle auf dem Dach, wo es ist; auf einem Berg dicht um den Gipfel.
  const sy = (k: number) => (innen ? yAt(d, xs[k]) : sitzY(d, xs[k], top, k - (c - 1) / 2));
  const leute = sitz.map((zeichne, k) => zeichne(xs[k], sy(k) - GR + 1, k)).join("");
  const mehr = o.mehr > 0 && c ? AB.t(xs[c - 1] + GR + 6, sy(c - 1) - 8, `+${o.mehr}`, "klein", { fill: INK2, stark: true }) : "";
  // Runde 14 (simuliert): «eine Stelle für Neue». Kommen hier mindestens zwei, die noch niemanden kennen, steht es unten.
  const unten = o.dabei ? "Du kommst" : o.frei === 0 ? "voll" : o.neu2 >= 2 ? `${o.neu2} sind auch neu` : leer ? "" : `${o.frei} frei`;
  const neuPille = !o.dabei && o.frei > 0 && o.neu2 >= 2, pilleB = Math.min(2 * HW - 16, Math.ceil(breite(unten, "text", true) * 0.9) + 24);
  const mk = o.marke ? marke(0, 0, o.marke, { bg: "#0B0C0E", fg: WHITE, opacity: 0.4 }) : null;
  // Runde 39 (simuliert): «zu viele Marken auf einer Kachel». Höchstens eine Marke im Bild: «Beispiel» geht vor.
  const sp = o.spur && !o.marke ? marke(0, 0, o.spur, { bg: "#FFFFFF", fg: "#0B0C0E" }) : null;
  return (
    `<g class="${o.neu ? "berg berg--neu" : "berg"}" style="animation-delay:${(0.08 * i).toFixed(2)}s">` +
    `<defs><clipPath id="bk${m.id}"><path d="${d}Z"/></clipPath></defs>` +
    (wachs ? `<g class="waechst" style="animation-delay:${warte.toFixed(2)}s">` : "<g>") +
    `<g clip-path="url(#bk${m.id})">` +
    fuell +
    `<path d="${d}Z" fill="url(#${fid})"/>` +
    (o.bild ? AB.bild(o.bild, cx - HW, top, 2 * HW, SCHNEE - top + 14, { r: 0, amp: 0, ecke: 0, seed: "bb" + m.id }) : "") +
    (innen ? `<path d="${hausWand(cx, HW, BODEN, SCHNEE)}" fill="url(#${fid})"/>` + hausDach(cx, HW, BODEN, hoch, m.id, undefined, SCHNEE) : `<path d="${hausWand(cx, HW, BODEN, SCHNEE)}" fill="url(#${fid})"/>`) +
    "</g>" +
    (sp ? marke(cx - sp.b / 2, SCHNEE - 30, o.spur, o.spurNeu ? { bg: "#FFFFFF", fg: "#0B0C0E", opacity: 0.94 } : { bg: "#0B0C0E", fg: WHITE, opacity: 0.55 }).svg : "") +
    (mk ? marke(cx - mk.b / 2, SCHNEE - (sp ? 56 : 30), o.marke, { bg: "#0B0C0E", fg: WHITE, opacity: 0.55 }).svg : "") +
    AB.t(cx, BODEN - (neuPille ? 98 : 90), o.tag, "klein", { fill: f.fg2, stark: true, anchor: "middle" }) +
    // Runde 37 (simuliert): «Morgen läuft aus der Kachel raus». Ein langes Wort wird kleiner, statt am Rand anzustossen.
    AB.t(cx, BODEN - (neuPille ? 68 : 58), o.zeit, "zahl", { fill: f.fg, anchor: "middle", size: Math.min(28, Math.floor((28 * (2 * HW - 32)) / Math.max(1, breite(o.zeit, "zahl", true)))) }) +
    AB.t(cx, BODEN - (neuPille ? 45 : 34), kuerzen(breite(m.title, "text", true) <= 2 * HW - 30 || !m.short ? m.title : m.short, "text", 2 * HW - 30, true), "text", { fill: f.fg, stark: true, anchor: "middle" }) +
    // Runde 17 (simuliert): «"2 sind auch neu" grösser, das ist das Wichtigste für mich». Jetzt eine helle Marke unten im Berg.
    (neuPille
      ? `<rect x="${cx - pilleB / 2}" y="${BODEN - 33}" width="${pilleB}" height="27" rx="13.5" fill="${WHITE}"/>` +
        `<text x="${cx}" y="${BODEN - 14.5}" font-size="14" font-weight="700" fill="${f.bg}" text-anchor="middle" font-family="Inter, sans-serif">${unten}</text>`
      : unten ? AB.t(cx, BODEN - 13, unten, "klein", { fill: f.fg2, stark: true, anchor: "middle" }) : "") +
    "</g>" +
    leute +
    mehr +
    "</g>"
  );
}
/**
 * Ein Einblick ist eine Bühne (Runde 17, simuliert: «Polaroid mit Klebeband kenne ich von hundert Pinterest-Boards»,
 * «die Einblicke als grosses Vollbild»). Das Foto steht fast über die ganze Breite, hoch wie ein Clip, und zieht beim
 * Ankommen langsam heran. Der Satz und wer es war stehen weiss im Bild, wie in der Umschau. Darunter die drei Zeichen.
 */
const FX = 8, FY = 14, FB = 390 - 16, FH = 520, AY = FY + FH - 38, ZY = FY + FH + 34, PH = ZY + 40;
const ZW = 50, zx = (k: number) => FX + 4 + ZW / 2 + k * ZW;
const SATZ_B = FB - 36;
/**
 * Runde 26: Oben endet jedes Bild an einem Grat statt an einer geraden Kante. Damit läuft die Landschaft
 * von oben weiter, das Bild ist ein Berg und keine Karte wie überall. Jeder Einblick hat seinen eigenen Grat.
 */
const GRAT_BODEN = 72, GRAT_HOCH = 64, IY = FY + 96;
function bildGrat(id: string): { d: string; clip: string; gipfel: [number, number] } {
  const d = kamm(FB / 2, FB / 2 + 34, GRAT_BODEN, GRAT_HOCH, "ein" + id, { sockel: 0.3 });
  const pts = d.slice(1).split("L").map((q) => q.split(" ").map(Number) as [number, number]);
  const gipfel = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  const r = 26;
  const clip = `${d}L${FB + 34} ${FH - r}L${FB} ${FH - r}Q${FB} ${FH} ${FB - r} ${FH}L${r} ${FH}Q0 ${FH} 0 ${FH - r}L-34 ${FH - r}Z`;
  return { d, clip, gipfel };
}
const PM = M.tipp / 2;
const pz = (name: "blase" | "merken" | "berg", o: Record<string, unknown> = {}) => AB.ikon(name, PM, PM, 26, { c: INK, w: M.strich.zeichen, ...o });
const P_GIPFEL = [pz("berg"), pz("berg") + `<g class="landet">${dot(PM - 3.25, PM - 13.2, 5.4, RED, "pg")}</g>`];
const P_BLASE = [pz("blase"), pz("blase", { punkte: true })];
const P_MERKEN = [pz("merken"), pz("merken", { voll: true })];
const wenigBewegung = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const PLUS_X = RE - 12 - 56;
const BLASE_X = PLUS_X - 56;

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const seit = (at: string, now: Date) => {
  const a = fmtAgo(new Date(at), now);
  return a === "jetzt" ? a : `vor ${a}`;
};

const Beitrag = memo(function Beitrag({ reel, y }: { reel: Reel; y: number }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const blobs = useBlobs();
  const [akt, setAkt] = useState(0);
  const author = w.users[reel.authorId];
  const next = useMemo(() => nextMeetupOf(reel.authorId, Object.values(w.meetups), now), [reel.authorId, w.meetups, now]);
  const n = reel.slides.length;
  const name = author ? shortName(author.name) : "";
  // Runde 3: Auf Start fehlte «Beispiel», in der Umschau stand es. Jetzt steht es an beiden Orten.
  const nameZeile = author?.sample ? `${name} · Beispiel` : name;
  const herz = s.liked.includes(reel.id), gemerkt = s.saved.includes(reel.id);
  const geschrieben = w.comments.some((c) => c.reelId === reel.id);
  const weiter = next ? kuerzen(nextLine(next), "klein", FB - 90) : "";
  const TX = FX + 16 + 36 + 10;
  const grat = useMemo(() => bildGrat(reel.id), [reel.id]);

  const html = useSzene(() => {
    const wann = seit(reel.takenAt, now), wo = author?.region ?? "";
    const alle = umbruch(reel.caption, "titel", SATZ_B);
    const zeilen = alle.slice(0, 2);
    if (alle.length > 2) zeilen[1] = kuerzen(zeilen[1] + " …", "titel", SATZ_B);
    const satzUnten = AY - 40;
    const video = reel.slides[akt]?.kind === "video";
    return (
      // Der Grat oben: eine feine Linie und der rote Punkt auf dem Gipfel, wie auf den Bergen der Treffen.
      `<g transform="translate(${FX} ${FY})"><path d="${grat.d}" fill="none" stroke="${INK3}" stroke-width="1.2" stroke-linejoin="round" opacity=".55"/></g>` +
      dot(FX + grat.gipfel[0], FY + grat.gipfel[1] - 1, 6, RED, "eg" + reel.id) +
      (video ? AB.ikon("spiel", FX + 26, IY, 18, { c: WHITE, rand: true, voll: true }) : "") +
      // Ein Lied liegt darüber: Zu hören ist es, wenn der Einblick gross geöffnet ist.
      (reel.song ? AB.ikon("note", FX + (video ? 52 : 26), IY, 18, { c: WHITE, rand: true }) : "") +
      (n > 1 ? AB.weg(n, akt, { y: IY, mitte: FX + FB - 22 - ((n - 1) * 14) / 2 }) : "") +
      zeilen.map((z, k) => AB.t(FX + 18, satzUnten - (zeilen.length - 1 - k) * 27, z, "titel", { fill: WHITE })).join("") +
      // Wer es war und was als Nächstes kommt: der Kreis führt zum Menschen, die Zeile zum Treffen.
      dot(FX + 16 + 18, AY, 20, WHITE, "bw" + reel.id) +
      gesicht(author, FX + 16 + 18, AY, { r: 18 }) +
      AB.t(TX, AY + (weiter || wo ? -4 : 6), kuerzen(nameZeile, "text", FB - (TX - FX) - 16, true), "text", { fill: WHITE, stark: true }) +
      (weiter
        ? AB.t(TX, AY + 15, weiter, "klein", { fill: WHITE }) + AB.ikon("weiter", TX + breite(weiter, "klein") + 9, AY + 10.5, 12, { w: 1.8, c: WHITE })
        : wo ? AB.t(TX, AY + 15, kuerzen(wo, "klein", FB - (TX - FX) - 16), "klein", { fill: WHITE }) : "") +
      AB.t(RE, ZY + 5, kuerzen([wo, wann].filter(Boolean).join(" · "), "klein", RE - zx(2) - ZW / 2 - 8), "klein", { fill: INK3, anchor: "end" })
    );
  }, [author, name, nameZeile, reel, akt, n, weiter, now, blobs, grat]);

  if (!author) return null;
  const zumMenschen = () => (author.id === ME ? nav.go(ORT.ich) : nav.push({ k: "profil", userId: author.id }));
  const zeichen: [string[], boolean, string, () => void][] = [
    [P_GIPFEL, herz, `Gipfel setzen beim Einblick von ${name}`, () => nav.tun(() => toggleLike(app, reel.id))],
    [P_BLASE, geschrieben, `${geschrieben ? "Antworten lesen und schreiben" : "Antworten"} zum Einblick von ${name}`, () => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))],
    [P_MERKEN, gemerkt, `Einblick von ${name} merken`, () => nav.tun(() => toggleSave(app, reel.id))],
  ];
  return (
    <article className="beitrag" style={{ top: y, height: PH }} aria-label={`Einblick von ${name}: ${reel.caption}`}>
      <div className="buehne-foto" style={{ left: FX, top: FY, width: FB, height: FH, borderRadius: 0, clipPath: `path("${grat.clip}")` }}>
        <div className="post-bilder" style={{ left: 0, top: 0, width: FB, height: FH }} onScroll={(e) => setAkt(Math.round(e.currentTarget.scrollLeft / FB))} role="group" aria-label={n > 1 ? `${n} Bilder von ${name}, zur Seite rollen` : `Bild von ${name}`} tabIndex={n > 1 ? 0 : -1}>
          {reel.slides.map((m, i) => (
            <div className="post-bild" key={i}>
              {/* Ohne Datei bleibt die Fläche ruhig: kein Zeichen für ein kaputtes Bild. */}
              {/* Runde 47 (simuliert): «die Einblicke müssten sich bewegen wie ein Clip». Ein Clip läuft hier stumm und in
                  Schleife, sobald er im Bild ist; wer am Gerät weniger Bewegung eingestellt hat, sieht das Standbild. */}
              {m.kind === "video" && !wenigBewegung() && srcOf(m) ? (
                <video className="voll" src={srcOf(m)} poster={stillOf(m) || undefined} muted loop autoPlay playsInline preload="metadata" aria-label={beschreibung(m)} />
              ) : (
                stillOf(m) && <img className="voll zieht" src={stillOf(m)} alt={beschreibung(m)} loading="lazy" draggable={false} />
              )}
            </div>
          ))}
        </div>
        <div className="post-schleier" style={{ left: 0, top: 0, width: FB, height: FH }} />
      </div>
      <Szene html={html} h={PH} />
      <Tipp x={FX} y={FY} w={FB} h={AY - 30 - FY} label={`Einblick von ${name} gross ansehen: ${reel.caption}`} onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" />
      {zeichen.map(([bild, ist, label, tun], k) => (
        <span key={k}>
          <Zeichen x={zx(k)} y={ZY} aus={bild[0]} an={bild[1]} ist={ist} />
          <Tipp x={zx(k) - ZW / 2} y={ZY - PM} w={ZW} h={M.tipp} label={label} an={k === 1 ? undefined : ist} onTap={tun} />
        </span>
      ))}
      <Tipp cx={FX + 34} cy={AY} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
      {next ? (
        <Tipp x={TX - 6} y={AY - 28} w={FX + FB - TX} h={56} label={`${nextLine(next)}. Treffen ansehen`} onTap={() => nav.zeigeTreffen(next.id)} />
      ) : (
        <Tipp x={TX - 6} y={AY - 28} w={FX + FB - TX} h={56} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
      )}
    </article>
  );
});

export function Start() {
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H } = useBuehne();
  const blobs = useBlobs();
  const [gerollt, setGerollt] = useState(false);
  const gast = !s.account;
  const chat = useChat();
  const zeigen = useAuswahl((slides) => nav.bearbeite(slides));

  // Die Reihenfolge der Menschen bleibt, solange man hier ist: Was man eben ansah, springt nicht ans Ende.
  const [gesehenBeimStart] = useState(s.seenStories);
  const reihen = useMemo(() => storyRows(w.stories, gast ? null : ME, gesehenBeimStart, now), [w.stories, gast, gesehenBeimStart, now]);
  const meine = !gast && reihen[0]?.authorId === ME ? reihen[0] : undefined;
  const andere = meine ? reihen.slice(1) : reihen;
  // Beim ersten Öffnen zeichnet sich die Linie und die Berge steigen auf; danach steht alles still.
  const frisch = useEinmal("start", true, 1600);
  const karten = useMemo(() => {
    const kommende = upcomingMeetups(w, now);
    const offen = kommende.filter((m) => !m.attendeeIds.includes(ME) && placesLeft(m) > 0);
    // Erst die eigenen, dann echte, zuletzt Beispiele.
    return [...kommende.filter((m) => m.attendeeIds.includes(ME)), ...offen.filter((m) => !m.sample), ...offen.filter((m) => m.sample)].slice(0, KARTEN);
  }, [w, now]);
  const { dazu, jetzt } = useDazu(karten);
  // Jede Spur steht im Berg des ersten Treffens, zu dem ihr Mensch kommt; was übrig bleibt, wird ein kleiner Hügel.
  const spuren = useMemo(() => {
    const frei = [...(meine ? [meine] : []), ...andere];
    const proBerg = new Map<string, typeof frei>();
    for (const m of karten) {
      const hier = frei.filter((r) => m.attendeeIds.includes(r.authorId)).sort((a, b) => Number(a.seen) - Number(b.seen));
      if (!hier.length) continue;
      proBerg.set(m.id, hier);
      for (const r of hier) frei.splice(frei.indexOf(r), 1);
    }
    return { proBerg, rest: frei };
  }, [karten, meine, andere]);
  const spurBild = (r: (typeof andere)[number]) => {
    const st = r.stories[firstUnseen(r, gesehenBeimStart)] ?? r.stories[r.stories.length - 1];
    const u = w.users[r.authorId];
    return stillOf(st?.media) || stillOf(u?.avatar) || stillOf(u?.photo);
  };
  const vorname = (id: string) => (id === ME ? "Du" : (w.users[id]?.name ?? "").trim().split(/\s+/)[0]);
  // Endlos, aber nicht alles auf einmal: Die Seite zeigt immer zwanzig mehr, wenn man unten ankommt.
  const [zahl, setZahl] = useState(20);
  const [unten, setUnten] = useState(false);
  // Gebaut werden nur die Einblicke in der Nähe des Bildschirms (Rückmeldung «es laggt»). Die Stelle zählt in ganzen Einblicken.
  const [sicht, setSicht] = useState(0);
  const reels = useMemo(() => w.reels.slice(0, zahl), [w.reels, zahl]);
  const alleDa = useEndlos(w.reels, unten && zahl >= w.reels.length - 3);

  // Der erste Berg ist immer «Mit deinen Leuten»: Wer niemanden kennt in der App, macht mit seinen eigenen Leuten ab.
  const treffenEnde = KY + BERG_H;
  const hx = (k: number) => bx(0, karten.length) + HWA + 24 + SHW + k * SSCHRITT;
  const reiheK = spuren.rest.length ? hx(spuren.rest.length - 1) + SHW + R : bx(0, karten.length) + HWA + R;
  // Sonntags: die Woche in einer Karte. Nur wer bei einem Treffen war, sieht sie.
  const woche = useMemo(() => (gast ? null : wochenRueckblick(w, now)), [gast, w, now]);
  const RB_Y = treffenEnde + 58, RB_H = 112;
  const beitraegeY = treffenEnde + 58 + (woche ? RB_H : 0), erster = beitraegeY + 22;
  const ende = erster + reels.length * PH;
  const h = Math.max(H, ende + 40 + (M.H - M.leiste.oben) + 24);
  // Ein Gast liest zuerst, wie die App heisst. Wer ein Konto hat, weiss es: Dort steht «Heute».
  const heute = `${gast ? "inscunter" : "Heute"} · ${WEEKDAYS[weekdayIndex(now)]} ${now.getDate()}. ${MONTHS_SHORT[now.getMonth()]}`;

  // Was oben gross steht. Runde 6 (simuliert): «17 neue Spuren» las sich wie ein Zähler. Jetzt steht oben, was als
  // Nächstes mit deinen Leuten ansteht, sonst eine Frage. Ein Gast liest, wofür die App ist (Runden 1 bis 3).
  const stand = zeigen.stand;
  const lage = useMemo(() => {
    if (gast) return { gross: "Raus mit deinen Leuten", klein: "Per Link abmachen. Nur ihr seht es." };
    const mein = karten.find((m) => m.attendeeIds.includes(ME));
    if (mein) {
      const wann = new Date(mein.start);
      const mit = mein.attendeeIds.filter((id) => id !== ME).map((id) => (w.users[id]?.name ?? "").trim().split(/\s+/)[0]).filter(Boolean);
      return { gross: `${gross(fmtRelDay(wann, now))} um ${fmtTime(wann)}`, klein: mit.length ? `${mein.title} mit ${mit.slice(0, 2).join(" und ")}${mit.length > 2 ? " und weiteren" : ""}` : mein.title };
    }
    // Runde 6 (simuliert): «Wer kommt mit raus?» war stillen Leuten zu direkt. Jetzt steht da, was läuft, ohne Aufforderung.
    // Runde 20 (simuliert): «Diese Woche draussen» las sich wie ein Befehl. Jetzt steht da, was läuft.
    return { gross: "Was diese Woche läuft", klein: meine ? "Deine Spur steht bei den anderen in den Bergen." : "Schau rein, sag zu, wenn du magst." };
  }, [karten, meine, w.users, now, gast]);

  // Runde 20 (simuliert): «oben weiss wie eine Bank-App», «so mutig wie die Strecke». Der Himmel der Stunde steht jetzt
  // ganz oben hinter dem Satz und reicht bis zum Fuss der Berge. Die Schrift darauf ist weiss.
  const HIMMEL_H = KY + BODEN, AUSLAUF = 380;
  const bild = useSzene(
    () =>
      himmelTief(M.B, HIMMEL_H, now.getHours()) +
      himmelAuslauf(M.B, HIMMEL_H - 1, AUSLAUF, now.getHours()) +
      AB.rubrik(heute, { fill: WHITE, opacity: 0.72 }) +
      AB.t(R, 112, kuerzen(lage.gross, "zahl", BR), "zahl", { fill: WHITE }) +
      (stand ? "" : AB.t(R, 134, kuerzen(lage.klein, "klein", BR), "klein", { fill: WHITE, opacity: 0.8 })),
    [heute, lage, stand, now.getHours()],
  );


  const rueckblick = useMemo(() => {
    if (!woche) return "";
    const y = RB_Y + 52, k = woche.leute.slice(0, 5), tx = R + 16 + (k.length ? 14 + (k.length - 1) * 20 + 24 : 0);
    const gesichter = k
      .map((id, i) => {
        const u = w.users[id], x = R + 30 + i * 20;
        return dot(x, y, 16, AB.SOFT, `rbw${id}`) + (bildnis(u, x, y, 14) || gesicht(u, x, y, { r: 14, fill: GRUND, ink: INK }));
      })
      .join("");
    const n = woche.runden.length, l = woche.leute.length;
    const namen = woche.neu.map((id) => (w.users[id]?.name ?? "").trim().split(/\s+/)[0]).filter(Boolean);
    const neu = namen.length === 0 ? "Lauter bekannte Gesichter." : namen.length <= 2 ? `Neu dabei: ${namen.join(" und ")}` : `Neu dabei: ${namen.slice(0, 2).join(", ")} und ${namen.length - 2} weitere`;
    return (
      AB.t(R, RB_Y, "Deine Woche", "kopf") +
      feld(R, RB_Y + 18, BR, 68, 22, AB.SOFT) +
      gesichter +
      AB.t(tx, y - 3, kuerzen(`${n === 1 ? "1 Treffen" : `${n} Treffen`} · ${l === 1 ? "1 Mensch" : `${l} Menschen`}`, "text", RE - tx - 20, true), "text", { stark: true }) +
      AB.t(tx, y + 16, kuerzen(neu, "klein", RE - tx - 20), "klein", { fill: INK2 }) +
      AB.ikon("weiter", RE - 18, y, 12, { w: 1.8, c: INK3 })
    );
  }, [woche, RB_Y, w.users]);

  // Die Berge der nächsten Treffen. Ein Gast sieht den Tag, nicht die Uhrzeit.
  const bald = useSzene(
    () =>
      abmachBerg(karten.length) +
      karten
        .map((m, j) => {
          const wann = new Date(m.start), dabei = m.attendeeIds.includes(ME), frei = placesLeft(m);
          // Runde 20: «Heute · mon…», «In 3 Tagen ·…». Der Tag steht kurz; der Ort nur, wenn er ganz hineinpasst.
          const tag = dayDiff(wann, now) <= 1 ? gross(fmtRelDay(wann, now)) : `${WEEKDAYS[weekdayIndex(wann)]} ${wann.getDate()}.`;
          const ort = m.region || m.place.split(",")[0], mitOrt = [tag, ort].filter(Boolean).join(" · ");
          const marken = [m.sample ? "Beispiel" : "", m.privat ? "Nur ihr" : "", m.fuer ? FUER_WORT[m.fuer] : ""].filter(Boolean);
          const neuDa = dazu.get(m.id) ?? NIEMAND;
          // Wer neu dazukam, sitzt vorne, damit man ihn auch sieht.
          // Runde 32 (simuliert): «echte Gesichter statt Farbkugeln». Wer neu dazukam, sitzt vorne, sonst zuerst wer ein Bild hat.
          const mitBild = (id: Id) => Number(!!w.users[id]?.avatar);
          const andere = m.attendeeIds.filter((id) => id !== ME).sort((a, b) => Number(neuDa.has(b)) - Number(neuDa.has(a)) || mitBild(b) - mitBild(a));
          const sp = spuren.proBerg.get(m.id) ?? [];
          return berg(m, j + 1, {
            tag: kuerzen(gast ? m.region : breite(mitOrt, "klein", true) <= 2 * HW - 36 ? mitOrt : tag, "klein", 2 * HW - 36, true),
            // Ein Gast sieht den Tag kurz («Sa 12.»), damit er ganz in den Berg passt.
            zeit: kuerzen(gast ? tag : fmtTime(wann), "zahl", 2 * HW - 24),
            leute: andere.slice(0, 3).map((id) => w.users[id]),
            mehr: Math.max(0, andere.length - 3),
            frei,
            bild: sp.length ? spurBild(sp[0]) || stillOf(m.cover) : stillOf(m.cover),
            spur: sp.length ? `Spur · ${vorname(sp[0].authorId)}${sp.length > 1 ? ` +${sp.length - 1}` : ""}` : "",
            spurNeu: sp.some((r) => !r.seen),
            marke: marken[0] ?? "",
            dabei,
            gast,
            neu: frisch,
            dazu: neuDa,
            jetzt,
            neu2: m.privat ? 0 : (m.neuHier ?? 0),
          });
        })
        .join("") +
      spuren.rest.map((r, k) => spurHuegel(hx(k), spurBild(r), vorname(r.authorId), r.seen, r.authorId, k, frisch)).join(""),
    [karten, gast, now, w.users, blobs, frisch, spuren, gesehenBeimStart, dazu, jetzt, reiheK],
  );

  const text = useSzene(() => {
    return (
      AB.t(R, TREFFEN_Y, "Bald", "kopf", { fill: WHITE }) +
      (karten.length ? AB.t(RE - 16, TREFFEN_Y, "Alle", "text", { fill: WHITE, stark: true, anchor: "end" }) + AB.ikon("weiter", RE - 4, TREFFEN_Y - 5, 11, { w: 2, c: WHITE }) : "") +
      rueckblick +
      AB.t(R, beitraegeY, "Einblicke", "kopf", { fill: WHITE }) +
      (reels.length === 0 ? AB.t(R, erster + 20, "Noch hat niemand etwas gezeigt.", "text", { fill: INK3 }) : AB.t(M.B / 2, ende + 12, alleDa && reels.length >= w.reels.length ? "Das ist alles." : "Mehr kommt …", "klein", { fill: INK3, anchor: "middle" }))
    );
  }, [karten.length, reels.length, beitraegeY, erster, ende, alleDa, w.reels.length, rueckblick, blobs]);

  // Der Kopf: Über dem Foto stehen nur die zwei Zeichen, weiss mit dunklem Rand. Ist das Foto weg, steht die Rubrik auf Weiss.
  // Nachrichten nur mit Konto. Ein roter Punkt, solange etwas ungelesen ist.
  const neu = chat.unread > 0;
  const zeichen = (c: string, rand: boolean) =>
    (gast ? "" : AB.ikon("blase", BLASE_X, M.rubrikY, M.zeichen.mittel, { c, rand }) + (neu ? dot(BLASE_X + 10, M.rubrikY - 10, 5, RED, "neu") : "")) +
    AB.ikon("plus", PLUS_X, M.rubrikY, M.zeichen.mittel, { c, rand }) +
    AB.ikon("lupe", RE - 12, M.rubrikY, M.zeichen.mittel, { c, rand });
  const kopfHell = useSzene(() => zeichen(WHITE, false), [gast, neu]);
  const kopfFest = useSzene(() => `<rect x="0" y="0" width="${M.B}" height="${KOPF}" fill="${GRUND}"/>` + AB.rubrik(heute, { fill: INK3 }) + zeichen(INK, false) + AB.haar(0, KOPF, M.B), [heute, gast, neu]);

  return (
    <div className="ansicht">
      <h1 className="vorlesen">Start. Die nächsten Treffen mit den Spuren von heute, dann Einblicke</h1>
      {/* Plus und Lupe stehen zuerst im Dokument: Die Tabulatortaste erreicht sie vor den Beiträgen. Gezeichnet sind sie weiter unten. */}
      <Tipp cx={PLUS_X} cy={M.rubrikY} label="Zeigen: Fotos oder Videos wählen, als Einblick oder Spur" onTap={() => (gast ? nav.tun(() => undefined) : zeigen.oeffne())} className="tipp--oben" />
      <Tipp cx={RE - 12} cy={M.rubrikY} label="Leute finden" onTap={() => nav.open({ k: "suche" })} className="tipp--oben" />
      {!gast && <Tipp cx={BLASE_X} cy={M.rubrikY} label={neu ? `Gespräche, ${chat.unread} ungelesen` : "Gespräche"} onTap={() => nav.open({ k: "gespraeche" })} className="tipp--oben" />}
      <div className="rolle" style={{ left: 0, top: 0, width: M.B, height: H }} onScroll={(e) => {
          const el = e.currentTarget;
          setGerollt(el.scrollTop > 112 - KOPF + 20);
          const nah = el.scrollTop + el.clientHeight > el.scrollHeight - 3 * el.clientHeight;
          setUnten(nah);
          setSicht(Math.max(0, Math.floor((el.scrollTop - erster) / PH)));
          if (nah) setZahl((z) => (z < w.reels.length ? Math.min(w.reels.length, z + 20) : z));
        }}>
        <div className="inhalt" style={{ height: h }}>
          <Szene html={bild} h={HIMMEL_H + AUSLAUF} />
          <Schnee b={M.B} h={HIMMEL_H} seed="start" />
          <Szene html={text} h={h} />

          {karten.length > 0 && <Tipp x={RE - 64} y={TREFFEN_Y - 34} w={72} h={48} label="Alle Treffen ansehen" onTap={() => nav.go(ORT.treffen)} />}
          {(
            <div className="quer quer--blende" style={{ left: 0, top: KY, width: M.B, height: BERG_H }} role="group" aria-label="Bald: die nächsten Treffen und Spuren von heute, zur Seite wischen">
              <div className="inhalt" style={{ width: Math.max(M.B, reiheK) }}>
                <FerneKette b={Math.max(M.B, reiheK)} h={BERG_H} boden={BODEN} seed="start" />
                <Szene html={bald} h={BERG_H} w={Math.max(M.B, reiheK)} />
                <Tipp x={bx(0, karten.length) - HWA} y={0} w={2 * HWA + 4} h={BERG_H} label="Mit deinen Leuten abmachen: ein Satz, dann ein Link in euren Chat. Nur ihr seht das Treffen." onTap={() => nav.tun(() => nav.push({ k: "einladen" }))} />
                {karten.map((m, i) => (
                  <Tipp
                    key={m.id}
                    x={bx(i + 1) - HW}
                    y={0}
                    w={2 * HW}
                    h={BERG_H}
                    label={`${m.sample ? "Beispiel: " : ""}${m.title}, ${gast ? fmtDay(new Date(m.start)) : `${fmtDay(new Date(m.start))}, ${fmtTime(new Date(m.start))}`}, ${m.region}${m.fuer ? `, nur ${FUER_WORT[m.fuer]}` : ""}, ${m.attendeeIds.includes(ME) ? "du kommst mit" : placesLeft(m) === 1 ? "noch 1 Platz" : `noch ${placesLeft(m)} Plätze`}`}
                    onTap={() => nav.zeigeTreffen(m.id)}
                  />
                ))}
                {karten.map((m, i) => {
                  const sp = spuren.proBerg.get(m.id);
                  if (!sp) return null;
                  const top = BODEN - bergHoehe(m.attendeeIds.length);
                  return (
                    <Tipp key={"spur" + m.id} x={bx(i + 1) - 56} y={top} w={112} h={SCHNEE - top} label={`Spur von ${vorname(sp[0].authorId)} ansehen${sp.length > 1 ? `, und ${sp.length - 1} weitere` : ""}`} onTap={() => nav.zeigeStory(sp[0].authorId)} />
                  );
                })}
                {spuren.rest.map((r, k) => (
                  <Tipp key={"rest" + r.authorId} cx={hx(k)} y={BODEN - SHOCH} w={SSCHRITT} h={SHOCH} label={`${r.authorId === ME ? "Deine Spur" : `Spur von ${vorname(r.authorId)}`}${r.seen ? ", schon gesehen" : ""}`} onTap={() => nav.zeigeStory(r.authorId)} />
                ))}
              </div>
            </div>
          )}

          {woche && (
            <Tipp
              x={R - 8}
              y={RB_Y + 18}
              w={BR + 16}
              h={68}
              label={`Deine Woche: ${woche.runden.length} Treffen, ${woche.leute.length} Menschen, ${woche.neu.length} neu. Zum letzten Treffen und seinem Album`}
              onTap={() => nav.zeigeTreffen(woche.runden[0].id)}
            />
          )}

          {reels.map((r, i) => (i >= sicht - 2 && i <= sicht + 3 ? <Beitrag key={r.id} reel={r} y={erster + i * PH} /> : null))}
        </div>
      </div>

      <Szene html={kopfHell} h={KOPF + 2} style={{ opacity: gerollt ? 0 : 1 }} className="kopf-weich" />
      <Szene html={kopfFest} h={KOPF + 2} style={{ opacity: gerollt ? 1 : 0 }} className="kopf-weich" />
      {zeigen.feld}
      {stand && (
        // Der Satz steht unter den zwei Zeilen auf dem Foto, nicht darauf. Ist das Foto weggerollt, steht er unter dem Kopf.
        <p className="zeile zeile--marke" style={{ left: R, top: gerollt ? KOPF + 8 : 120, maxWidth: BR }} role="status">
          <StandZeile text={stand} />
        </p>
      )}
    </div>
  );
}
