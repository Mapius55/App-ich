// Der Ort «Ich» (AB_ich, AB_buch): oben dein Bild mit der Bergkette. Jedes Treffen ist ein Gipfel,
// ein verpasstes ein Tal, das nur du siehst. Darunter das Notizbuch, deine Beiträge und was du dir gemerkt hast.
// Die Beiträge stehen im Heft nicht an diesem Ort: Im Test suchte man sie hier und fand sie nicht.

import { useMemo, useState } from "react";
import { ME } from "../../domain/types";
import type { Meetup, Page, World } from "../../domain/types";
import { shortName } from "../../domain/rules";
import { fmtDay, fmtTime } from "../../domain/time";
import { addPage } from "../../app/actions";
import { myHistory, myPages, myUpcoming, peopleMet, reelsOf, upcomingMeetups } from "../../app/world";
import { gegendVon, liegtIn } from "../../domain/gegend";
import { Szene, Tipp, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { StandZeile, useAuswahl } from "../bild";
import { teileGipfel } from "../gipfelkarte";
import { AB, BR, INK, INK2, INK3, K3, M, R, RE, RED, WHITE, breite, gesicht, dot, grenze, hash, k3x, kachel, kuerzen, rng, stillOf, stempel, knopf, umbruch, nameFarben, yAt } from "../z";
import { artFarbe, feld, himmelTief, turm } from "../karte";

/**
 * Runde 20 (simuliert): «immer noch ein normales Profil», «die eigene Bergkette als Titelbild, die wächst», «zu viel Weiss».
 * Oben steht jetzt der Himmel der Stunde und darin deine Kette: jedes Treffen ein Gipfel, links das erste, rechts das
 * letzte und höchste, auf ihm du. Ein verpasstes Treffen ist ein Tal (nur du siehst es). Die Lichter am Hang sind die
 * Menschen, die du getroffen hast. Die Farben kommen aus deinem Namen. Wer ein eigenes Bild oben gewählt hat, behält es.
 */
export function eigeneKette(o: {
  n: number;
  taeler: number[];
  lichter: number;
  name: string;
  boden: number;
  ich: (x: number, y: number) => string;
  /** Wie viele bei jedem Treffen dabei waren, das älteste zuerst. */
  runden?: number[];
  /** Offene Treffen in der Gegend: Sie stehen blass in der Ferne, mit einem Licht je Mensch, der kommt. */
  ferne?: { farbe: string; leute: number; wort?: string }[];
}): string {
  const z = rng(hash("kette" + o.name)), k = Math.max(1, Math.min(o.n, 16)), B = M.B, boden = o.boden;
  const [a, b] = nameFarben(o.name);
  const x0 = 14, schritt = (B - 2 * x0) / k;
  // Runde 21 (simuliert): «Wer etwas vorhat, sieht es in der Ferne.» Die nächsten offenen Runden stehen als blasse Berge hinten.
  const ferne = (o.ferne ?? []).slice(0, 3);
  const fernSvg = ferne
    .map((f, i) => {
      const cx = B * (0.2 + 0.3 * i) + (z() - 0.5) * 30, hw = 70 + z() * 20, h = 70 + Math.min(f.leute, 8) * 9, top = boden - 30 - h, fb = boden - 30;
      // Runde 24 (simuliert): Kämme mit Nebengipfeln wie auf Start, keine glatten Bögen.
      const d = turm(cx, hw, fb, h, `fern${i}${o.name}`) + `V${boden}H${(cx - hw).toFixed(1)}Z`;
      const lichter = Array.from({ length: Math.min(f.leute, 6) }, (_, j) => `<circle cx="${(cx + (j - (Math.min(f.leute, 6) - 1) / 2) * 7).toFixed(1)}" cy="${(top - 6).toFixed(1)}" r="1.8" fill="#FFE2A8"/>`).join("");
      // Runde 38 (simuliert): «die Kette ist fast leer und wirkt traurig», «sofort sehen, wo man andere trifft». Ohne eigenes
      // Treffen steht über den Bergen in der Ferne, was dort läuft: so sind die Lichter Menschen, nicht Deko.
      const schild = o.n === 0 && f.wort && i < 1 ? AB.t(cx, top - 16, kuerzen(f.wort, "klein", 2 * hw - 10, true), "klein", { anchor: "middle", fill: WHITE, stark: true, opacity: 0.86 }) : "";
      // Runde 39 (simuliert): «die Pünktchen sehen aus wie eine Ladeanzeige». Mit Schild sagt das Wort, was dort ist.
      // Runde 44 (simuliert): «viele kleine Wörter überlappen fast». Nur noch ein Schild, links, weg vom ersten Gipfel.
      return `<path d="${d}" fill="${f.farbe}" opacity="0.3"/>` + (o.n === 0 ? "" : lichter) + schild;
    })
    .join("");
  // Noch kein Treffen: ein flacher Hügel, und daneben im Nebel der erste Gipfel, der kommt.
  if (o.n === 0) {
    const hx = B * 0.34, top = boden - 64, kx = B * 0.7, ktop = boden - 150;
    const huegel = `M-10 ${boden}C${hx - 150} ${boden - 10} ${hx - 70} ${top} ${hx} ${top}C${hx + 80} ${top} ${hx + 130} ${boden - 30} ${B + 10} ${boden - 18}L${B + 10} ${boden}Z`;
    const kommt = turm(kx, 90, boden, boden - ktop, "kommt" + o.name);
    // Der Punkt sitzt auf dem höchsten Punkt der Kappe (dasselbe Mass wie die Kacheln, siehe turm).
    const [gx, gy] = kommt.slice(1).split("L").map((q) => q.split(" ").map(Number) as [number, number]).reduce((p, q) => (q[1] < p[1] ? q : p));
    return (
      `<defs><linearGradient id="ich-kette" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
      fernSvg +
      // Runde 22 (simuliert): «wie ein leerer Fortschrittsbalken mit gestricheltem Plus». Der Gipfel, der kommt, steht
      // jetzt als heller Schleier im Himmel, wie ein Berg im Nebel, ohne Striche.
      `<defs><linearGradient id="ich-nebel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${WHITE}" stop-opacity="0.32"/><stop offset="1" stop-color="${WHITE}" stop-opacity="0.02"/></linearGradient></defs>` +
      `<path d="${kommt}Z" fill="url(#ich-nebel)"/>` +
      `<path d="${kommt}" fill="none" stroke="${WHITE}" stroke-opacity="0.5" stroke-width="1.6"/>` +
      `<path d="${huegel}" fill="url(#ich-kette)"/>` +
      // Runde 35 (simuliert): «nur durchsichtige Flächen mit Pünktchen, da verstehe ich nichts», «mehr wie mein eigenes
      // Level, mit einem kleinen Avatar». Du stehst jetzt mit deinem Bild auf deinem Hügel, und im Nebel steht in Worten,
      // was dort kommt.
      o.ich(hx, top - 20) +
      dot(gx, gy - 4, 15, WHITE, "ich-k1") +
      AB.ikon("plus", gx, gy - 4, 14, { c: RED, w: 2.6 }) +
      AB.t(gx, gy + 34, "Dein erster", "klein", { anchor: "middle", fill: WHITE, stark: true }) +
      AB.t(gx, gy + 51, "Gipfel", "klein", { anchor: "middle", fill: WHITE, stark: true })
    );
  }
  // Runde 21 (simuliert): «sonst ist es ein Leistungsbalken». Ein Gipfel ist so hoch, wie viele dabei waren, nicht wie
  // viele Treffen es schon sind: Ein Abend zu zweit ist ein Hügel, eine grosse Runde ein hoher Berg.
  const erst = o.n - k;
  const gipfel: [number, number, boolean][] = [];
  for (let i = 0; i < k; i++) {
    const tal = o.taeler.includes(erst + i);
    const leute = o.runden?.[erst + i] ?? 4;
    const h = tal ? 22 + z() * 10 : (52 + Math.min(leute, 10) * 10) * (0.9 + z() * 0.2);
    gipfel.push([x0 + schritt * (i + 0.5) + (z() - 0.5) * schritt * 0.2, boden - h, tal]);
  }
  let d = `M-10 ${boden}L-10 ${boden - 30}`;
  let px = -10, py = boden - 30;
  gipfel.forEach(([gx, gy], i) => {
    const dx = gx - px;
    d += `C${(px + dx * 0.45).toFixed(1)} ${py.toFixed(1)} ${(gx - dx * 0.28).toFixed(1)} ${gy.toFixed(1)} ${gx.toFixed(1)} ${gy.toFixed(1)}`;
    const nx = i < k - 1 ? gipfel[i + 1][0] : B + 10, ny = i < k - 1 ? gipfel[i + 1][1] : boden - 26;
    const sx = (gx + nx) / 2, sy = Math.min(boden - 12, Math.max(gy, ny) + 18 + z() * 22);
    const ex = sx - gx;
    d += `C${(gx + ex * 0.28).toFixed(1)} ${gy.toFixed(1)} ${(sx - ex * 0.45).toFixed(1)} ${sy.toFixed(1)} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
    px = sx;
    py = sy;
  });
  d += `C${px + 30} ${py} ${B} ${boden - 24} ${B + 10} ${boden - 26}`;
  const flaeche = d + `L${B + 10} ${boden}Z`;
  // Die Lichter am Hang: je ein Mensch, höchstens dreissig.
  let lichter = "";
  for (let j = 0; j < Math.min(o.lichter, 30); j++) {
    const x = 12 + z() * (B - 24), y = yAt(d, x);
    if (!Number.isFinite(y) || boden - y < 24) continue;
    lichter += `<circle cx="${x.toFixed(1)}" cy="${(y + 10 + z() * (boden - y - 18)).toFixed(1)}" r="${(1.2 + z() * 0.9).toFixed(1)}" fill="#FFE2A8" opacity="${(0.55 + z() * 0.4).toFixed(2)}"/>`;
  }
  const [lx, ly] = gipfel[k - 1];
  return (
    `<defs><linearGradient id="ich-kette" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
    fernSvg +
    `<path d="${flaeche}" fill="url(#ich-kette)"/>` +
    `<path d="${d}" fill="none" stroke="${WHITE}" stroke-width="1.4" opacity="0.55"/>` +
    lichter +
    gipfel.slice(0, -1).map(([gx, gy, tal]) => (tal ? "" : `<circle cx="${gx.toFixed(1)}" cy="${(gy - 1).toFixed(1)}" r="2.6" fill="${WHITE}"/>`)).join("") +
    // Auf dem letzten Gipfel stehst du: mit Profilbild, sonst als roter Punkt wie auf Start.
    dot(lx, ly - 18, 19, WHITE, "ich-gw") +
    (o.ich(lx, ly - 18) || dot(lx, ly - 18, 16, RED, "ich-gr") + AB.t(lx, ly - 13.5, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" }))
  );
}
type Reiter = "buch" | "beitraege" | "gemerkt";
const REITER: { k: Reiter; wort: string }[] = [
  { k: "buch", wort: "Notizbuch" },
  { k: "beitraege", wort: "Einblicke" },
  { k: "gemerkt", wort: "Gemerkt" },
];
const vorname = (name: string) => name.trim().split(/\s+/)[0] ?? "";
/** Das Bild oben. Rückmeldung aus dem ersten Test: «Das grosse Bild oben schränkt im Profil die Übersicht ein.»
 *  Es war 420 hoch; jetzt 260, und alles darunter rückt um Y nach oben. */
const KOPF = 260, Y = KOPF - 420;
/** Wo das kleine Buch liegt: Von hier geht es beim Aufschlagen auf. */
export const BUCH_Y = Y + 552;
/** So breit liegt das Buch auf dem Bildschirm «Ich». */
export const BUCH_KLEIN = 100;
/** Dasselbe Buch, klein und gross: gleiche Narbung, gleicher Schatten. */
export const buchArt = (blaetter: number) => ({ dicke: grenze(blaetter + 2, 3, 6), weich: 14, wolke: 0.26 });

/**
 * Die Blätter des Notizbuchs auf «Ich» (Runde 18, simuliert: «Handschrift und schräge Blätter wie ein Poesiealbum»,
 * «wie ein Schulheft»). Jedes Blatt ist jetzt eine Karte mit runden Ecken: das Foto vom Treffen randlos, Tag, Titel und
 * wer dabei war weiss im Bild, oben der Gipfelstempel. Keine Schreibschrift, kein Papier. Im Buch selbst bleibt alles.
 */
const BLATT = { b: (BR - 12) / 2, h: 214 };
function karte(x: number, y: number, seed: string, o: { src?: string; oben?: string; titel: string; unten?: string; satz?: string; stempelt?: boolean }): string {
  const { b, h } = BLATT;
  if (!o.src) {
    // Ohne Foto steht der Satz gross auf der Karte.
    const zeilen = umbruch(o.satz || o.unten || "", "titel", b - 32).slice(0, 4);
    return (
      feld(x, y, b, h, 20, AB.SOFT) +
      (o.oben ? AB.t(x + 16, y + 30, o.oben, "klein", { fill: INK2, stark: true }) : "") +
      AB.t(x + 16, y + (o.oben ? 54 : 34), kuerzen(o.titel, "text", b - 32, true), "text", { fill: INK, stark: true }) +
      zeilen.map((z, i) => AB.t(x + 16, y + 96 + i * 26, z, "titel", { fill: INK })).join("") +
      (o.stempelt ? stempel(x + b - 24, y + 24, 13, -12) : "")
    );
  }
  return (
    AB.bild(o.src, x, y, b, h, {
      r: 20, amp: 0, ecke: 0, seed: "ka" + seed,
      ueber:
        AB.hauch(y + h * 0.38, y + h, 0, 0.82) +
        (o.oben ? AB.t(x + 14, y + h - 62, o.oben, "klein", { fill: WHITE, stark: true }) : "") +
        AB.t(x + 14, y + h - 39, kuerzen(o.titel, "text", b - 28, true), "text", { fill: WHITE, stark: true }) +
        (o.unten ? AB.t(x + 14, y + h - 18, kuerzen(o.unten, "klein", b - 28), "klein", { fill: WHITE }) : ""),
    }) + (o.stempelt ? stempel(x + b - 24, y + 24, 13, -12) : "")
  );
}
/** Das leere Album: so hoch liegt es auf «Ich». */
const ALBUM_H = 262;
/**
 * Das Notizbuch, noch leer, liegt offen da (Runde 22, simuliert: «das Notizbuch sollte direkt aufgehen wie ein Album»,
 * «unter der Kette alles weiss», «graue Kachel»). Zwei Seiten aus demselben Nachthimmel wie oben, mit Falz in der Mitte
 * und den Seiten des Buchs darunter. Links dein eigener Berg mit dem roten Plus, rechts klebt, was das Blatt füllen kann.
 */
function leeresAlbum(x: number, y: number, name: string): string {
  const b = BR, h = ALBUM_H, mitte = x + b / 2, cx = x + b / 4, boden = y + 148, top = boden - 84, hw = 58, [f1, f2] = nameFarben(name);
  const grat = turm(cx, hw, boden, boden - top, "ib" + name), d = grat + "Z";
  const z = rng(hash("ib" + name));
  let sterne = "";
  for (let k = 0; k < 16; k++) sterne += `<circle class="funkelt" style="animation-delay:${(z() * 2.4).toFixed(2)}s" cx="${(x + 12 + z() * (b - 24)).toFixed(1)}" cy="${(y + 10 + z() * 80).toFixed(1)}" r="${(0.7 + z() * 0.9).toFixed(1)}" fill="${WHITE}"/>`;
  return (
    `<defs><linearGradient id="ib-nacht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071319"/><stop offset="1" stop-color="#17404A"/></linearGradient>` +
    `<linearGradient id="ib-falz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="0.5" stop-color="#000" stop-opacity="0.5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>` +
    // Der eigene Berg trägt die Farben des eigenen Namens, wie beim Konto.
    `<linearGradient id="ib-farbe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${f1}"/><stop offset="1" stop-color="${f2}"/></linearGradient></defs>` +
    // Die Seiten darunter: zwei Kanten, die unten hervorschauen.
    feld(x + 10, y + 10, b - 20, h, 22, "#17404A", ' opacity="0.3"') +
    feld(x + 5, y + 5, b - 10, h, 22, "#17404A", ' opacity="0.55"') +
    feld(x, y, b, h, 22, "url(#ib-nacht)") +
    `<rect x="${mitte - 18}" y="${y}" width="36" height="${h}" fill="url(#ib-falz)"/>` +
    `<path d="M${mitte} ${y + 6}V${y + h - 6}" stroke="${WHITE}" stroke-opacity="0.1"/>` +
    sterne +
    `<path d="${d}" fill="url(#ib-farbe)"/>` +
    `<path d="${grat}" fill="none" stroke="${WHITE}" stroke-opacity="0.45" stroke-width="2"/>` +
    `<circle cx="${cx}" cy="${top - 2}" r="17" fill="#071319"/><circle cx="${cx}" cy="${top - 2}" r="14.5" fill="${RED}"/>` +
    AB.ikon("plus", cx, top - 2, 14, { c: WHITE, w: 2.4 }) +
    AB.t(x + 18, y + 190, "Dein erstes Blatt", "text", { fill: WHITE, stark: true }) +
    AB.t(x + 18, y + 211, "Nur für dich.", "klein", { fill: WHITE, opacity: 0.8 })
  );
}
/** Das Blatt fürs nächste Treffen: gestrichelt, das Foto des Treffens nur blass. */
function kommtBlatt(m: Meetup, x: number, y: number): string {
  const src = stillOf(m.cover), { b, h } = BLATT;
  return (
    (src ? `<g opacity="0.4">${AB.bild(src, x, y, b, h, { r: 20, amp: 0, ecke: 0, seed: "kb" + m.id })}</g>` : "") +
    feld(x, y, b, h, 20, "none", ` stroke="${INK3}" stroke-width="1.6" stroke-dasharray="6 5"`) +
    AB.t(x + 14, y + 30, "kommt noch", "klein", { fill: INK, stark: true }) +
    AB.t(x + 14, y + h - 58, kuerzen(`${fmtDay(new Date(m.start))} · ${fmtTime(new Date(m.start))}`, "klein", b - 28), "klein", { fill: INK, stark: true }) +
    AB.t(x + 14, y + h - 36, kuerzen(m.title, "text", b - 28, true), "text", { fill: INK, stark: true }) +
    AB.t(x + 14, y + h - 16, "Danach kommt es hierhin.", "klein", { fill: INK2 })
  );
}
/** Was auf einem Blatt klebt, im Kleinen: Datum, Titel, das erste Foto, ein Satz oder wer dabei war. */
function blattInhalt(p: Page, w: World, x: number, y: number): string {
  const m = w.meetups[p.meetupId];
  const datum = m ? new Date(m.start) : p.at ? new Date(p.at) : null;
  const foto = p.items.find((it) => it.kind === "foto");
  const src = foto && foto.kind === "foto" ? stillOf(foto.media) : stillOf(m?.cover);
  const text = p.items.find((it) => it.kind === "text");
  const namen = m ? m.attendeeIds.filter((x) => x !== ME).map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean) : [];
  const satz = text && text.kind === "text" ? text.text : "";
  const unten = satz || (namen.length ? `mit ${namen.slice(0, 3).join(", ")}` : p.items.length ? "" : "noch leer");
  return karte(x, y, p.id, { src: src || undefined, oben: datum && m ? fmtDay(datum) : undefined, titel: p.title || "Freies Blatt", unten, satz, stempelt: !!m });
}

