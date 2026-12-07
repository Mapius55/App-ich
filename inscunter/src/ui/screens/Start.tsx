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
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, TINTE, WHITE, bildnis, breite, dot, gesicht, hash, istDunkel, kuerzen, rng, stillOf, umbruch, GRUND, HAIR, yAt, kopf as farbKopf } from "../z";
import { artFarbe, feld, marke, schneegrenze } from "../karte";
import { Zeichen } from "./Reel";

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
const TREFFEN_Y = FOBEN + 40, KY = TREFFEN_Y + 4, BERG_H = 280, BODEN = BERG_H - 2, HW = 100, BSCHRITT = 176, KARTEN = 8;
const bx = (i: number) => R + HW + i * BSCHRITT;
/** Der Grat eines Bergs (offen) und seine Fläche (geschlossen). */
function grat(cx: number, h: number): string {
  const top = BODEN - h;
  // Eine Kuppe: steil unten, oben breit und rund. So hat der Text darin Platz und die Leute sitzen oben bequem.
  const h6 = BODEN - (BODEN - top) * 0.62;
  return `M${cx - HW} ${BODEN}C${cx - HW * 0.8} ${h6} ${cx - HW * 0.42} ${top} ${cx} ${top}C${cx + HW * 0.42} ${top} ${cx + HW * 0.8} ${h6} ${cx + HW} ${BODEN}`;
}
// Runde 11: Die Berge auf Start waren «nur Farbe mit Text». Jetzt höher, oben mit dem Foto des Treffens wie in der Woche.
const bergHoehe = (n: number) => 196 + Math.min(n, 6) * 5;
const SCHNEE = BODEN - 112;
/** Spuren ohne Treffen: kleine Hügel aus ihrem Foto, hinten im Panorama. */
const SHW = 54, SSCHRITT = 120, SHOCH = 132;
function spurHuegel(cx: number, src: string, wort: string, blass: boolean, seed: string, k: number, neu: boolean): string {
  const top = BODEN - SHOCH, h6 = BODEN - SHOCH * 0.62;
  const d = `M${cx - SHW} ${BODEN}C${cx - SHW * 0.8} ${h6} ${cx - SHW * 0.42} ${top} ${cx} ${top}C${cx + SHW * 0.42} ${top} ${cx + SHW * 0.8} ${h6} ${cx + SHW} ${BODEN}Z`;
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
/**
 * Runde 14 (simuliert): «zwei Berge und viel Weiss», «Berge, die sich nach Tageszeit färben». Hinter der Bergreihe steht
 * der Himmel der Stunde: früh rosa, tags blau, abends orange, nachts dunkel mit Sternen und Mond. Oben läuft er ins Blatt aus.
 */
const HIMMEL = {
  frueh: { hell: ["#F4C3B4", "#FCE9DA"], dunkel: ["#3A2C3C", "#5B4148"] },
  tag: { hell: ["#AFD3F0", "#E6F2FB"], dunkel: ["#1D2C3D", "#2C4054"] },
  abend: { hell: ["#F09A76", "#FADBB5"], dunkel: ["#3C2A2B", "#6B4335"] },
  nacht: { hell: ["#56668F", "#97A6C6"], dunkel: ["#121A2D", "#26314F"] },
} as const;
export function himmelZeit(stunde: number): keyof typeof HIMMEL {
  return stunde >= 5 && stunde < 9 ? "frueh" : stunde >= 9 && stunde < 17 ? "tag" : stunde >= 17 && stunde < 20 ? "abend" : "nacht";
}
function himmel(b: number, stunde: number): string {
  const zeit = himmelZeit(stunde), [oben, unten] = HIMMEL[zeit][istDunkel() ? "dunkel" : "hell"];
  const nacht = zeit === "nacht";
  let sterne = "";
  if (nacht) {
    const z = rng(hash("sterne"));
    for (let k = 0; k < Math.round(b / 22); k++) sterne += `<circle cx="${(z() * b).toFixed(1)}" cy="${(24 + z() * 120).toFixed(1)}" r="${(0.7 + z() * 1.1).toFixed(1)}" fill="#FFFFFF" opacity="${(0.45 + z() * 0.5).toFixed(2)}"/>`;
  }
  // Sonne oder Mond links oben, wo kein Berg steht.
  const licht = nacht
    ? `<circle cx="52" cy="50" r="15" fill="#F4F1E6"/><circle cx="59" cy="45" r="13" fill="${oben}"/>`
    : `<circle cx="52" cy="50" r="30" fill="#FFF4D6" opacity="0.35"/><circle cx="52" cy="50" r="18" fill="#FFF4D6" opacity="${zeit === "tag" ? 0.95 : 0.85}"/>`;
  return (
    `<defs><linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${oben}" stop-opacity="0"/><stop offset="0.22" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/>` +
    `</linearGradient></defs>` +
    `<rect x="0" y="0" width="${b}" height="${BODEN}" fill="url(#himmel)"/>` +
    sterne +
    licht
  );
}
function abmachBerg(): string {
  const cx = bx(0), d = grat(cx, 190), gy = yAt(d, cx);
  return (
    `<path d="${d}Z" fill="${INK}"/>` +
    dot(cx, gy - 18, 22, GRUND, "abm-w") +
    dot(cx, gy - 18, 19, RED, "abm") +
    AB.ikon("plus", cx, gy - 18, 18, { c: WHITE, w: 2.6 }) +
    AB.t(cx, BODEN - 74, "Mit deinen", "titel", { fill: GRUND, anchor: "middle" }) +
    AB.t(cx, BODEN - 51, "Leuten abmachen", "titel", { fill: GRUND, anchor: "middle" }) +
    AB.t(cx, BODEN - 26, "Ein Satz, dann ein Link.", "klein", { fill: HAIR, anchor: "middle" })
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
  o: { tag: string; zeit: string; leute: (User | undefined)[]; mehr: number; frei: number; bild: string; spur: string; spurNeu: boolean; marke: string; dabei: boolean; gast: boolean; neu: boolean; dazu: ReadonlySet<Id>; jetzt: boolean },
): string {
  const f = artFarbe(m), cx = bx(i), hoch = bergHoehe(m.attendeeIds.length), d = grat(cx, hoch), top = BODEN - hoch;
  // Wer seit dem letzten Mal dazukam, trägt einen Ring in der Farbe des Bergs und springt beim Öffnen auf den Gipfel.
  const wachs = o.jetzt && o.dazu.size > 0, warte = (o.neu ? 0.7 : 0.15) + 0.08 * i;
  const sitz: ((x: number, y: number, k: number) => string)[] = o.leute.map((u, k) => (x, y) => {
    const neu = !!u && o.dazu.has(u.id);
    const kopf =
      (neu ? `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="${f.bg}" stroke-width="3"/>` : "") +
      dot(x, y, 16, GRUND, `bw${m.id}${k}`) +
      (o.gast ? farbKopf(u?.id, undefined, x, y, 14, true) : gesicht(u, x, y, { r: 14 }));
    return neu && wachs ? `<g class="landet" style="animation-delay:${(warte + 0.35 + 0.12 * k).toFixed(2)}s">${kopf}</g>` : kopf;
  });
  if (o.dabei) sitz.push((x, y) => dot(x, y, 16, GRUND, `bwi${m.id}`) + dot(x, y, 14, RED, `bi${m.id}`) + AB.t(x, y + 4.5, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" }));
  // Freie Plätze sitzen als leere, gestrichelte Kreise mit auf dem Gipfel. Der letzte zählt, was danach noch frei ist.
  const leer = o.mehr > 0 ? 0 : Math.min(o.frei, 2, 5 - sitz.length);
  for (let k = 0; k < leer; k++) {
    const rest = k === leer - 1 && o.frei > leer ? `+${o.frei - leer + 1}` : "";
    sitz.push((x, y) =>
      dot(x, y, 16, GRUND, `bl${m.id}${k}`) +
      `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${INK3}" stroke-width="1.6" stroke-dasharray="3.5 3.5"/>` +
      (rest ? AB.t(x, y + 4, rest, "klein", { fill: INK2, stark: true, anchor: "middle" }) : ""),
    );
  }
  const c = sitz.length, xs = sitz.map((_, k) => cx + (k - (c - 1) / 2) * 25);
  const leute = sitz.map((zeichne, k) => zeichne(xs[k], yAt(d, xs[k]) - 13, k)).join("");
  const mehr = o.mehr > 0 && c ? AB.t(xs[c - 1] + 22, yAt(d, xs[c - 1]) - 8, `+${o.mehr}`, "klein", { fill: INK2, stark: true }) : "";
  const unten = o.dabei ? "Du kommst" : o.frei === 0 ? "voll" : leer ? "" : `${o.frei} frei`;
  const mk = o.marke ? marke(0, 0, o.marke, { bg: "#0B0C0E", fg: WHITE, opacity: 0.4 }) : null;
  const sp = o.spur ? marke(0, 0, o.spur, { bg: "#FFFFFF", fg: "#0B0C0E" }) : null;
  return (
    `<g class="${o.neu ? "berg berg--neu" : "berg"}" style="animation-delay:${(0.08 * i).toFixed(2)}s">` +
    `<defs><clipPath id="bk${m.id}"><path d="${d}Z"/></clipPath></defs>` +
    (wachs ? `<g class="waechst" style="animation-delay:${warte.toFixed(2)}s">` : "<g>") +
    `<g clip-path="url(#bk${m.id})">` +
    `<path d="${d}Z" fill="${f.bg}"/>` +
    (o.bild ? AB.bild(o.bild, cx - HW, top, 2 * HW, SCHNEE - top + 14, { r: 0, amp: 0, ecke: 0, seed: "bb" + m.id }) : "") +
    `<path d="${schneegrenze(cx, HW, BODEN, SCHNEE)}" fill="${f.bg}"/>` +
    "</g>" +
    (sp ? marke(cx - sp.b / 2, SCHNEE - 30, o.spur, o.spurNeu ? { bg: "#FFFFFF", fg: "#0B0C0E", opacity: 0.94 } : { bg: "#0B0C0E", fg: WHITE, opacity: 0.55 }).svg : "") +
    (mk ? marke(cx - mk.b / 2, SCHNEE - (sp ? 56 : 30), o.marke, { bg: "#0B0C0E", fg: WHITE, opacity: 0.55 }).svg : "") +
    AB.t(cx, BODEN - 90, o.tag, "klein", { fill: f.fg2, stark: true, anchor: "middle" }) +
    AB.t(cx, BODEN - 58, o.zeit, "zahl", { fill: f.fg, anchor: "middle" }) +
    AB.t(cx, BODEN - 34, kuerzen(m.title, "text", 2 * HW - 40, true), "text", { fill: f.fg, stark: true, anchor: "middle" }) +
    (unten ? AB.t(cx, BODEN - 13, unten, "klein", { fill: f.fg2, stark: true, anchor: "middle" }) : "") +
    "</g>" +
    leute +
    mehr +
    "</g>"
  );
}
/** Ein Beitrag: das Bild, der Satz, wer es war und was als Nächstes kommt. Dieselbe Reihenfolge wie auf dem Reel. */
/**
 * Ein Einblick ist ein Blatt aus dem Notizbuch (Runde 13, simuliert: «Standardkarte mit Stockfoto»; das Notizbuch war das
 * stärkste Bild). Das Foto ist eingeklebt, der Satz steht von Hand daneben, wer es war unten. Die drei Zeichen stehen in
 * Tinte auf dem Papier, nicht in einer Kapsel auf dem Bild.
 */
const FX = R + 12, FY = 22, FB = BR - 24, FH = 360, SATZ_Y = FY + FH + 38, ZEILE = 27, AY = SATZ_Y + 2 * ZEILE + 40, PH = AY + 54;
const ZW = 50, zx = (k: number) => RE - 10 - ZW / 2 - (2 - k) * ZW, ZY = SATZ_Y - 6;
const SATZ_B = zx(0) - ZW / 2 - FX - 6;
const T1 = TINTE.INK, T2 = TINTE.INK2, T3 = TINTE.INK3;
const PM = M.tipp / 2;
const pz = (name: "blase" | "merken" | "berg", o: Record<string, unknown> = {}) => AB.ikon(name, PM, PM, 26, { c: T1, w: M.strich.zeichen, ...o });
const P_GIPFEL = [pz("berg"), pz("berg") + `<g class="landet">${dot(PM - 3.25, PM - 13.2, 5.4, RED, "pg")}</g>`];
const P_BLASE = [pz("blase"), pz("blase", { punkte: true })];
const P_MERKEN = [pz("merken"), pz("merken", { voll: true })];
const SCHRAEG = [-0.8, 0.6, -0.4, 0.9];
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
  const weiter = next ? kuerzen(nextLine(next), "klein", BR - 60 - 20) : "";
  // Jedes Blatt liegt ein wenig anders, das Foto darauf schief dagegen.
  const schraeg = SCHRAEG[hash(reel.id) % SCHRAEG.length], fotoSchraeg = -1.4 * schraeg;
  const ky = FY + FH - 18;

  const html = useSzene(() => {
    const wann = seit(reel.takenAt, now), wo = author?.region ?? "";
    const zeilen = umbruch(reel.caption, "titel", SATZ_B).slice(0, 3);
    if (umbruch(reel.caption, "titel", SATZ_B).length > 3) zeilen[2] = kuerzen(zeilen[2] + " …", "titel", SATZ_B);
    return (
      // Das Klebeband oben über dem Foto.
      AB.band(FX + FB / 2, FY + 2, 76, 20, -schraeg * 2, "eb" + reel.id) +
      (reel.slides[akt]?.kind === "video" ? AB.ikon("spiel", FX + 22, FY + 30, 18, { c: WHITE, rand: true, voll: true }) : "") +
      // Ein Lied liegt darüber: Zu hören ist es, wenn der Beitrag gross geöffnet ist.
      (reel.song ? AB.ikon("note", FX + (reel.slides[akt]?.kind === "video" ? 48 : 22), FY + 30, 18, { c: WHITE, rand: true }) : "") +
      (n > 1 ? AB.weg(n, akt, { y: ky, mitte: FX + 16 + ((n - 1) * 14) / 2 }) : "") +
      // Liniertes Papier unter dem Satz, der Satz von Hand.
      [0, 1, 2].map((k) => AB.strecke(R + 4, SATZ_Y + 8 + k * ZEILE, RE - 4, SATZ_Y + 8 + k * ZEILE, { w: 1, c: "#D5DCE4", wackel: 0.3 })).join("") +
      zeilen.map((z, k) => AB.hand(FX + 2, SATZ_Y + k * ZEILE, z, { size: 20, rot: -0.6, fill: T1 })).join("") +
      // Wer es war und was als Nächstes kommt: der Kreis führt zum Menschen, die Zeile zum Treffen.
      gesicht(author, R + 26, AY, { r: 18, fill: "#EEF1F4", ink: T1 }) +
      AB.t(R + 54, AY + (weiter || wo ? -4 : 6), kuerzen(nameZeile, "text", BR - 60 - breite(wann, "klein") - 16, true), "text", { fill: T1, stark: true }) +
      AB.t(RE - 8, AY - 4, wann, "klein", { fill: T3, anchor: "end" }) +
      (weiter
        ? AB.t(R + 54, AY + 15, weiter, "klein", { fill: T2 }) + AB.ikon("weiter", R + 54 + breite(weiter, "klein") + 9, AY + 10.5, 12, { w: 1.8, c: T2 })
        : wo ? AB.t(R + 54, AY + 15, kuerzen(wo, "klein", BR - 60), "klein", { fill: T3 }) : "")
    );
  }, [author, name, nameZeile, reel, akt, n, weiter, now, blobs, schraeg]);

  if (!author) return null;
  const zumMenschen = () => (author.id === ME ? nav.go(ORT.ich) : nav.push({ k: "profil", userId: author.id }));
  const zeichen: [string[], boolean, string, () => void][] = [
    [P_GIPFEL, herz, `Gipfel setzen beim Einblick von ${name}`, () => nav.tun(() => toggleLike(app, reel.id))],
    [P_BLASE, geschrieben, `${geschrieben ? "Antworten lesen und schreiben" : "Antworten"} zum Einblick von ${name}`, () => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))],
    [P_MERKEN, gemerkt, `Einblick von ${name} merken`, () => nav.tun(() => toggleSave(app, reel.id))],
  ];
  return (
    <article className="beitrag" style={{ top: y, height: PH }} aria-label={`Einblick von ${name}: ${reel.caption}`}>
      <div className="papier" style={{ left: R - 6, top: 6, width: BR + 12, height: PH - 22, transform: `rotate(${schraeg}deg)` }} aria-hidden="true" />
      <div className="eingeklebt" style={{ left: FX, top: FY, width: FB, height: FH, transform: `rotate(${fotoSchraeg}deg)` }}>
        <div className="post-bilder" style={{ left: 0, top: 0, width: FB, height: FH }} onScroll={(e) => setAkt(Math.round(e.currentTarget.scrollLeft / FB))} role="group" aria-label={n > 1 ? `${n} Bilder von ${name}, zur Seite rollen` : `Bild von ${name}`} tabIndex={n > 1 ? 0 : -1}>
          {reel.slides.map((m, i) => (
            <div className="post-bild" key={i}>
              {/* Ohne Datei bleibt die Fläche ruhig: kein Zeichen für ein kaputtes Bild. */}
              {stillOf(m) && <img className="voll" src={stillOf(m)} alt={beschreibung(m)} loading="lazy" draggable={false} />}
            </div>
          ))}
        </div>
        <div className="post-schleier" style={{ left: 0, top: 0, width: FB, height: FH }} />
      </div>
      <Szene html={html} h={PH} />
      <Tipp x={FX} y={FY} w={FB} h={FH} label={`Einblick von ${name} gross ansehen: ${reel.caption}`} onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" />
      {zeichen.map(([bild, ist, label, tun], k) => (
        <span key={k}>
          <Zeichen x={zx(k)} y={ZY} aus={bild[0]} an={bild[1]} ist={ist} />
          <Tipp x={zx(k) - ZW / 2} y={ZY - PM} w={ZW} h={M.tipp} label={label} an={k === 1 ? undefined : ist} onTap={tun} />
        </span>
      ))}
      <Tipp cx={R + 26} cy={AY} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
      {next ? (
        <Tipp x={R + 52} y={AY - 28} w={BR - 52} h={56} label={`${nextLine(next)}. Treffen ansehen`} onTap={() => nav.zeigeTreffen(next.id)} />
      ) : (
        <Tipp x={R + 52} y={AY - 28} w={BR - 52} h={56} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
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
  const hx = (k: number) => bx(karten.length) + HW + 24 + SHW + k * SSCHRITT;
  const reiheK = spuren.rest.length ? hx(spuren.rest.length - 1) + SHW + R : bx(karten.length) + HW + R;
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
    return { gross: "Diese Woche draussen", klein: meine ? "Deine Spur steht bei den anderen in den Bergen." : "Schau rein, sag zu, wenn du magst." };
  }, [karten, meine, w.users, now, gast]);

  const bild = useSzene(
    () =>
      AB.rubrik(heute, { fill: INK3 }) +
      AB.t(R, 112, kuerzen(lage.gross, "zahl", BR), "zahl") +
      (stand ? "" : AB.t(R, 134, kuerzen(lage.klein, "klein", BR), "klein", { fill: INK2 })),
    [heute, lage, stand],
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
      himmel(Math.max(M.B, reiheK), now.getHours()) +
      abmachBerg() +
      karten
        .map((m, j) => {
          const wann = new Date(m.start), dabei = m.attendeeIds.includes(ME), frei = placesLeft(m);
          const tag = dayDiff(wann, now) > 6 ? fmtDay(wann) : gross(fmtRelDay(wann, now));
          const marken = [m.sample ? "Beispiel" : "", m.privat ? "Nur ihr" : "", m.fuer ? FUER_WORT[m.fuer] : ""].filter(Boolean);
          const neuDa = dazu.get(m.id) ?? NIEMAND;
          // Wer neu dazukam, sitzt vorne, damit man ihn auch sieht.
          const andere = m.attendeeIds.filter((id) => id !== ME).sort((a, b) => Number(neuDa.has(b)) - Number(neuDa.has(a)));
          const sp = spuren.proBerg.get(m.id) ?? [];
          return berg(m, j + 1, {
            tag: kuerzen(gast ? m.region : [tag, m.region || m.place.split(",")[0]].filter(Boolean).join(" · "), "klein", 2 * HW - 40, true),
            zeit: kuerzen(gast ? tag : fmtTime(wann), "zahl", 2 * HW - 30),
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
          });
        })
        .join("") +
      spuren.rest.map((r, k) => spurHuegel(hx(k), spurBild(r), vorname(r.authorId), r.seen, r.authorId, k, frisch)).join(""),
    [karten, gast, now, w.users, blobs, frisch, spuren, gesehenBeimStart, dazu, jetzt, reiheK],
  );

  const text = useSzene(() => {
    return (
      AB.t(R, TREFFEN_Y, "Bald", "kopf") +
      (karten.length ? AB.t(RE, TREFFEN_Y, "Alle", "text", { fill: RED, stark: true, anchor: "end" }) : "") +
      rueckblick +
      AB.t(R, beitraegeY, "Einblicke", "kopf") +
      (reels.length === 0 ? AB.t(R, erster + 20, "Noch hat niemand etwas gezeigt.", "text", { fill: INK3 }) : AB.t(M.B / 2, ende + 12, alleDa && reels.length >= w.reels.length ? "Das ist alles." : "Mehr kommt …", "klein", { fill: INK3, anchor: "middle" }))
    );
  }, [karten.length, reels.length, beitraegeY, erster, ende, alleDa, w.reels.length, rueckblick, blobs]);

  // Der Kopf: Über dem Foto stehen nur die zwei Zeichen, weiss mit dunklem Rand. Ist das Foto weg, steht die Rubrik auf Weiss.
  // Nachrichten nur mit Konto. Ein roter Punkt, solange etwas ungelesen ist.
  const neu = chat.unread > 0;
  const zeichen = (c: string, rand: boolean) =>
    (gast ? "" : AB.ikon("blase", BLASE_X, M.rubrikY, M.zeichen.mittel, { c, rand }) + (neu ? dot(BLASE_X + 10, M.rubrikY - 10, 5, INK, "neu") : "")) +
    AB.ikon("plus", PLUS_X, M.rubrikY, M.zeichen.mittel, { c, rand }) +
    AB.ikon("lupe", RE - 12, M.rubrikY, M.zeichen.mittel, { c, rand });
  const kopfHell = useSzene(() => zeichen(INK, false), [gast, neu]);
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
          <Szene html={bild} h={FOBEN} />
          <Szene html={text} h={h} />

          {karten.length > 0 && <Tipp x={RE - 64} y={TREFFEN_Y - 34} w={72} h={48} label="Alle Treffen ansehen" onTap={() => nav.go(ORT.treffen)} />}
          {(
            <div className="quer" style={{ left: 0, top: KY, width: M.B, height: BERG_H }} role="group" aria-label="Bald: die nächsten Treffen und Spuren von heute, zur Seite wischen">
              <div className="inhalt" style={{ width: Math.max(M.B, reiheK) }}>
                <Szene html={bald} h={BERG_H} w={Math.max(M.B, reiheK)} />
                <Tipp x={bx(0) - BSCHRITT / 2} y={0} w={BSCHRITT} h={BERG_H} label="Mit deinen Leuten abmachen: ein Satz, dann ein Link in euren Chat. Nur ihr seht das Treffen." onTap={() => nav.tun(() => nav.push({ k: "einladen" }))} />
                {karten.map((m, i) => (
                  <Tipp
                    key={m.id}
                    x={bx(i + 1) - BSCHRITT / 2}
                    y={0}
                    w={BSCHRITT}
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
                    <Tipp key={"spur" + m.id} x={bx(i + 1) - 70} y={top} w={140} h={SCHNEE - top} label={`Spur von ${vorname(sp[0].authorId)} ansehen${sp.length > 1 ? `, und ${sp.length - 1} weitere` : ""}`} onTap={() => nav.zeigeStory(sp[0].authorId)} />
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
