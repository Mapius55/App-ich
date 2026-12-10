// Der Ort «Treffen»: deine Woche (AB_woche), ein Treffen (AB_ski, AB_ton), der Weg dorthin (AB_hinkommen)
// und die Frage danach (AB_danach). Jeder Bildschirm ist so gesetzt wie im Heft «Gestaltungsprinzipien».

import { kalenderEintrag } from "../../domain/kalender";
import { FerneKette, Schnee } from "../ferne";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AppContext } from "../../app/actions";
import type { Id, LineForm, Meetup, Page } from "../../domain/types";
import { ME } from "../../domain/types";
import { FUER_WORT, fuerSatz, isUpcoming, neuHierSatz, placesLeft, placesLine, shortName } from "../../domain/rules";
import { MIN, WEEKDAYS, addDays, dayDiff, dayKey, fmtDay, fmtTime, fmtWhen, startOfDay, weekdayIndex } from "../../domain/time";
import { answerAfter, cancelMeetup, join, leave, setStop, toggleSaveMeetup } from "../../app/actions";
import { rufeAus, rufeEin, rufeStand } from "../../app/rufe";
import type { RufeLage } from "../../app/ports";
import { DEFAULT_STOP } from "../../app/state";
import { myPages, upcomingMeetups } from "../../app/world";
import { ideenOf, nochFehlen, type Idea, type IdeenState } from "../../app/ideen";
import { absagenMitLink, letzterVorname, linkZusage, linkZusageAufloesen, zusagenMitLink } from "../../app/linkgast";
import { gegendVon, liegtIn } from "../../domain/gegend";
import { Feld, Heim, LEISTE, NACH_ZURUECK, ORT, Szene, Tipp, Verweis, Zurueck, kommtNach, useApp, useAppState, useBlobs, useBuehne, useEinmal, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, ZAHLWORT, breite, dot, gesicht, kuerzen, stillOf, yAt, knopf, NEBEN_ZEICHEN, GRUND, kopf as farbKopf, kapsel, umbruch, TINTE, LEUTE_FARBEN, hash } from "../z";
import { artFarbe, bergVerlauf, drinnen, feld, haus, hausDach, hausWand, himmelTief, marke, sitzY, turm } from "../karte";

const vorname = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** «Heute noch»: Treffen, die in den nächsten drei Stunden beginnen. */
const BALD_MIN = 180;

export function useIdeen(aktiv = true): IdeenState {
  const app = useApp();
  const st = ideenOf(app);
  // Die Ideen kommen vom Server: jedes Mal, wenn die Woche zu sehen ist, und dann jede Minute.
  useEffect(() => {
    if (!app.remote || !aktiv) return;
    void st.refresh();
    const t = setInterval(() => document.visibilityState === "visible" && void st.refresh(), 60_000);
    return () => clearInterval(t);
  }, [app, st, aktiv]);
  return useSyncExternalStore(st.subscribe, st.get, st.get);
}

/** «in 40 Min», «in 2 Std», «jetzt» */
function inZeit(start: Date, now: Date): string {
  const min = Math.round((start.getTime() - now.getTime()) / MIN);
  if (min <= 1) return "jetzt";
  if (min < 60) return `in ${min} Min`;
  const h = Math.floor(min / 60), r = min % 60;
  return r < 10 ? `in ${h} Std` : `in ${h} Std ${r}`;
}

/** Der Link zu einem Treffen: die Adresse der App mit «#treffen-<Kennung>». */
export const einladungslink = (id: Id): string => `${location.origin}${location.pathname}#treffen-${id}`;

/** Den Link eines Treffens weitergeben: über das Teilen des Geräts, sonst in die Zwischenablage.
 *  Ein Treffen «Nur deine Leute» lebt von diesem Link: Ohne ihn sieht es niemand. */
export async function treffenTeilen(app: AppContext, m: Meetup): Promise<void> {
  const url = einladungslink(m.id);
  const text = m.privat ? `${m.title}, ${fmtWhen(new Date(m.start))}. Kommst du?` : `${m.title}, ${fmtWhen(new Date(m.start))}, ${m.region}. Kommst du mit?`;
  try {
    if (typeof navigator.share === "function") return await navigator.share({ title: m.title, text, url });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    app.notice.say(m.privat ? "Link kopiert. Schick ihn in euren Chat." : "Link kopiert. Wer ihn öffnet, sieht dieses Treffen.");
  } catch {
    app.notice.say(`Der Link: ${url}`);
  }
}
export const LINK_MUSTER = /^#treffen-([A-Za-z0-9_~-]{3,60})$/;

/** «3 kommen schon»: wie viele zugesagt haben, ohne Namen. */
const kommenZahl = (m: Meetup) => {
  const n = m.attendeeIds.length + (m.gaeste?.length ?? 0);
  return n <= 1 ? "noch niemand sonst" : `${n} kommen schon`;
};

// ====================== Deine Woche ======================
// Runde 8 (simuliert): «Die Liste wirkt wie ein Stundenplan.» Jetzt ist die Woche eine Bergkette zum Wischen, wie «Bald»
// auf Start. Jedes Treffen ist ein Berg: oben sein Foto, unten die Farbe seiner Art mit Zeit und Titel. Wer kommt, sitzt
// auf dem Gipfel, jeder freie Platz ist ein leerer Kreis (statt «8 frei»). Je mehr Leute, desto höher.
// Was weiter weg ist, steht kleiner und im Dunst, wie Berge in der Ferne. Eine Idee ist ein gestrichelter Berg.
// Oben die Woche im Kleinen: je Tag eine winzige Kette, ein Tipp springt hin.

// Runde 18 (simuliert): «spitz wie Zipfelmützen», «schmal wie Grabsteine». Die Berge sind breiter, mit weicheren Flanken,
// und schieben sich weiter ineinander wie eine Kette.
// Runde 22 (simuliert): «3 sind auch ne…» war beim zweiten Berg am Rand abgeschnitten. Die Berge sind etwas schmaler.
// Runde 26 (simuliert): «Zusammen lernen in Café» war rechts abgeschnitten. Etwas schmaler und näher: Zwei Berge stehen ganz im Bild.
// Runde 39 (simuliert): «die zweite Kachel in die erste geschoben und halb abgeschnitten». Die Kacheln stehen jetzt
// nebeneinander mit einer kleinen Fuge, alle gleich breit, und zwei passen ganz ins Bild.
const WK = { oben: 222, hw: 83, fhw: 83, ihw: 83, lhw: 83, ueber: -10, luecke: 28, band: 128, fband: 116 };
type Gipfel =
  | { art: "treffen"; m: Meetup; weg: boolean; cx: number; hw: number; h: number }
  | { art: "idee"; i: Idea; cx: number; hw: number; h: number }
  | { art: "leer"; cx: number; hw: number; h: number };
type WTag = { d: Date; nah: (Meetup | Idea)[]; weg: Meetup[] };

/** Der Grat eines Bergs der Woche: eine Kuppe wie auf Start, unten steil, oben breit. */
function wgrat(cx: number, hw: number, boden: number, h: number): string {
  const top = boden - h, h6 = boden - h * 0.5;
  return `M${cx - hw} ${boden}C${cx - hw * 0.74} ${h6} ${cx - hw * 0.6} ${top} ${cx} ${top}C${cx + hw * 0.6} ${top} ${cx + hw * 0.74} ${h6} ${cx + hw} ${boden}`;
}
/** Ein freier Platz auf dem Gipfel: ein leerer, gestrichelter Kreis. */
// Runde 44 (simuliert): «der Gast-Kreis hat gar keinen Buchstaben und sieht kaputt aus». Im freien Platz steht ein Plus.
const freierPlatz = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GRUND}" stroke="${INK3}" stroke-width="1.6" stroke-dasharray="3.2 3"/>` + `<path d="M${x - r * 0.36} ${y}H${x + r * 0.36}M${x} ${y - r * 0.36}V${y + r * 0.36}" stroke="${INK3}" stroke-width="2" stroke-linecap="round"/>`;
const istTreffen = (z: Meetup | Idea): z is Meetup => "attendeeIds" in z;
/** Ein Titel auf höchstens zwei Zeilen; erst die zweite wird gekürzt. */
function zweiTitel(t: string, max: number, art: "text" | "klein" = "text"): string[] {
  const z = umbruch(t, art, max, true);
  return z.length <= 2 ? z : [z[0], kuerzen(z.slice(1).join(" "), art, max, true)];
}