export function Ich() {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const [reiter, setReiter] = useState<Reiter>("buch");
  const zeigen = useAuswahl((slides) => nav.bearbeite(slides));

  const d = useMemo(() => {
    const hist = myHistory(w, now);
    return {
      gipfel: hist.length,
      taeler: hist.map((h, i) => (h.missed ? i : -1)).filter((i) => i >= 0),
      runden: hist.map((h) => h.meetup.attendeeIds.length),
      lichter: peopleMet(w, ME, now),
      pages: myPages(w, s, now),
      naechstes: myUpcoming(w, now)[0],
    };
  }, [w, s, now]);
  const letzte = d.pages[0];
  // Noch leer: Unter dem Notizbuch stehen drei offene Treffen aus deiner Gegend. So ist «Ich» nie nur eine leere Seite.
  const gegend = s.gegend ?? gegendVon(w.users[ME]?.region);
  const vorschlaege = useMemo(
    () => (d.pages.length ? [] : upcomingMeetups(w, now).filter((m) => m.hostId !== ME && !m.attendeeIds.includes(ME) && liegtIn(m.region, gegend)).slice(0, 3)),
    [w, now, d.pages.length, gegend],
  );
  // In der Ferne hinter der eigenen Kette: die eigenen nächsten Treffen, sonst offene Runden aus der Gegend.
  const ferneRunden = useMemo(
    () =>
      [...myUpcoming(w, now), ...upcomingMeetups(w, now).filter((m) => !m.privat && !m.attendeeIds.includes(ME) && liegtIn(m.region, gegend))]
        .map((m) => ({ id: m.id, farbe: artFarbe(m).bg, leute: m.attendeeIds.length, wort: `${fmtDay(new Date(m.start)).split(" ")[0]} · ${m.short || m.title}` }))
        // Zwei Treffen mit gleichem Tag und Namen stünden als Zwilling in der Ferne: nur eines zeigen.
        .filter((f, i, alle) => alle.findIndex((x) => x.id === f.id || x.wort === f.wort) === i)
        .slice(0, 3),
    [w, now, gegend],
  );
  // Die Vorschläge kleben rechts neben dem leeren Blatt, untereinander.
  const VX = R + BR / 2 + 12, VB = RE - 12 - VX, VY = (i: number) => KY + 18 + i * 78;

  const gemerkt = useMemo(
    () => [
      ...s.saved.map((id) => w.reels.find((r) => r.id === id)).filter((r) => !!r).map((r) => ({ id: r.id, bild: r.slides[0], treffen: "", wort: `Einblick: ${r.caption}`, auf: () => nav.zeigeReel(r.id) })),
      ...s.savedMeetups.map((id) => w.meetups[id]).filter((m) => !!m).map((m) => ({ id: m.id, bild: m.cover, treffen: fmtDay(new Date(m.start)), wort: `Treffen: ${m.title}`, auf: () => nav.zeigeTreffen(m.id) })),
    ],
    [s.saved, s.savedMeetups, w, nav],
  );
  const eigene = useMemo(() => reelsOf(w, ME), [w]);
  // Im niedrigen Fenster wird das Bild oben kürzer; alles darunter rückt mit nach oben.
  const ab = Math.min(0, dy);
  const LISTE = Y + 540 + ab, LISTE_H = H - LISTE;
  const gh = Math.max(LISTE_H, 12 + Math.ceil(gemerkt.length / 3) * 124 + 96);
  const eh = Math.max(LISTE_H, 12 + Math.ceil(eigene.length / 3) * 124 + 96);
  const an = REITER.findIndex((r) => r.k === reiter);
  const reiterB = REITER.map((r) => breite(r.wort, "titel", true));
  const reiterX = reiterB.map((_, i) => R + reiterB.slice(0, i).reduce((a, b) => a + b + 28, 0));

  const HIMMEL_H = Y + 484 + ab;
  const kopf = useSzene(() => {
    const eigenes = stillOf(s.me.photo);
    const ich = w.users[ME];
    // Unter dem Namen: der eigene Satz. Ohne Satz steht da, was die Kette bedeutet.
    // Runde 39 (simuliert): «weniger erklären, mehr zeigen». Ohne Gipfel steht nur der Name; das Bild sagt den Rest.
    const linie = d.gipfel === 0 ? "" : d.taeler.length ? "Ein Tal heisst verpasst. Nur du siehst es." : "Jedes Treffen ein Gipfel.";
    const zweite = [s.account ? `@${s.account.username}` : "", s.me.about?.trim() || linie].filter(Boolean).join(" · ");
    const zahl = d.gipfel === 1 ? "1 Gipfel" : `${d.gipfel} Gipfel`;
    const leute = d.lichter === 1 ? "1 Mensch" : `${d.lichter} Menschen`;
    return (
      (eigenes
        ? AB.kopfbild(eigenes, HIMMEL_H, AB.hauch(0, HIMMEL_H, 0.55, 0.2))
        : himmelTief(M.B, HIMMEL_H, now.getHours())) +
      eigeneKette({ n: d.gipfel, taeler: d.taeler, lichter: d.lichter, name: s.account?.username || s.me.name || "", boden: HIMMEL_H, ich: (x, y) => dot(x, y, 18, WHITE, "ich-rand") + gesicht(ich, x, y, { r: 16 }), runden: d.runden, ferne: ferneRunden }) +
      AB.rubrik(d.gipfel ? `${zahl} · ${leute}` : "Deine Kette", { fill: WHITE, opacity: 0.72 }) +
      AB.t(R, 112, kuerzen(shortName(s.me.name) || "Du", "zahl", RE - R - 104), "zahl", { fill: WHITE }) +
      AB.t(R, 136, kuerzen(zweite, "klein", BR), "klein", { fill: WHITE, opacity: 0.8 }) +
      (d.gipfel ? AB.ikon("hinaus", RE - 10, M.rubrikY - 4, 20, { c: WHITE }) : "") +
      AB.t(RE, 112, "Bearbeiten", "text", { stark: true, anchor: "end", fill: WHITE }) +
      // Runde 20 (simuliert): Die Pillen-Reiter wirkten wie ein normales Profil. Jetzt stehen drei Wörter da; das gewählte
      // ist dunkel und trägt den roten Punkt wie unten die Leiste.
      REITER.map((r, i) => AB.t(reiterX[i], Y + 524 + ab, r.wort, "titel", i === an ? { fill: INK } : { fill: INK3 })).join("") +
      dot(reiterX[an] + reiterB[an] / 2, Y + 538 + ab, 3.4, RED, "ich-rt")
    );
  }, [s.me, s.account, w.users, d, reiter, ab, blobs, now.getHours(), HIMMEL_H, ferneRunden]);

  // Runde 8 (simuliert): «Das rote Buch wirkt wie Moleskine-Nostalgie», «lieber lebendige Seiten mit Fotos».
  // Jetzt liegen die letzten Blätter offen da, leicht schräg, mit dem, was darauf klebt. Ein Tipp schlägt das Blatt auf.
  const KY = Y + 566 + ab;
  // Runde 10: Zwischen den Blättern und dem Knopf klaffte eine Lücke. Der Knopf rückt unter die Blätter, höchstens bis an seinen üblichen Ort.
  const KNOPF_Y = Math.min(M.hauptY + dy, KY + (letzte ? BLATT.h : ALBUM_H) + 64);
  const karten = d.pages.slice(0, 2);
  // Ist noch Platz, liegt daneben schon das Blatt fürs nächste eigene Treffen, gestrichelt: Es füllt sich danach.
  const kommt = karten.length < 2 ? d.naechstes : undefined;
  const kartenLage = [
    { x: R, y: KY },
    { x: RE - BLATT.b, y: KY },
  ];
  const buch = useSzene(() => {
    if (!letzte) {
      const leer = leeresAlbum(R, KY, s.account?.username ?? s.me.name ?? "");
      // Ohne Konto gibt es kein Buch. Mit Konto liegt es bereit: Das erste Blatt beginnt, wer es aufschlägt.
      if (!s.account) return leer + AB.t(VX, KY + 48, "Noch kein Blatt.", "titel", { fill: WHITE }) + AB.t(VX, KY + 72, "Nach deinem ersten", "klein", { fill: WHITE, opacity: 0.8 }) + AB.t(VX, KY + 90, "Treffen liegt hier eines.", "klein", { fill: WHITE, opacity: 0.8 });
      return (
        leer +
        vorschlaege
          .map((m, i) => {
            const x = VX, y = VY(i);
            const wann = `${fmtDay(new Date(m.start)).split(" ")[0]} ${fmtTime(new Date(m.start))}`;
            // Runde 18 (simuliert): keine schrägen Fotos mit weissem Rand mehr. Runde Kacheln, Zeit und Titel im Bild.
            // Runde 23 (simuliert): «Rundlauf nach d… abgeschnitten». Der Titel darf jetzt zwei Zeilen haben.
            const zl = umbruch(m.title, "klein", VB - 22, true);
            const titel = zl.length > 2 ? [zl[0], kuerzen(zl.slice(1).join(" "), "klein", VB - 22, true)] : zl;
            return AB.bild(stillOf(m.cover), x, y, VB, 70, { r: 14, amp: 0, ecke: 0, seed: "vb" + m.id, ueber: AB.hauch(y, y + 70, 0.2, 0.85) + AB.t(x + 12, y + (titel.length > 1 ? 24 : 41), wann, "klein", { fill: WHITE }) + titel.map((t, k) => AB.t(x + 12, y + 60 - (titel.length - 1 - k) * 17, t, "klein", { fill: WHITE, stark: true })).join("") });
          })
          .join("") +
        knopf(KNOPF_Y, "Aufschlagen", vorschlaege.length ? "Mit einem Treffen von rechts" : "Das erste Blatt beginnen")
      );
    }
    return (
      (kommt ? kommtBlatt(kommt, kartenLage[karten.length].x, kartenLage[karten.length].y) : "") +
      karten.map((p, i) => blattInhalt(p, w, kartenLage[i].x, kartenLage[i].y)).join("") +
      knopf(KNOPF_Y, "Aufschlagen", `${d.pages.length === 1 ? "Ein Blatt" : `${d.pages.length} Blätter`} · nur du siehst hinein.`)
    );
  }, [letzte, karten, d.pages.length, w, KNOPF_Y, ab, s.account, vorschlaege, KY, blobs, kommt]);

  const kacheln = useSzene(
    () =>
      gemerkt.length === 0
        ? AB.t(R, 46, "Noch nichts gemerkt.", "titel") + AB.t(R, 66, "Das Zeichen dafür steht rechts am Einblick", "klein", { fill: INK3 }) + AB.t(R, 84, "und beim Treffen.", "klein", { fill: INK3 })
        : gemerkt
            .map((g, i) => {
              const x = k3x(i % 3), y = 12 + Math.floor(i / 3) * 124, tr = !!g.treffen;
              return (
                kachel(g.bild, x, y, K3, 116, { ueber: AB.decke(x - 4, y - 4, K3 + 8, 124, tr ? M.schleier + 0.02 : 0) + AB.hauch(y - 4, y + 44, tr ? 0 : 0.42, 0) }) +
                (tr ? AB.ikon("berg", x + 21, y + 22, 18, { c: WHITE }) + AB.t(x + 12, y + 54, g.treffen, "klein", { stark: true, fill: WHITE }) : "") +
                AB.ikon("merken", x + K3 - 17, y + 19, 18, { c: WHITE, voll: true, rand: true })
              );
            })
            .join(""),
    [gemerkt, blobs],
  );

  const beitraege = useSzene(
    () =>
      eigene.length === 0
        ? AB.t(R, 46, "Noch kein Einblick.", "titel") +
          AB.t(R, 66, "Ein Foto oder Video mit einem Satz.", "klein", { fill: INK3 }) +
          AB.t(R, 84, "Er bleibt, bis du ihn entfernst.", "klein", { fill: INK3 }) +
          knopf(M.hauptY + dy - LISTE, "Zeigen", "Foto oder Video wählen.")
        : eigene
            .map((r, i) => {
              const x = k3x(i % 3), y = 12 + Math.floor(i / 3) * 124;
              return kachel(r.slides[0], x, y, K3, 116, { ueber: r.slides[0]?.kind === "video" ? AB.hauch(y - 4, y + 44, 0.42, 0) + AB.ikon("spiel", x + 17, y + 19, 16, { c: WHITE, voll: true }) : "" });
            })
            .join(""),
    [eigene, dy, LISTE, blobs],
  );

  const auf = () => {
    const blatt = letzte ?? addPage(app);
    if (blatt) nav.zeigeNotiz(blatt.id, "buch");
  };
  const offen = !!letzte || !!s.account;
  const [teilt, setTeilt] = useState(false);
  const gipfelTeilen = async () => {
    if (teilt) return;
    setTeilt(true);
    try {
      const wie = await teileGipfel({ name: shortName(s.me.name), gipfel: d.gipfel, leute: d.lichter });
      if (wie === "geladen") app.notice.say("Deine Gipfelkarte ist geladen. Die Täler sind nicht drauf.");
    } catch {
      app.notice.say("Die Karte liess sich nicht zeichnen. Versuch es noch einmal.");
    } finally {
      setTeilt(false);
    }
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{`Ich: ${shortName(s.me.name).replace(/\.$/, "")}, ${d.gipfel} Treffen bisher`}</h1>
      <Szene html={kopf} h={H} />
      {d.gipfel > 0 && <Tipp cx={RE - 10} cy={M.rubrikY - 4} label="Gipfelkarte teilen: deine Bergkette als Bild, ohne Täler" onTap={() => void gipfelTeilen()} className="tipp--oben" />}
      <Tipp x={RE - 100} y={112 - 34} w={108} label="Bearbeiten" onTap={() => nav.open({ k: "ich" })} />
      {REITER.map((r, i) => (
        <Tipp key={r.k} x={reiterX[i] - 12} y={Y + 492 + ab} w={reiterB[i] + 24} h={52} label={r.wort} an={reiter === r.k} onTap={() => setReiter(r.k)} />
      ))}
      {zeigen.feld}
      {reiter === "beitraege" && zeigen.stand && (
        <p className="zeile zeile--marke" style={{ left: R, top: Y + 548 + ab, maxWidth: BR }} role="status">
          <StandZeile text={zeigen.stand} />
        </p>
      )}
      {reiter === "buch" ? (
        <>
          <Szene html={buch} h={H} />
          {offen && <Tipp x={R - 8} y={KNOPF_Y - 28} w={BR} label={letzte ? `Notizbuch aufschlagen: ${letzte.title}. Nur du siehst hinein.` : "Notizbuch aufschlagen und das erste Blatt beginnen"} onTap={auf} />}
          {!letzte && s.account && <Tipp x={R} y={KY} w={BR / 2} h={ALBUM_H} label="Das erste Blatt beginnen" onTap={auf} />}
          {karten.map((p, i) => (
            <Tipp key={p.id} x={kartenLage[i].x} y={kartenLage[i].y} w={BLATT.b} h={BLATT.h} label={`Blatt «${p.title}» aufschlagen`} onTap={() => nav.zeigeNotiz(p.id, "buch")} />
          ))}
          {letzte && kommt && <Tipp x={kartenLage[karten.length].x} y={kartenLage[karten.length].y} w={BLATT.b} h={BLATT.h} label={`Kommt noch: ${kommt.title}, ${fmtDay(new Date(kommt.start))}. Danach klebst du hier`} onTap={() => nav.zeigeTreffen(kommt.id)} />}
          {!letzte && s.account && vorschlaege.map((m, i) => <Tipp key={m.id} x={VX} y={VY(i)} w={VB} h={70} label={`Offenes Treffen: ${m.title}, ${fmtDay(new Date(m.start))}`} onTap={() => nav.zeigeTreffen(m.id)} />)}
        </>
      ) : reiter === "beitraege" ? (
        <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
          <div className="inhalt" style={{ height: eh }}>
            <Szene html={beitraege} h={eh} />
            {eigene.length === 0 && <Tipp x={R - 8} y={M.hauptY + dy - LISTE - 28} w={220} label="Zeigen: Foto oder Video wählen" onTap={zeigen.oeffne} />}
            {eigene.map((r, i) => (
              <Tipp key={r.id} x={k3x(i % 3)} y={12 + Math.floor(i / 3) * 124} w={K3} h={116} label={`Dein Einblick: ${r.caption}. Gross ansehen`} onTap={() => nav.zeigeReel(r.id)} />
            ))}
          </div>
        </div>
      ) : (
        <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
          <div className="inhalt" style={{ height: gh }}>
            <Szene html={kacheln} h={gh} />
            {gemerkt.map((g, i) => (
              <Tipp key={g.id} x={k3x(i % 3)} y={12 + Math.floor(i / 3) * 124} w={K3} h={116} label={g.wort} onTap={g.auf} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