export function Woche() {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const ideen = useIdeen(nav.tab === ORT.treffen);
  const gast = !s.account;
  const [sicht, setSicht] = useState(0);
  const [jetzt, setJetzt] = useState(false);
  const quer = useRef<HTMLDivElement>(null);
  const frisch = useEinmal("woche", true, 1600);
  // Die Gegend: gewählt, sonst die aus dem Profil. Ohne Gegend zeigt die Woche alles.
  const gegend = s.gegend ?? (s.account ? gegendVon(w.users[ME]?.region) : null);

  const { tage, bald } = useMemo(() => {
    const kommende = upcomingMeetups(w, now);
    // Eigene Treffen (zugesagt oder eingeladen) stehen immer da, mit «du» auf dem Gipfel.
    const mein = kommende.filter((m) => m.attendeeIds.includes(ME));
    const offenAlle = kommende.filter((m) => !m.attendeeIds.includes(ME) && placesLeft(m) > 0);
    const nah = (m: Meetup) => m.hostId === ME || liegtIn(m.region, gegend);
    const offen = offenAlle.filter(nah);
    const heute = startOfDay(now);
    const ideenListe = ideen.list.filter((i) => new Date(i.start) > now && (i.from === ME || liegtIn(i.region, gegend)));
    return {
      bald: offen.filter((m) => new Date(m.start).getTime() - now.getTime() <= BALD_MIN * MIN),
      tage: Array.from({ length: 7 }, (_, i): WTag => {
        const d = addDays(heute, i), key = dayKey(d);
        const amTag = (x: { start: string }) => dayKey(new Date(x.start)) === key;
        const liste: (Meetup | Idea)[] = [...mein.filter(amTag), ...offen.filter(amTag), ...ideenListe.filter(amTag)].sort((p, q) => Date.parse(p.start) - Date.parse(q.start));
        // Was weiter weg ist, steht dahinter im Dunst: So ist die Woche nie leer, und es ist klar, was nah ist.
        return { d, nah: liste, weg: gegend ? offenAlle.filter((m) => amTag(m) && !nah(m)) : [] };
      }),
    };
  }, [w, now, ideen.list, gegend]);
  const zeigtJetzt = jetzt && bald.length > 0;
  const quelle: WTag[] = zeigtJetzt ? [{ d: startOfDay(now), nah: bald, weg: [] }] : tage;

  // Die Masse der Kette: Im niedrigen Fenster werden die Berge flacher, nie schmaler.
  const RH = M.hauptY + dy - 36 - WK.oben, BODEN = RH - 46;
  // Runde 9 und 13: Über den Bergen blieb ein leerer Streifen. Sie reichen jetzt fast bis unter die Woche im Kleinen;
  // wer mehr Leute hat, ist immer noch höher, nur der Abstand ist kleiner. Runde 35 (simuliert): «ein halber Bildschirm
  // leerer Himmel zwischen Woche und Kacheln». Die Kacheln stehen jetzt höher; die Leute machen sie noch höher.
  // Runde 43 (simuliert): «die Kacheln verschieden hoch, wirkt wie ein Fehler». Alle Kacheln sind gleich hoch; wie viele
  // kommen, zeigen die Gesichter oben.
  const KACHEL_H = 400;
  const k = (BODEN - 40) / 410, HOCH = (h: number) => Math.min(h * k, BODEN - 40);
  const lage = useMemo(() => {
    let x = R;
    const reihe = quelle.map((t) => {
      const x0 = x, gipfel: Gipfel[] = [];
      let wegX: number | null = null;
      const setze = (g: Gipfel) => (gipfel.push(g), (x = g.cx + g.hw - WK.ueber));
      for (const z of t.nah) {
        if (istTreffen(z)) setze({ art: "treffen", m: z, weg: false, cx: x + WK.hw, hw: WK.hw, h: HOCH(KACHEL_H) });
        else setze({ art: "idee", i: z, cx: x + WK.ihw, hw: WK.ihw, h: HOCH(KACHEL_H) });
      }
      if (t.weg.length) {
        if (gipfel.length) x += 10;
        wegX = x;
        // Runde 43 (simuliert): «die zweite Kachel kleiner und schief daneben, sieht nach Fehler aus». Weiter weg ist jetzt
        // gleich gross wie nah; den Unterschied sagt nur der Ort unten in der Kachel.
        for (const m of t.weg) setze({ art: "treffen", m, weg: true, cx: x + WK.hw, hw: WK.hw, h: HOCH(KACHEL_H) });
      }
      if (!gipfel.length) setze({ art: "leer", cx: x + WK.lhw, hw: WK.lhw, h: HOCH(KACHEL_H) });
      const x1 = x + WK.ueber;
      x = x1 + WK.luecke;
      return { d: t.d, x0, x1, gipfel, wegX, nah: t.nah.length, weg: t.weg.length };
    });
    return { reihe, breit: Math.max(M.B, x - WK.luecke + R) };
  }, [quelle, k, BODEN]);
  const sichtbar = zeigtJetzt ? -1 : Math.min(sicht, lage.reihe.length - 1);
  // Ist heute nichts los, beginnt die Kette beim ersten Tag mit Bergen: Der erste Blick zeigt, was kommt, nicht eine Lücke.
  const angesprungen = useRef("");
  useLayoutEffect(() => {
    if (zeigtJetzt) return;
    const schluessel = `${gegend ?? ""}|${dayKey(tage[0].d)}`;
    if (angesprungen.current === schluessel) return;
    angesprungen.current = schluessel;
    const leer = (t: WTag) => !t.nah.length && !t.weg.length;
    let i = 0;
    if (!tage[0].nah.length) {
      const nah = tage.findIndex((t) => t.nah.length > 0);
      i = nah >= 0 ? nah : Math.max(0, tage.findIndex((t) => !leer(t)));
    }
    setSicht(i);
    quer.current?.scrollTo({ left: i ? Math.max(0, lage.reihe[i].x0 - R) : 0 });
  }, [tage, lage, gegend, zeigtJetzt]);

  // Fürs Vorlesen: wer auf dem Foto steht, mit Vornamen.
  const wer = (ids: string[]): string => {
    const namen = ids.slice(0, 3).map((id) => vorname(w.users[id]?.name ?? "")).filter(Boolean);
    return namen.length ? `. Es kommen schon ${namen.length > 1 ? `${namen.slice(0, -1).join(", ")} und ${namen.at(-1)}` : namen[0]}${ids.length > 3 ? " und weitere" : ""}` : "";
  };
  const titel = gegend ?? "Überall";
  const titelB = Math.ceil(breite(kuerzen(titel, "zahl", BR - 40), "zahl"));
  const baldWort = zeigtJetzt ? "Ganze Woche" : `Heute noch · ${bald.length}`;
  const baldB = Math.ceil(breite(baldWort, "klein", true));
  const BALD_X = RE - 40;
  // Die Woche im Kleinen: sieben Felder, je Tag eine winzige Kette.
  const SW = BR / 7, sx = (i: number) => R + i * SW, MM = { y: 146, h: 70, boden: 184, wort: 204 };

  // Runde 21: Wie auf Start und Ich steht oben der Himmel der Stunde, vom Rand bis zum Fuss der Berge; die Schrift ist weiss.
  const oben = useSzene(
    () =>
      // Runde 22: «zu viel auf einmal, Sterne, Woche, Berge». Hier stehen nur halb so viele Sterne wie auf Start.
      himmelTief(M.B, WK.oben + BODEN, now.getHours(), 0.5) +
      AB.rubrik(gegend ? "Diese Woche offen in" : "Diese Woche offen", { fill: WHITE, opacity: 0.72 }) +
      (bald.length > 0 ? (zeigtJetzt ? "" : dot(BALD_X - baldB - 10, M.rubrikY - 4, 4, RED, "bald")) + AB.t(BALD_X, M.rubrikY, baldWort, "klein", { stark: true, anchor: "end", fill: WHITE }) : "") +
      AB.ikon("lupe", RE - 12, M.rubrikY - 5, 22, { c: WHITE }) +
      AB.t(R, 112, kuerzen(titel, "zahl", BR - 40), "zahl", { fill: WHITE }) +
      AB.ikon("weiter", R + titelB + 14, 101, 18, { c: WHITE }) +
      AB.t(R, 134, zeigtJetzt ? "Was in den nächsten drei Stunden beginnt." : "Tippen, wo du mitkommen willst.", "klein", { fill: WHITE }) +
      tage
        .map((t, i) => {
          const x = sx(i), an = i === sichtbar, n = Math.min(t.nah.length, 4), f = Math.min(t.weg.length, 4 - n);
          const ms = [...t.nah.slice(0, n), ...t.weg.slice(0, f)];
          const hw = 8, schritt = ms.length > 1 ? Math.min(12, (SW - 14 - 2 * hw) / (ms.length - 1)) : 0, x0 = x + SW / 2 - ((ms.length - 1) * schritt) / 2;
          const huegel = ms.length
            ? ms
                .map((z, j) => {
                  const cx = x0 + j * schritt, hh = istTreffen(z) ? 12 + Math.min(z.attendeeIds.length, 6) * 2.2 : 12, top = MM.boden - hh;
                  const fill = istTreffen(z) ? artFarbe(z).bg : AB.GRAU;
                  return `<path d="M${cx - hw} ${MM.boden}C${cx - hw * 0.7} ${MM.boden - hh * 0.6} ${cx - hw * 0.4} ${top} ${cx} ${top}C${cx + hw * 0.4} ${top} ${cx + hw * 0.7} ${MM.boden - hh * 0.6} ${cx + hw} ${MM.boden}Z" fill="${fill}"${j >= n ? ' opacity="0.42"' : ""}/>`;
                })
                .join("")
            : `<path d="M${x + 12} ${MM.boden}H${x + SW - 12}" stroke="${WHITE}" stroke-width="1" opacity="0.4"/>`;
          return (
            (an ? feld(x + 1, MM.y, SW - 2, MM.h, 16, WHITE, ' fill-opacity="0.16"') : "") +
            huegel +
            AB.t(x + SW / 2, MM.wort, `${WEEKDAYS[weekdayIndex(t.d)]} ${t.d.getDate()}`, "klein", { anchor: "middle", stark: an, fill: WHITE, opacity: an ? 1 : 0.85 })
          );
        })
        .join("") +
      knopf(M.hauptY + dy, "Selbst einladen", "Oder frag erst, wer auch will.", { zeichen: "plus" }),
    [tage, sichtbar, gegend, titel, titelB, bald.length, zeigtJetzt, baldWort, baldB, dy, SW, BODEN, now],
  );

  const kette = useSzene(() => {
    let n = 0;
    const berge = lage.reihe
      .map((t, ti) => {
        const wd = `${WEEKDAYS[weekdayIndex(t.d)]} ${t.d.getDate()}`;
        const rel = zeigtJetzt ? "Heute noch" : dayDiff(t.d, now) === 0 ? "heute" : dayDiff(t.d, now) === 1 ? "morgen" : "";
        const wdB = Math.ceil(breite(zeigtJetzt ? rel : wd, "titel", true));
        const wegNah = t.wegX != null && t.wegX - t.x0 < wdB + 120;
        const unter =
          AB.t(t.x0, BODEN + 32, zeigtJetzt ? rel : wd, "titel") +
          (zeigtJetzt ? "" : AB.t(t.x0 + wdB + 8, BODEN + 32, [rel, wegNah ? (t.nah ? "weiter weg" : "nur weiter weg") : ""].filter(Boolean).join(" · "), "klein", { fill: INK3 })) +
          (t.wegX != null && !wegNah ? AB.t(t.wegX, BODEN + 32, "weiter weg", "klein", { fill: INK3 }) : "");
        return (
          t.gipfel
            .map((g, gi) => {
              const id = `wk${ti}_${gi}`, top = BODEN - g.h;
              // Runde 24 (simuliert): «Torbögen», «Kirchenfenster». Ein Kamm mit Nebengipfeln statt einer Kuppe; Ideen und
              // leere Tage als weiche Hügel, Treffen draussen als Fels, drinnen als Hügel.
              const innen = g.art === "treffen" && drinnen(g.m);
              const d = g.art === "treffen" ? (innen ? haus(g.cx, g.hw, BODEN, g.h, g.m.id) : turm(g.cx, g.hw, BODEN, g.h, g.m.id)) : g.art === "idee" ? turm(g.cx, g.hw, BODEN, g.h, g.i.id) : wgrat(g.cx, g.hw, BODEN, g.h);
              const auf = (svg: string) => `<g class="${frisch ? "berg berg--neu" : "berg"}" style="animation-delay:${(0.06 * n++).toFixed(2)}s">${svg}</g>`;
              const reihe = (kreise: ((x: number, y: number) => string)[], ab: number) => {
                const c = kreise.length;
                return kreise.map((z, j) => ((x: number) => z(x, (innen ? yAt(d, x) : sitzY(d, x, top, j - (c - 1) / 2)) - ab))(g.cx + (j - (c - 1) / 2) * (ab * 1.75 + 2))).join("");
              };
              if (g.art === "leer")
                return auf(
                  `<path d="${d}Z" fill="${AB.SOFT}"/><path d="${d}" fill="none" stroke="${INK3}" stroke-width="1.6" stroke-dasharray="6 5"/>` +
                    dot(g.cx, top - 18, 18, RED, id) +
                    AB.ikon("plus", g.cx, top - 18, 16, { c: WHITE, w: 2.6 }) +
                    AB.t(g.cx, BODEN - 52, "Noch nichts", "text", { stark: true, anchor: "middle", fill: INK2 }) +
                    AB.t(g.cx, BODEN - 30, "Lad zwei Leute ein.", "klein", { anchor: "middle", fill: INK3 }),
                );
              if (g.art === "idee") {
                const x = g.i, mein = x.from === ME, dabei = x.joined.includes(ME), fehlt = nochFehlen(x);
                const wort = mein ? "Deine Idee" : dabei ? "Du bist dabei" : "Ich auch";
                const kreise = [
                  ...x.joined.slice(0, 3).map((pid, j) => (px: number, py: number) => dot(px, py, 14, GRUND, `${id}w${j}`) + (pid === ME ? dot(px, py, 12, RED, `${id}i`) + AB.t(px, py + 4, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" }) : gast ? farbKopf(pid, undefined, px, py, 12, true) : farbKopf(pid, w.users[pid]?.name, px, py, 12))),
                  ...Array.from({ length: Math.min(fehlt, 2) }, () => (px: number, py: number) => freierPlatz(px, py, 12)),
                ];
                return auf(
                  `<path d="${d}Z" fill="${AB.SOFT}"/><path d="${d}" fill="none" stroke="${INK3}" stroke-width="1.6" stroke-dasharray="6 5"/>` +
                    reihe(kreise, 13) +
                    marke(g.cx - 22, BODEN - g.h * 0.62 - 6, "Idee", { bg: INK, fg: GRUND }).svg +
                    AB.t(g.cx, BODEN - 92, fmtTime(new Date(x.start)), "zahl", { anchor: "middle" }) +
                    AB.t(g.cx, BODEN - 64, kuerzen(x.title, "text", 2 * g.hw - 44, true), "text", { stark: true, anchor: "middle" }) +
                    AB.t(g.cx, BODEN - 43, kuerzen(mein ? `noch ${fehlt}, dann findet es statt` : `von ${vorname(w.users[x.from]?.name ?? "jemandem")} · noch ${fehlt}`, "klein", 2 * g.hw - 52), "klein", { fill: INK2, anchor: "middle" }) +
                    AB.t(g.cx, BODEN - 18, wort, "text", { stark: true, anchor: "middle", fill: mein || dabei ? INK3 : RED }),
                );
              }
              const m = g.m, f = artFarbe(m), wann = new Date(m.start), band = WK.band, sy = BODEN - band;
              const bild = stillOf(m.cover);
              const dabei = m.attendeeIds.includes(ME);
              // Runde 16 (simuliert): «Gesichter auf dem Gipfel winzig», «leere Kreise nur, wenn man will». Etwas grösser, und nur ein freier Platz.
              // Runde 41 (simuliert): «die Gesichter grösser, die sind ja das Neue».
              const r = 21;
              const leute = m.attendeeIds.filter((pid) => pid !== ME).sort((a, b) => Number(!!w.users[b]?.avatar) - Number(!!w.users[a]?.avatar)).slice(0, (g.weg ? 2 : 2) - (dabei ? 1 : 0));
              const kreise = [
                ...(dabei ? [(px: number, py: number) => dot(px, py, r + 2, GRUND, `${id}iw`) + dot(px, py, r, RED, `${id}i`) + AB.t(px, py + 4, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" })] : []),
                ...leute.map((pid, j) => (px: number, py: number) => dot(px, py, r + 2, GRUND, `${id}w${j}`) + // Runde 44 (simuliert): «Gegenstände statt Leute auf dem Gipfel». Auf den Kacheln steht der Anfangsbuchstabe, wie auf Start.
                (gast ? farbKopf(pid, undefined, px, py, r, true) : farbKopf(pid, w.users[pid]?.name, px, py, r))),
                // Runde 38 (simuliert): «zu viele Kreise». Höchstens drei auf einem Gipfel; weiter weg kein freier Platz.
                ...Array.from({ length: Math.min(placesLeft(m), 1) }, () => (px: number, py: number) => freierPlatz(px, py, r - 1)),
              ];
              const fuer = m.privat ? "Nur ihr" : m.fuer === "u18" ? "U18" : m.fuer === "ab18" ? "18+" : "";
              // Runde 23 (simuliert): «U18 · Beispiel · Wintert… abgeschnitten». Die gewählte Gegend steht schon oben gross.
              const ort = g.weg ? `${m.region} · weiter weg` : gast ? (gegend && liegtIn(m.region, gegend) ? "" : m.region) : m.place.split(",")[0] || m.region;
              // Runde 16 (simuliert): «U18 nicht als graue Marke mitten im Foto». Für wen es ist, steht jetzt unten bei Ort und «Beispiel».
              // Runde 24 (simuliert): «Skateh…, Olte… abgeschnitten». «Beispiel» steht jetzt als Marke über der Zeit, unten bleibt Platz für den Ort.
              const wo = [g.weg ? "" : fuer, ort].filter(Boolean).join(" · ");
              const bsp = m.sample ? marke(0, 0, "Beispiel", { bg: "#0B0C0E", fg: WHITE }) : null;
              const zeit = zeigtJetzt ? inZeit(wann, now) : fmtTime(wann);
              // Runde 14 (simuliert): «schon auf dem Berg zeigen, ob dort auch andere neu sind». Erst ab zwei (neuHierSatz).
              const neuN = !g.weg && !m.privat && !dabei && (m.neuHier ?? 0) >= 2 ? (m.neuHier ?? 0) : 0;
              const neuWort = `${neuN} sind auch neu`;
              const nk = neuN ? marke(0, 0, neuWort, { bg: "#FFFFFF", fg: "#0B0C0E" }) : null;
              return auf(
                `<defs><clipPath id="${id}"><path d="${d}Z"/></clipPath></defs>` +
                  bergVerlauf(m, `${id}v`, g.cx - g.hw, sy - 10, g.cx + g.hw, BODEN) +
                  `<g clip-path="url(#${id})">` +
                  `<path d="${d}Z" fill="url(#${id}v)"/>` +
                  (bild ? AB.bild(bild, g.cx - g.hw, top, 2 * g.hw, g.h - band + 24, { r: 0, amp: 0, ecke: 0, seed: id }) : "") +
                  (innen ? `<path d="${hausWand(g.cx, g.hw, BODEN, sy)}" fill="url(#${id}v)"/>` + hausDach(g.cx, g.hw, BODEN, g.h, g.m.id, undefined, sy) : `<path d="${hausWand(g.cx, g.hw, BODEN, sy)}" fill="url(#${id}v)"/>`) +
                  "</g>" +
                  reihe(kreise, r - 1) +
                  // Runde 18 (simuliert): «"4 sind auch neu" nach oben zu den Köpfen». Die Marke steht gleich unter dem Gipfel.
                  (nk ? marke(g.cx - nk.b / 2, top + 40, neuWort, { bg: "#FFFFFF", fg: "#0B0C0E", opacity: 0.94 }).svg : "") +
                  (bsp ? marke(g.cx - bsp.b / 2, sy - 34, "Beispiel", { bg: "#0B0C0E", fg: WHITE, opacity: 0.55 }).svg : "") +
                  ((zl: string[]) =>
                        AB.t(g.cx, BODEN - 86, zeit, zeigtJetzt ? "titel" : "zahl", { fill: f.fg, anchor: "middle" }) +
                        zl.map((z, j) => AB.t(g.cx, BODEN - 58 + j * 19, z, "text", { fill: f.fg, stark: true, anchor: "middle" })).join("") +
                        AB.t(g.cx, BODEN - 14, kuerzen(wo, "klein", 2 * g.hw - (g.weg ? 16 : 56)), "klein", { fill: f.fg2, stark: true, anchor: "middle" }))(zweiTitel(m.title, 2 * g.hw - 44)),
              );
            })
            .join("") + unter
        );
      })
      .join("");
    return AB.haar(0, BODEN, lage.breit, INK3) + berge;
  }, [lage, BODEN, frisch, gast, w.users, blobs, zeigtJetzt, now, gegend]);

  const ideeTippen = (x: Idea) => {
    if (x.from === ME) return app.notice.say(`Deine Idee: ${nochFehlen(x)} fehlen noch. Sag es weiter.`);
    nav.tun(() => {
      void ideenOf(app).toggle(x.id).then((wurde) => {
        if (wurde) {
          app.notice.say("Ihr seid drei: Daraus ist ein Treffen geworden.");
          nav.push({ k: "treffen", id: `idee-${x.id}` });
        }
      });
    });
  };
  const springe = (i: number) => {
    setJetzt(false);
    setSicht(i);
    const t = lage.reihe[i];
    const ruhig = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (t) quer.current?.scrollTo({ left: Math.max(0, t.x0 - R), behavior: ruhig ? "auto" : "smooth" });
  };
  const rollt = (e: React.UIEvent<HTMLDivElement>) => {
    if (zeigtJetzt) return;
    const mitte = e.currentTarget.scrollLeft + M.B / 2;
    let i = 0;
    lage.reihe.forEach((t, j) => t.x0 <= mitte && (i = j));
    if (i !== sicht) setSicht(i);
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">Treffen. Deine Woche</h1>
      <Szene html={oben} h={H} />
      <Schnee b={M.B} h={WK.oben + BODEN} seed="woche" />
      {bald.length > 0 && (
        <Tipp
          x={BALD_X - baldB - 22}
          y={M.rubrikY - 26}
          w={baldB + 28}
          h={44}
          an={zeigtJetzt}
          label={zeigtJetzt ? "Wieder die ganze Woche zeigen" : `Heute noch: ${bald.length === 1 ? "ein Treffen beginnt" : `${bald.length} Treffen beginnen`} in den nächsten drei Stunden`}
          onTap={() => {
            setJetzt(!zeigtJetzt);
            quer.current?.scrollTo({ left: 0 });
          }}
        />
      )}
      <Tipp cx={RE - 12} cy={M.rubrikY - 5} label="Treffen suchen" onTap={() => nav.open({ k: "treffensuche" })} />
      <Tipp x={R - 8} y={84} w={titelB + 44} h={44} label={gegend ? `Gegend: ${gegend}. Ändern` : "Gegend wählen: Wo bist du meistens?"} onTap={() => nav.open({ k: "gegend" })} />
      {tage.map((t, i) => (
        <Tipp
          key={i}
          x={sx(i)}
          y={MM.y}
          w={SW}
          h={MM.h}
          an={i === sichtbar}
          label={`${fmtDay(t.d)}: ${t.nah.length} ${gegend ? `in ${gegend}` : "offen"}${t.weg.length ? `, ${t.weg.length} weiter weg` : ""}. Hinspringen`}
          onTap={() => springe(i)}
        />
      ))}
      <div className="quer quer--blende" ref={quer} style={{ left: 0, top: WK.oben, width: M.B, height: RH }} onScroll={rollt} role="group" aria-label="Deine Woche als Bergkette, zur Seite wischen">
        <div className="inhalt" style={{ width: lage.breit }}>
          <FerneKette b={lage.breit} h={RH} boden={BODEN} seed="woche" />
          <Szene html={kette} h={RH} w={lage.breit} />
          {lage.reihe.flatMap((t, ti) =>
            t.gipfel.map((g, gi) => {
              const key = `${ti}-${gi}`, x = g.cx - g.hw + 14, y = BODEN - g.h - 34, bw = 2 * g.hw - 28, bh = g.h + 34;
              if (g.art === "leer")
                return <Tipp key={key} x={x} y={y} w={bw} h={bh} label={`${fmtDay(t.d)}: ${gegend ? `In ${gegend} ist` : "Es ist"} noch nichts offen. Selbst einladen`} onTap={() => nav.tun(() => nav.push({ k: "einladen" }))} />;
              if (g.art === "idee")
                return (
                  <Tipp
                    key={key}
                    x={x}
                    y={y}
                    w={bw}
                    h={bh}
                    an={g.i.joined.includes(ME)}
                    label={`Idee: ${g.i.title}, ${fmtTime(new Date(g.i.start))}. ${g.i.from === ME ? "Deine Idee" : g.i.joined.includes(ME) ? "Du bist dabei. Tippen nimmt es zurück" : "Ich auch"}. Noch ${nochFehlen(g.i)}, dann findet es statt.`}
                    onTap={() => ideeTippen(g.i)}
                  />
                );
              const m = g.m;
              return (
                <Tipp
                  key={key}
                  x={x}
                  y={y}
                  w={bw}
                  h={bh}
                  label={`${m.title}, ${fmtDay(new Date(m.start))} ${zeigtJetzt ? inZeit(new Date(m.start), now) : fmtTime(new Date(m.start))}, ${g.weg ? `weiter weg, ${m.region}, ` : ""}${m.attendeeIds.includes(ME) ? "du bist dabei, " : ""}${placesLeft(m)} frei${wer(m.attendeeIds.filter((pid) => pid !== ME))}`}
                  onTap={() => nav.push({ k: "treffen", id: m.id })}
                />
              );
            }),
          )}
        </div>
      </div>
      <Tipp x={R - 8} y={M.hauptY + dy - 28} w={300} label="Selbst einladen. Oder frag erst, wer auch will." onTap={() => nav.tun(() => nav.push({ k: "einladen" }))} />
    </div>
  );
}

// ====================== Ein Treffen ======================

/** Wo die Linie steht und wo die Menschen darauf: je nach Form, wie im Heft gezeichnet. */
function lage(form: LineForm) {
  if (form === "ski") return { x0: 24, x1: 366, hh: 220, start: 70, schritt: 30 };
  if (form === "g") return { x0: 70, x1: 320, hh: 190, start: 112, schritt: 28 };
  return { x0: 96, x1: 294, hh: 170, start: 128, schritt: 26 };
}
/** Runde 26 (simuliert): «die weisse Linie ist ein spitzes Dreieck über dem Foto», «wie ein Overlay aus einer Foto-App».
 *  Über dem Foto eines Treffens steht jetzt ein Kamm über die ganze Breite wie eine echte Bergkette am Horizont, mit
 *  Haupt- und Nebengipfeln aus seiner Kennung; drinnen weiche Hügel. Die Leute sitzen darauf wie bisher. */
const GIPFEL_Y = 132;
function detailGrat(m: Meetup, g: { hh: number }, base: number): string {
  // Ein Mass (Wunsch Dezember 2026, «nichts harmonisch»): dieselbe Felskappe wie auf den Kacheln, im selben Winkel
  // (Kappe = 0.6 × halbe Breite), drinnen dasselbe Pultdach. Keine Glockenkurve und keine Giebelreihe mehr.
  // Runde 36 (simuliert): Die Linie mitten im Foto wirkte «übers Bild gekritzelt», die Fläche darunter «wie ein Pool».
  // Jetzt ist das Treffen dieselbe Kachel wie auf Start, nur gross: Der Gipfel steht oben (immer bei GIPFEL_Y), darüber
  // der Himmel, und das Foto ist als Berg ausgeschnitten.
  void g;
  const hh = base - GIPFEL_Y;
  return drinnen(m) ? haus(M.B / 2, M.B / 2 + 40, base, hh, m.id) : turm(M.B / 2, M.B / 2 + 40, base, hh, m.id + "d", (M.B / 2) * 0.6);
}
/** Halbmesser der Gesichter auf der Linie eines Treffens (Runde 6: grösser, mit Bild statt Kürzel). */
const LR = 13;

const KEINE: ReadonlySet<Id> = new Set();
/** Wer seit dem letzten Zeichnen neu zugesagt hat. Nach gut einer Sekunde ist wieder niemand «neu». */
function useNeuDa(m: Meetup | undefined): ReadonlySet<Id> {
  const vorher = useRef<{ id: Id; leute: Id[] } | null>(null);
  const [neu, setNeu] = useState<ReadonlySet<Id>>(KEINE);
  const leute = m?.attendeeIds;
  useEffect(() => {
    if (!m || !leute) return;
    const v = vorher.current;
    vorher.current = { id: m.id, leute };
    if (!v || v.id !== m.id) return;
    const dazu = leute.filter((x) => !v.leute.includes(x));
    if (dazu.length) setNeu(new Set(dazu));
  }, [m, leute]);
  useEffect(() => {
    if (!neu.size) return;
    const t = setTimeout(() => setNeu(KEINE), 1100);
    return () => clearTimeout(t);
  }, [neu]);
  return neu;
}

export function Treffen({ id, neu }: { id: Id; neu?: boolean }) {
  const app = useApp();
  // Eben eingeladen: Die Linie zieht sich einmal, dann setzen sich die Leute darauf.
  const frisch = useEinmal(`treffen:${id}`, neu);
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const m = w.meetups[id];
  const gast = !s.account;
  const dabei = !!m && m.attendeeIds.includes(ME);
  const kommt = !!m && isUpcoming(m, now);
  const voll = !!m && placesLeft(m) === 0;
  // Ein Treffen für eine andere Altersgruppe: sichtbar nur, wenn man schon dabei ist oder als Gast. Zusagen geht nicht.
  const fremd = !!m && !!m.fuer && !gast && m.fuer !== s.alter;
  const gemerkt = s.savedMeetups.includes(id);
  // Wer zugesagt hat, kann absagen. Wer einlädt, sagt das ganze Treffen ab: mit einer Rückfrage, weil es für alle wegfällt.
  const meins = !!m && m.hostId === ME;
  const absagen = dabei && kommt;
  // Wer zusagt, während man hinschaut, springt auf die Linie (auch du nach «Ich komm mit»).
  const neuDa = useNeuDa(m);
  // «Nur deine Leute» über den Link: Ein Gast sagt mit dem Vornamen zu, ganz ohne Konto (Befund Runde 4).
  const linkGast = gast && !!m?.privat && kommt && !!app.remote;
  const [gastStand, setGastStand] = useState(0);
  const meineLinkZusage = useMemo(() => (linkGast ? linkZusage(id) : undefined), [linkGast, id, gastStand, m]);
  const [nameFrage, setNameFrage] = useState(false);
  const [gastName, setGastName] = useState(() => letzterVorname());
  const [gastLaeuft, setGastLaeuft] = useState(false);
  const gastZusagen = async () => {
    if (gastLaeuft) return;
    if (!gastName.trim()) return app.notice.say("Schreib zuerst deinen Vornamen.");
    setGastLaeuft(true);
    const ok = await zusagenMitLink(app, id, gastName);
    setGastLaeuft(false);
    if (!ok) return;
    setNameFrage(false);
    setGastStand((x) => x + 1);
    app.notice.say(`Du bist dabei, ${gastName.trim().split(" ")[0]}. Der Treffpunkt steht jetzt da.`);
  };
  const gastAbsagen = async () => {
    if (await absagenMitLink(app, id)) {
      setGastStand((x) => x + 1);
      app.notice.say("Abgesagt.");
    }
  };
  const gastAbsageB = Math.ceil(breite("Absagen", "text", true));
  const gastgeber = m ? shortName(w.users[m.hostId]?.name ?? "") || "Jemand" : "";
  // Runde 4: «Wenn meine Eltern sehen, dass es nur unsere Leute sind.» Ein Satz für daheim, mit Ort, Zeit und wer kommt.
  const elternSagen = async () => {
    if (!m) return;
    const beginn = new Date(m.start), ende = new Date(beginn.getTime() + m.durationMin * MIN);
    const wer = [gastgeber, ...(m.gaeste ?? []).filter((x) => x !== meineLinkZusage?.name)].join(", ");
    const text = `Ich bin ${fmtDay(beginn)} ab ${fmtTime(beginn)} bei «${m.title}»${m.place ? `, ${m.place}` : ""}. Mit ${wer}. Nur wir sehen dieses Treffen. Zurück etwa ${fmtTime(ende)}.`;
    try {
      if (typeof navigator.share === "function") return await navigator.share({ text });
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      app.notice.say("Kopiert. Schick es deinen Eltern.");
    } catch {
      app.notice.say(text);
    }
  };
  // Nachrichten gibt es nur mit dem Server: Die Beispiel-Welt auf dem Gerät hat niemanden, der antwortet.
  const inRunde = !!m && !gast && !!app.remote && !m.sample && (dabei || meins);
  // Das Album: sobald das Treffen begonnen hat. Wer dabei war, sieht und füllt es; sonst niemand.
  const album = !!m && !gast && !!app.remote && !m.sample && !kommt;
  const [sicher, setSicher] = useState(false);
  useEffect(() => {
    if (!sicher) return;
    const t = setTimeout(() => setSicher(false), 6000);
    return () => clearTimeout(t);
  }, [sicher]);
  const absageWort = sicher ? "Wirklich absagen" : "Absagen";
  // Den Link weitergeben: Wer ihn öffnet, landet bei diesem Treffen, auch ohne Konto (dann ohne genauen Ort).
  const teilbar = !!m && !!app.remote && !m.sample && kommt;
  const teilen = () => (m ? treffenTeilen(app, m) : Promise.resolve());
  const absageB = Math.ceil(breite(absageWort, "text", true));
  // Ein fremdes Treffen lässt sich melden: drei Punkte oben, neben dem Teilen.
  const meldbar = !!m && !gast && !!app.remote && !meins;
  const PX = teilbar ? RE - 52 : RE - 12;
  // Bei «Nur deine Leute» steht das Teilen gross auf dem Foto: Der Link ist der einzige Weg hinein.
  const elternPille = gast && !!m?.privat && kommt && !!app.remote && !!(m && linkZusage(m.id));
  const linkPille = teilbar && !!m?.privat && !elternPille;
  // Die Pillen auf dem Foto behalten 14 px, auch wenn die kleine Schrift sonst 15 px hat: sonst stossen sie an «Nur deine Leute».
  const P14 = 14 / 15;
  const ELTERN_B = Math.ceil(breite("Eltern Bescheid", "klein", true) * P14) + 40;
  const LINK_B = Math.ceil(breite("Link teilen", "klein", true) * P14) + 46;
  // Runde 4: Die Kürzel auf der Linie las niemand als «Wer kommt». Darum steht es als Wort auf dem Foto.
  const kommenN = m ? m.attendeeIds.length + (m.gaeste?.length ?? 0) : 0;
  const kommenWort = `${kommenN} ${kommenN === 1 ? "kommt" : "kommen"}`;
  const kommenPille = !!m && !linkPille && !elternPille && kommenN > 0;
  const KOMMEN_B = Math.ceil(breite(kommenWort, "klein", true)) + 44;

  const html = useSzene(() => {
    if (!m) return AB.t(R + NACH_ZURUECK, M.rubrikY, "Treffen", "rubrik", { fill: INK3 }) + AB.t(R, 112, "Dieses Treffen gibt es nicht mehr.", "titel");
    const g = lage(m.form), base = 500 + dy, d = detailGrat(m, g, base), wann = new Date(m.start);
    const andere = m.attendeeIds.filter((x) => x !== ME).slice(0, 6);
    const y = M.hauptY + dy;
    const art = marke(R, 524 + dy, m.group.split(" · ")[0] || artFarbe(m).name, { bg: artFarbe(m).bg, fg: artFarbe(m).fg });
    const artMarke = art.svg, artMarkeB = art.b;
    const haupt = linkGast
      ? meineLinkZusage
        ? knopf(y, "Du bist dabei", `Als ${meineLinkZusage.name} · ohne Konto`, { breit: NEBEN_ZEICHEN })
        : nameFrage
          ? feld(RE - 112, y - 24, 112, 48, 24, RED) +
            AB.t(RE - 56, y + 5, gastLaeuft ? "…" : "Zusagen", "text", { fill: WHITE, stark: true, anchor: "middle" })
          : voll
            ? AB.ring(R + 16, y, 14.8, { c: AB.GRAU }) + AB.t(R + 48, y - 3, "Voll", "titel", { fill: INK3 }) + AB.t(R + 48, y + 15, "Kein Platz mehr frei.", "klein", { fill: INK3 })
            : kapsel(R, y, RE - 44 - R, "Ich komm mit", "ohne Konto")
      : !kommt
      ? album
        ? knopf(y, "Album", dabei ? "Leg deine Fotos dazu." : "Fotos von denen, die dabei waren.", { zeichen: "foto", breit: NEBEN_ZEICHEN })
        : AB.t(R, y + 6, "Das Treffen ist vorbei.", "titel", { fill: INK3 })
      : dabei
        ? knopf(y, "Hinkommen", m.sample ? "Beispiel, nicht echt." : "Du bist dabei.", { breit: NEBEN_ZEICHEN })
        : fremd && m.fuer
          ? AB.ring(R + 16, y, 14.8, { c: AB.GRAU }) + AB.t(R + 48, y - 3, `Nur ${FUER_WORT[m.fuer]}`, "titel", { fill: INK3 }) + AB.t(R + 48, y + 15, kuerzen(fuerSatz(m.fuer, s.alter), "klein", BR - 48), "klein", { fill: INK3 })
        : voll
          ? AB.ring(R + 16, y, 14.8, { c: AB.GRAU }) + AB.t(R + 48, y - 3, "Voll", "titel", { fill: INK3 }) + AB.t(R + 48, y + 15, "Kein Platz mehr frei.", "klein", { fill: INK3 })
          : kapsel(R, y, RE - 44 - R, "Ich komm mit", m.sample ? "Beispiel" : `${placesLeft(m)} frei`);
    return (
      // Der Himmel der Stunde, darin das Foto als Berg ausgeschnitten: dieselbe Form wie die Kacheln, nur gross.
      himmelTief(M.B, 556 + dy, now.getHours(), 0.5) +
      `<defs><clipPath id="tc${m.id}"><path d="${d}V${556 + dy}H-40Z"/></clipPath>` +
      `<linearGradient id="tv${m.id}" x1="0" y1="${GIPFEL_Y}" x2="0" y2="${556 + dy}" gradientUnits="userSpaceOnUse">` +
      `<stop offset="0" stop-color="#071319" stop-opacity="0"/><stop offset="0.72" stop-color="#071319" stop-opacity="0"/>` +
      `<stop offset="1" stop-color="#071319" stop-opacity="0.55"/></linearGradient></defs>` +
      `<g clip-path="url(#tc${m.id})">` +
      `<rect x="0" y="${GIPFEL_Y - 10}" width="${M.B}" height="${566 + dy - GIPFEL_Y}" fill="${artFarbe(m).bg}"/>` +
      (stillOf(m.cover) ? AB.bild(stillOf(m.cover), 0, GIPFEL_Y - 10, M.B, 566 + dy - GIPFEL_Y, { r: 0, amp: 0, ecke: 0, seed: "tb" + m.id }) : "") +
      `<rect x="0" y="${GIPFEL_Y - 10}" width="${M.B}" height="${566 + dy - GIPFEL_Y}" fill="url(#tv${m.id})"/>` +
      (drinnen(m) ? hausDach(M.B / 2, M.B / 2 + 40, base, base - GIPFEL_Y, m.id) : "") +
      "</g>" +
      // Die Art in ihrer Farbe, unten auf dem Foto: dieselbe Farbe wie die Karte auf Start und in der Woche.
      artMarke +
      // «Nur deine Leute»: Wer es sieht, hat den Link. Gleich daneben lässt er sich weitergeben.
      // Runde 50: Steht rechts eine Pille, heisst die Marke kurz «Nur ihr» (wie beim Einladen), damit nichts aneinanderstösst.
      (m.privat ? marke(R + artMarkeB + 6, 524 + dy, linkPille || elternPille ? "Nur ihr" : "Nur deine Leute", { bg: WHITE, fg: TINTE.INK }).svg : "") +
      (kommenPille ? feld(RE - KOMMEN_B, 518 + dy, KOMMEN_B, 34, 17, WHITE) + AB.t(RE - KOMMEN_B + 16, 540 + dy, kommenWort, "klein", { fill: TINTE.INK, stark: true }) + AB.ikon("weiter", RE - 18, 535 + dy, 12, { c: TINTE.INK, w: 1.8 }) : "") +
      (elternPille ? feld(RE - ELTERN_B, 518 + dy, ELTERN_B, 34, 17, WHITE) + AB.t(RE - ELTERN_B + 16, 540 + dy, "Eltern Bescheid", "klein", { fill: TINTE.INK, stark: true, size: 14 }) + AB.ikon("weiter", RE - 18, 535 + dy, 12, { c: TINTE.INK, w: 1.8 }) : "") +
      (linkPille ? feld(RE - LINK_B, 518 + dy, LINK_B, 34, 17, WHITE) + AB.ikon("hinaus", RE - LINK_B + 20, 535 + dy, 16, { c: TINTE.INK }) + AB.t(RE - LINK_B + 34, 540 + dy, "Link teilen", "klein", { fill: TINTE.INK, stark: true, size: 14 }) : "") +
      AB.t(R + NACH_ZURUECK, M.rubrikY, kuerzen(`${m.sample ? "Beispiel · " : ""}${m.fuer ? FUER_WORT[m.fuer] + " · " : ""}${m.group}`, "rubrik", BR - 40 - NACH_ZURUECK), "rubrik", { fill: WHITE }) +
      (teilbar ? AB.ikon("hinaus", RE - 10, M.rubrikY - 4, 20, { c: WHITE }) : "") +
      (meldbar ? [-7, 0, 7].map((d, i) => dot(PX + d, M.rubrikY - 4, 2.4, WHITE, `tp${i}`)).join("") : "") +
      (frisch ? `<g class="zieht">${AB.zug(d)}</g>` : AB.zug(d)) +
      // Die Leute sitzen gross auf der Linie, mit ihrem Bild. Gäste sehen nur Farben: Namen und Gesichter gibt es mit Konto.
      andere.map((pid, i) => {
        const x = g.start + i * g.schritt, yy = yAt(d, x) - LR - 4;
        const kopfSvg = dot(x, yy, LR + 2, WHITE, "lr" + i) + (linkGast ? farbKopf(pid, w.users[pid]?.name, x, yy, LR) : gast ? farbKopf(pid, undefined, x, yy, LR, true) : gesicht(w.users[pid], x, yy, { r: LR }));
        return neuDa.has(pid) ? `<g class="landet">${kopfSvg}</g>` : kommtNach(frisch, 0.2 + i * 0.05, kopfSvg);
      }).join("") +
      // Wer über den Link mit dem Vornamen zusagte, sitzt auch auf der Linie: «Lea lädt ein, Noah kommt» sieht man sofort.
      (m.gaeste ?? []).slice(0, Math.max(0, 6 - andere.length)).map((name, j) => {
        const x = g.start + (andere.length + j) * g.schritt, yy = yAt(d, x) - LR - 4;
        return kommtNach(frisch, 0.2 + (andere.length + j) * 0.05, dot(x, yy, LR + 2, WHITE, "lg" + j) + AB.mensch(x, yy, gast && !linkGast ? "" : (name.trim()[0] ?? "").toUpperCase(), { r: LR, fill: LEUTE_FARBEN[hash(name) % LEUTE_FARBEN.length], ink: WHITE }));
      }).join("") +
      (dabei
        ? ((x: number) => {
            const ich = dot(x, yAt(d, x) - LR - 4, LR + 2, WHITE, "lri") + dot(x, yAt(d, x) - LR - 4, LR, RED, "ich" + m.id) + AB.t(x, yAt(d, x) - LR + 1, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" });
            return neuDa.has(ME) ? `<g class="landet">${ich}</g>` : kommtNach(frisch, 0.2 + andere.length * 0.05, ich);
          })(g.start + (andere.length + Math.min((m.gaeste ?? []).length, Math.max(0, 6 - andere.length))) * g.schritt)
        : "") +
      AB.t(R, 592 + dy, kuerzen(m.title, "titel", BR - (absagen ? absageB + 20 : meineLinkZusage ? gastAbsageB + 20 : 0)), "titel") +
      (absagen ? AB.t(RE, 592 + dy, absageWort, "text", { stark: true, anchor: "end" }) : "") +
      (meineLinkZusage ? AB.t(RE, 592 + dy, "Absagen", "text", { stark: true, anchor: "end" }) : "") +
      AB.t(R, 628 + dy, fmtWhen(wann), "zahl") +
      AB.t(R, 654 + dy, kuerzen(linkGast && !(meineLinkZusage && m.place) ? `${gastgeber} lädt dich ein · ${kommenZahl(m)}` : gast && !(meineLinkZusage && m.place) ? [m.region, kommenZahl(m)].filter(Boolean).join(" · ") : m.place, "text", BR, true), "text", { stark: true }) +
      (linkGast && meineLinkZusage
        ? AB.t(R, 674 + dy, kuerzen(`Es kommen: ${[gastgeber, ...(m.gaeste ?? [])].join(", ")}`, "klein", BR), "klein", { fill: INK3 })
        : (gast && !meineLinkZusage) || sicher
        ? AB.t(R, 674 + dy, gast ? kuerzen(linkGast ? (nameFrage ? "Nur dein Vorname, kein Konto nötig." : "Den Treffpunkt siehst du, sobald du zusagst.") : "Treffpunkt und Namen siehst du mit Konto.", "klein", BR) : "Das Treffen fällt dann für alle weg.", "klein", { fill: sicher ? INK : INK3, stark: sicher })
        : // Was man wissen muss, steht ganz da: höchstens zwei Zeilen, erst die zweite wird gekürzt.
          // Runde 4: Wer schüchtern ist, will wissen, ob andere auch allein kommen. Das steht zuerst.
          zweiZeilen([neuHierSatz(m), m.facts || (meins && kommt ? (m.privat ? "Du lädst ein. Nur wer den Link hat, sieht es." : `Du lädst ein. ${placesLine(m)}.`) : "")].filter(Boolean).join(" ")).map((z, i) => AB.t(R, 674 + i * 17 + dy, z, "klein", { fill: INK3 })).join("")) +
      haupt +
      // Wer zugesagt hat, ist in der Runde: die Sprechblase daneben führt in ihr Gespräch.
      (inRunde ? AB.ikon("blase", RE - 68, y, 24) : "") +
      (linkGast ? "" : AB.ikon("merken", RE - 12, y, 24, { voll: gemerkt }))
    );
  }, [m, gast, dabei, kommt, voll, fremd, s.alter, gemerkt, absagen, absageWort, absageB, sicher, meins, dy, blobs, w.users, inRunde, teilbar, album, frisch, meldbar, PX, linkPille, LINK_B, kommenPille, kommenWort, KOMMEN_B, linkGast, meineLinkZusage, nameFrage, gastLaeuft, gastAbsageB, gastgeber, elternPille, ELTERN_B, neuDa]);

  const mit = () => {
    const r = join(app, id);
    if (r === "dabei") nav.push({ k: "hinkommen", id, neu: true });
    else if (r === "alter" && m?.fuer) app.notice.say(fuerSatz(m.fuer, s.alter));
  };
  // Die Menschen auf der Linie sind eine Tippfläche: Sie öffnet «Wer kommt» mit Namen.
  const andereZahl = m ? Math.min(6, m.attendeeIds.filter((x) => x !== ME).length) : 0;
  const gForm = m ? lage(m.form) : null;
  const g0 = gForm?.start ?? 0, gSchritt = gForm?.schritt ?? 0;
  const leuteY = m && gForm ? yAt(detailGrat(m, gForm, 500 + dy), g0 + ((andereZahl - 1) * gSchritt) / 2) - LR - 4 : 0;

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{m ? `${m.title}. ${m.sample ? "Beispiel-Treffen zum Ausprobieren, es findet nicht echt statt. " : ""}${fmtWhen(new Date(m.start))}. ${gast ? `${m.region}, ${kommenZahl(m)}. Den genauen Treffpunkt siehst du mit Konto.` : `${m.place}. ${m.facts}`}` : "Treffen"}</h1>
      <Szene html={html} h={H} />
      <Zurueck hell={!!m} />
      {linkGast && !meineLinkZusage && !nameFrage && !voll && <Tipp x={R - 4} y={M.hauptY + dy - 28} w={RE - 44 - R + 8} label={`Ich komm mit, ohne Konto. ${placesLine(m!)}`} onTap={() => setNameFrage(true)} />}
      {linkGast && !meineLinkZusage && nameFrage && (
        <>
          <Feld x={R} y={M.hauptY + dy - 24} w={BR - 124} h={48} wert={gastName} onWert={(v) => setGastName(v.slice(0, 30))} label="Dein Vorname" leer="Dein Vorname" art="feld--stark" max={30} onLos={() => void gastZusagen()} />
          <Tipp x={RE - 116} y={M.hauptY + dy - 28} w={120} h={56} label="Zusagen" onTap={() => void gastZusagen()} />
        </>
      )}
      {linkGast && meineLinkZusage && (
        <>
          <Tipp x={R - 4} y={M.hauptY + dy - 28} w={RE - 44 - R + 8} label="Du bist dabei. Ein Konto machen, für Chat und Album" onTap={() => nav.tun(() => { if (join(app, id) === "dabei") linkZusageAufloesen(app, id); })} />
          <Tipp x={RE - gastAbsageB - 12} y={592 + dy - 34} w={gastAbsageB + 20} label="Absagen: Du kommst doch nicht" onTap={() => void gastAbsagen()} />

        </>
      )}
      {!linkGast && m && kommt && (dabei || !voll) && (
        <Tipp x={R - 4} y={M.hauptY + dy - 28} w={RE - 44 - R + 8} label={dabei ? "Hinkommen. Du bist dabei." : fremd && m.fuer ? `Nur ${FUER_WORT[m.fuer]}. ${fuerSatz(m.fuer, s.alter)}` : `Ich komm mit. ${placesLine(m)}`} onTap={() => (dabei ? nav.push({ k: "hinkommen", id }) : nav.tun(mit))} />
      )}
      {absagen && (
        <Tipp
          x={RE - absageB - 12}
          y={592 + dy - 34}
          w={absageB + 20}
          label={meins ? (sicher ? "Wirklich absagen: Das Treffen fällt für alle weg" : "Dein Treffen absagen") : "Absagen: Du kommst doch nicht"}
          onTap={() => {
            if (!meins) {
              leave(app, id);
              // Runde 2: Viele fürchteten das Tal schon beim Absagen. Es kommt nur, wer zusagt und ohne Absage fehlt.
              return app.notice.say("Abgesagt. Vorher absagen hinterlässt kein Tal.");
            }
            if (!sicher) return setSicher(true);
            if (cancelMeetup(app, id)) {
              app.notice.say("Dein Treffen ist abgesagt.");
              nav.pop();
            }
          }}
        />
      )}
      {m && !gast && andereZahl > 0 && <Tipp x={g0 - 28} y={leuteY - 28} w={Math.max(56, andereZahl * gSchritt + 30)} h={56} label={`Wer kommt: ${andereZahl === 1 ? "eine Person" : `${andereZahl} Leute`} ansehen`} onTap={() => nav.open({ k: "dabei", meetupId: id })} />}
      {m && !linkGast && <Tipp cx={RE - 12} cy={M.hauptY + dy} label="Treffen merken" an={gemerkt} onTap={() => nav.tun(() => toggleSaveMeetup(app, id))} />}
      {inRunde && <Tipp cx={RE - 68} cy={M.hauptY + dy} label="Gespräch der Runde" onTap={() => nav.open({ k: "gespraech", key: `t:${id}` })} />}
      {album && <Tipp x={R - 8} y={M.hauptY + dy - 28} w={BR - 100} label={dabei ? "Album. Leg deine Fotos dazu." : "Album ansehen"} onTap={() => nav.open({ k: "album", meetupId: id })} />}
      {teilbar && <Tipp cx={RE - 10} cy={M.rubrikY - 4} label="Einladungslink teilen" onTap={() => void teilen()} />}
      {kommenPille && <Tipp x={RE - KOMMEN_B - 4} y={513 + dy} w={KOMMEN_B + 8} h={44} label={`Wer kommt: ${kommenWort}`} onTap={() => (gast ? nav.tun(() => undefined) : nav.open({ k: "dabei", meetupId: id }))} />}
      {elternPille && <Tipp x={RE - ELTERN_B - 4} y={513 + dy} w={ELTERN_B + 8} h={44} label="Eltern Bescheid sagen: Ort, Zeit und wer kommt als Text teilen" onTap={() => void elternSagen()} />}
      {linkPille && <Tipp x={RE - LINK_B - 4} y={513 + dy} w={LINK_B + 8} h={44} label="Link teilen: Nur wer ihn hat, sieht dieses Treffen." onTap={() => void teilen()} />}
      {meldbar && m && <Tipp cx={PX} cy={M.rubrikY - 4} label="Mehr: Treffen melden" onTap={() => nav.open({ k: "melden", art: "treffen", sache: m.id, wen: m.hostId, was: "Treffen" })} />}
    </div>
  );
}

// ====================== Hinkommen ======================

/** Ein Link in den Fahrplan von search.ch: von der eigenen Haltestelle (wenn bekannt) zum Ziel, Ankunft bis zur Zeit. */
export function fahrplanLink(von: string, nach: string, an: Date): string {
  const zwei = (n: number) => String(n).padStart(2, "0");
  const q = new URLSearchParams();
  if (von) q.set("from", von);
  q.set("to", nach);
  q.set("date", `${zwei(an.getDate())}.${zwei(an.getMonth() + 1)}.${an.getFullYear()}`);
  q.set("time", `${zwei(an.getHours())}:${zwei(an.getMinutes())}`);
  q.set("time_type", "arrival");
  return `https://search.ch/fahrplan/?${q.toString()}`;
}
/** Höchstens zwei Zeilen kleiner Schrift über die ganze Breite; was nicht passt, endet mit «…». */
function zweiZeilen(text: string): string[] {
  const z = umbruch(text, "klein", BR);
  return z.length <= 2 ? z : [z[0], kuerzen(z.slice(1).join(" "), "klein", BR)];
}

/** Was die Zeile «Aufs Telefon» sagt: Titel und eine Zeile darunter. */
const RUF: Record<RufeLage, [string, string]> = {
  an: ["Ist an", "Eine Stunde vorher und bei Nachrichten."],
  aus: ["Einschalten", "Eine Stunde vorher und bei Nachrichten."],
  abgelehnt: ["Im Browser blockiert", "Erlaube Mitteilungen in den Einstellungen."],
  homescreen: ["Erst auf den Home-Bildschirm", "Teilen, dann «Zum Home-Bildschirm». Dann geht es."],
  "geht-nicht": ["Geht hier nicht", "Der Kalender unten erinnert dich trotzdem."],
};

/** Ein Schalter wie im Telefon: an ist die Spur rot und der Knopf rechts. */
function schalter(x: number, y: number, an: boolean): string {
  return AB.flaeche(x, y - 14, 46, 28, an ? RED : AB.GRAU, { r: 14 }) + `<circle cx="${an ? x + 32 : x + 14}" cy="${y + 1}" r="11.5" fill="#000000" fill-opacity="0.14"/><circle cx="${an ? x + 32 : x + 14}" cy="${y}" r="11" fill="#FFFFFF"/>`;
}

export function Hinkommen({ id, neu }: { id: Id; neu?: boolean }) {
  const app = useApp();
  // Eben zugesagt: Der Weg zieht sich einmal von dir bis zum Treffpunkt, die Halte kommen nacheinander.
  const frisch = useEinmal(`hinkommen:${id}`, neu);
  const s = useAppState();
  const w = useWorld();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const m = w.meetups[id];
  const [aendert, setAendert] = useState(false);
  const [halt, setHalt] = useState(s.stop);
  const X = R + 12;

  // Unter dem Bild liegt der Weg in einer Rolle: Im niedrigen Fenster lässt er sich schieben, statt hinter der Leiste zu enden.
  // Die Zeilen unter dem Weg beginnen gleich nach seinem Ende: Ohne Umsteigen ist er kürzer, dann rücken sie nach.
  const K = (m?.way ? 438 : 364) + 64 - 566;
  const WEG = 190, WEG_H = LEISTE.oben + dy - WEG, wegH = Math.max(WEG_H, 1008 + K - WEG + 40);

  // Aufs Telefon: Rufe eine Stunde vorher, und wenn dir jemand schreibt (Web Push).
  const mitKonto = !!s.account && !!app.remote && !!app.rufe;
  const [ruf, setRuf] = useState<RufeLage>("aus");
  useEffect(() => {
    if (mitKonto) void rufeStand(app).then(setRuf);
  }, [app, mitKonto]);
  const rufLage: RufeLage = mitKonto ? ruf : "geht-nicht";
  const rufTippen = async () => {
    if (rufLage !== "an" && rufLage !== "aus") return app.notice.say(RUF[rufLage][1]);
    try {
      const neu = rufLage === "an" ? await rufeAus(app) : await rufeEin(app);
      setRuf(neu);
      app.notice.say(neu === "an" ? "An. Eine Stunde vorher meldet sich dein Telefon." : rufLage === "an" ? "Aus. Dein Telefon bleibt still." : neu === "aus" ? "Nicht erlaubt. Tippe noch einmal, wenn du willst." : RUF[neu][1]);
    } catch {
      app.notice.say("Das hat nicht geklappt. Versuch es noch einmal.");
    }
  };
  // Sicher unterwegs: einem Menschen ausserhalb der App sagen, wo man ist und wann man zurück sein will.
  const sagen = async () => {
    if (!m) return;
    const beginn = new Date(m.start), ende = new Date(beginn.getTime() + m.durationMin * MIN);
    const text = `Ich bin ${fmtDay(beginn)} ab ${fmtTime(beginn)} bei «${m.title}», ${m.place}. Zurück etwa ${fmtTime(ende)}.`;
    try {
      if (typeof navigator.share === "function") return await navigator.share({ text });
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      app.notice.say("Kopiert. Schick es, wem du willst.");
    } catch {
      app.notice.say(text);
    }
  };

  // Erinnern ohne Push: ein Eintrag für den eigenen Kalender, der eine Stunde vorher meldet.
  const erinnern = () => {
    if (!m) return;
    const ics = kalenderEintrag({ ...m, url: m.sample ? undefined : einladungslink(m.id) });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${m.title.toLowerCase().replace(/[^a-z0-9äöü]+/g, "-").replace(/^-|-$/g, "") || "treffen"}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    app.notice.say("Öffne die Datei: Dein Kalender erinnert dich eine Stunde vorher.");
  };

  const html = useSzene(() => {
    if (!m) return AB.t(R + NACH_ZURUECK, M.rubrikY, "Hinkommen", "rubrik", { fill: INK3 });
    const beginn = new Date(m.start);
    return (
      AB.kopfbild(stillOf(m.cover), 176, AB.decke(0, 0, M.B, 190)) +
      // Wer eben zugesagt hat, liest zuerst, dass es gilt.
      AB.t(R + NACH_ZURUECK, M.rubrikY, `Du kommst mit · ${fmtDay(beginn)}`, "rubrik", { fill: WHITE }) +
      AB.t(R, 150, kuerzen(m.title, "titel", BR), "titel", { fill: WHITE })
    );
  }, [m, blobs]);

  // Ehrlich: keine erfundenen Minuten. Was feststeht, ist der Treffpunkt und die Zeit; den Weg dorthin sucht der Fahrplan.
  const eigenerHalt = s.stop !== DEFAULT_STOP;
  const fahrt = m?.way;
  const ziel = m ? (fahrt ? (fahrt.to.includes(",") || fahrt.to === m.region ? fahrt.to : `${m.region}, ${fahrt.to}`) : m.region) : "";
  const ankunft = m ? new Date(new Date(m.start).getTime() - (fahrt?.wait ?? 10) * MIN) : new Date();
  const fahrplan = m ? fahrplanLink(eigenerHalt ? s.stop : "", ziel, ankunft) : "https://search.ch/fahrplan/";
  const weg = useSzene(() => {
    if (!m) return "";
    const beginn = new Date(m.start);
    const andere = m.attendeeIds.filter((x) => x !== ME).slice(0, 2);
    const namen = andere.map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean);
    const stop = (y: number, zeit: string, a: string, b: string) =>
      AB.ring(X, y, 5, { fill: GRUND, seed: "h" + y }) + AB.t(60, y + 5, zeit, "text", { stark: true }) + AB.t(116, y + 5, kuerzen(a, "text", RE - 116 - 44, true), "text", { stark: true }) + (b ? AB.t(116, y + 24, kuerzen(b, "klein", RE - 116), "klein", { fill: INK2 }) : "");
    // Alle Höhen in der Rolle: wie im Heft, weniger die Höhe des Bildes.
    const o = -WEG;
    const ende = fahrt ? 438 : 364;
    return (
      AB.t(R, 242 + o, fmtTime(beginn), "zahl") +
      AB.t(116, 225 + o, "geht es los", "titel") +
      AB.t(116, 243 + o, kuerzen(fmtDay(beginn), "klein", RE - 116), "klein", { fill: INK2 }) +
      (frisch ? `<g class="zieht-ab">${AB.strecke(X, 292 + o, X, ende + o, { w: M.strich.zeichen, wackel: 0.7, spitz: [false, false] })}</g>` : AB.strecke(X, 292 + o, X, ende + o, { w: M.strich.zeichen, wackel: 0.7, spitz: [false, false] })) +
      dot(X, 292 + o, 7, RED, "hk") +
      AB.t(116, 297 + o, eigenerHalt ? kuerzen(`ab ${s.stop}`, "text", RE - 116 - 40, true) : "Von dir aus", "text", { stark: true }) +
      AB.t(116, 316 + o, kuerzen("Den Weg zeigt der Fahrplan unten.", "klein", RE - 116), "klein", { fill: INK2 }) +
      (fahrt ? kommtNach(frisch, 0.1, stop(364 + o, `bis ${fmtTime(ankunft)}`, `an ${fahrt.to}`, `zum Beispiel mit ${fahrt.line} · dann etwa ${fahrt.wait} Min. bis zum Treffpunkt`)) : "") +
      kommtNach(frisch, 0.2, stop(ende + o, fmtTime(beginn), m.place.split(",")[0], namen.length ? `mit ${namen.join(" und ")}` : "") +
        andere.map((x, i) => farbKopf(x, w.users[x]?.name, RE - 8 - (andere.length - 1 - i) * 22, ende - 4 + o, 8)).join("")) +
      feld(R - 12, 574 + K + o, BR + 24, 72, 20, AB.SOFT) +
      AB.t(R, 594 + K + o, "Deine Haltestelle", "klein", { fill: INK2 }) +
      (aendert ? "" : AB.t(R, 614 + K + o, eigenerHalt ? kuerzen(s.stop, "text", BR - 80, true) : "Noch keine", "text", { stark: true, fill: eigenerHalt ? INK : INK3 })) +
      AB.t(RE, 614 + K + o, aendert ? "Fertig" : eigenerHalt ? "Ändern" : "Setzen", "text", { stark: true, anchor: "end" }) +
      AB.t(R, 633 + K + o, eigenerHalt ? "Nur die App kennt ihn." : "Deine Haltestelle. Dann sucht der Fahrplan ab dort.", "klein", { fill: INK2 }) +
      feld(R - 12, 662 + K + o, BR + 24, 80, 20, AB.SOFT) +
      AB.t(R, 682 + K + o, "Verbindung", "klein", { fill: INK2 }) +
      AB.t(R, 702 + K + o, `Im Fahrplan: an bis ${fmtTime(ankunft)}`, "text", { stark: true }) +
      AB.ikon("hinaus", RE - 9, 697 + K + o, 18) +
      AB.t(R, 730 + K + o, kuerzen(`nach ${ziel} · öffnet search.ch`, "klein", BR), "klein", { fill: INK2 }) +
      feld(R - 12, 758 + K + o, BR + 24, 72, 20, AB.SOFT) +
      AB.t(R, 778 + K + o, "Sicher unterwegs", "klein", { fill: INK2 }) +
      AB.t(R, 798 + K + o, "Jemandem sagen, wo du bist", "text", { stark: true }) +
      AB.ikon("hinaus", RE - 9, 793 + K + o, 18) +
      AB.t(R, 817 + K + o, "Ort und Zeit, als Text. Die App schickt nichts selbst.", "klein", { fill: INK2 }) +
      feld(R - 12, 846 + K + o, BR + 24, 72, 20, AB.SOFT) +
      AB.t(R, 866 + K + o, "Aufs Telefon", "klein", { fill: INK2 }) +
      AB.t(R, 886 + K + o, RUF[rufLage][0], "text", { stark: true, fill: rufLage === "an" || rufLage === "aus" ? INK : INK3 }) +
      (rufLage === "an" || rufLage === "aus" ? schalter(RE - 46, 881 + K + o, rufLage === "an") : AB.ikon("weiter", RE - 9, 881 + K + o, 16, { w: 1.8 })) +
      AB.t(R, 905 + K + o, kuerzen(RUF[rufLage][1], "klein", BR - 56), "klein", { fill: INK2 }) +
      feld(R - 12, 934 + K + o, BR + 24, 74, 20, AB.SOFT) +
      AB.t(R, 954 + K + o, "Erinnerung", "klein", { fill: INK2 }) +
      AB.t(R, 974 + K + o, "In den Kalender", "text", { stark: true }) +
      AB.ikon("weiter", RE - 9, 969 + K + o, 16, { w: 1.8 }) +
      AB.t(R, 993 + K + o, "Eine Stunde vorher meldet sich dein Kalender.", "klein", { fill: INK2 })
    );
  }, [m, s.stop, aendert, w.users, frisch, eigenerHalt, fahrt, ankunft.getTime(), ziel, K, rufLage]);

  const fertig = () => {
    setStop(app, halt);
    setAendert(false);
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{m ? `Du kommst mit. Hinkommen: ${m.title}` : "Hinkommen"}</h1>
      <Szene html={html} h={H} />
      <Zurueck hell={!!m} />
      {m && (
        <div className="rolle" style={{ left: 0, top: WEG, width: M.B, height: WEG_H }}>
          <div className="inhalt" style={{ height: wegH }}>
            <Szene html={weg} h={wegH} />
            {aendert && <Feld x={R} y={596 + K - WEG} w={BR - 80} h={26} wert={halt} onWert={setHalt} label="Deine Haltestelle" art="feld--stark" max={60} onFertig={fertig} fokus />}
            <Tipp
              x={RE - 76}
              y={580 + K - WEG}
              w={84}
              label={aendert ? "Fertig" : "Haltestelle ändern"}
              onTap={() => {
                if (aendert) return fertig();
                setHalt(eigenerHalt ? s.stop : "");
                setAendert(true);
              }}
            />
            <Verweis x={R} y={668 + K - WEG} w={BR} h={70} href={fahrplan} label={`Verbindung im Fahrplan suchen, Ankunft bis ${fmtTime(ankunft)}, öffnet search.ch in einem neuen Fenster`} />
            <Tipp x={R - 8} y={764 + K - WEG} w={BR + 16} h={60} label="Jemandem sagen, wo du bist: Ort und Zeit als Text teilen" onTap={() => void sagen()} />
            <Tipp x={R - 8} y={852 + K - WEG} w={BR + 16} h={60} label={`Aufs Telefon: ${RUF[rufLage][0]}. ${RUF[rufLage][1]}`} onTap={() => void rufTippen()} />
            <Tipp x={R - 8} y={940 + K - WEG} w={BR + 16} h={60} label="In den Kalender: Eine Stunde vorher meldet sich dein Kalender" onTap={erinnern} />
          </div>
        </div>
      )}
    </div>
  );
}

// ====================== Danach ======================

/** Der Satz aus dem Blatt: so viele ganze Zeilen vom Schluss her, wie auf eine Zeile passen. */
function satzAus(page: Page | undefined, platz: number): string {
  const text = page?.items.find((i) => i.kind === "text");
  if (!text || text.kind !== "text") return "";
  const zeilen = text.text.split("\n").map((z) => z.trim()).filter(Boolean);
  let satz = "";
  for (let i = zeilen.length - 1; i >= 0; i--) {
    const versuch = satz ? `${zeilen[i]} ${satz}` : zeilen[i];
    if (breite(versuch, "text", true) > platz) break;
    satz = versuch;
  }
  return satz || kuerzen(zeilen[zeilen.length - 1] ?? "", "text", platz, true);
}

export function Danach({ id }: { id: Id }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const m: Meetup | undefined = w.meetups[id];
  const page = useMemo(() => myPages(w, s, now).find((p) => p.meetupId === id), [w, s, now, id]);
  const andere = m ? m.attendeeIds.filter((x) => x !== ME) : [];
  const wer = andere.length === 0 ? "Nur du siehst es." : andere.length === 1 ? `${vorname(w.users[andere[0]]?.name ?? "")} sieht es mit deinem Namen.` : `Die ${ZAHLWORT[andere.length] ?? andere.length} sehen es mit deinem Namen.`;

  const html = useSzene(() => {
    if (!m) return "";
    const d = AB.linie("g", 70, 320, 484 + dy, 150), zeigt = andere.slice(0, 5);
    const xs = zeigt.map((_, i) => 122 + i * 26), ich = 122 + zeigt.length * 26 + 2;
    // Das Bild neben dem Satz: das zuletzt eingeklebte.
    const foto = page?.items.filter((i) => i.kind === "foto").pop();
    const bild = foto && foto.kind === "foto" ? stillOf(foto.media) : stillOf(m.cover);
    return (
      AB.kopfbild(stillOf(m.cover), 540 + dy, AB.dach() + AB.hauch(390 + dy, 544 + dy, 0, 0.3)) +
      AB.rubrik(m.after ?? `Zurück · ${m.title}`, { fill: WHITE }) +
      AB.zug(d) +
      zeigt.map((pid, i) => farbKopf(pid, w.users[pid]?.name, xs[i], yAt(d, xs[i]) - 15)).join("") +
      dot(ich, yAt(d, ich) - 15, 10, RED, "dn") +
      AB.t(R, 588 + dy, "Wie war’s?", "kopf") +
      AB.bild(bild, R, 608 + dy, 56, 56) +
      AB.t(96, 632 + dy, satzAus(page, RE - 96) || kuerzen(m.title, "text", RE - 96, true), "text", { stark: true }) +
      AB.t(96, 651 + dy, "Kommt in dein Notizbuch.", "klein", { fill: INK3 }) +
      knopf(M.hauptOhneY - M.tipp + dy, "Gern wieder", wer) +
      AB.ring(R + 16, M.hauptOhneY + dy, 14.8) +
      AB.t(R + 48, M.hauptOhneY + 6 + dy, "Nichts sagen", "titel", { weight: M.gewicht.normal })
    );
  }, [m, page, andere.join(), wer, dy, blobs, w.users]);

  const sag = (antwort: "gern" | "nichts") => {
    answerAfter(app, id, antwort);
    nav.pop();
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{m ? `${m.after ?? m.title}. Wie war’s?` : "Wie war’s?"}</h1>
      <Szene html={html} h={H} />
      {page && <Tipp x={R} y={604 + dy} w={BR} h={64} label="Das Blatt im Notizbuch öffnen" onTap={() => nav.zeigeNotiz(page.id)} />}
      <Tipp x={R - 8} y={M.hauptOhneY - M.tipp + dy - 28} w={BR + 16} label={`Gern wieder. ${wer}`} onTap={() => sag("gern")} />
      <Tipp x={R - 8} y={M.hauptOhneY + dy - 28} w={220} label="Nichts sagen" onTap={() => sag("nichts")} />
      <Heim />
    </div>
  );
}
