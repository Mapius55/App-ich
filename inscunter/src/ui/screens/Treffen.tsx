// Der Ort «Treffen»: deine Woche (AB_woche), ein Treffen (AB_ski, AB_ton), der Weg dorthin (AB_hinkommen)
// und die Frage danach (AB_danach). Jeder Bildschirm ist so gesetzt wie im Heft «Gestaltungsprinzipien».

import { kalenderEintrag } from "../../domain/kalender";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AppContext } from "../../app/actions";
import type { Id, LineForm, Meetup, Page } from "../../domain/types";
import { ME } from "../../domain/types";
import { FUER_WORT, fuerSatz, isUpcoming, neuHierSatz, placesLeft, placesLine, shortName } from "../../domain/rules";
import { MIN, WEEKDAYS, addDays, dayKey, fmtDay, fmtRelDay, fmtStamp, fmtTime, fmtWhen, startOfDay, weekdayIndex } from "../../domain/time";
import { answerAfter, cancelMeetup, join, leave, setStop, toggleSaveMeetup } from "../../app/actions";
import { rufeAus, rufeEin, rufeStand } from "../../app/rufe";
import type { RufeLage } from "../../app/ports";
import { DEFAULT_STOP } from "../../app/state";
import { myPages, upcomingMeetups } from "../../app/world";
import { ideenOf, nochFehlen, type Idea, type IdeenState } from "../../app/ideen";
import { absagenMitLink, letzterVorname, linkZusage, linkZusageAufloesen, zusagenMitLink } from "../../app/linkgast";
import { gegendVon, liegtIn } from "../../domain/gegend";
import { Feld, Heim, LEISTE, NACH_ZURUECK, ORT, Szene, Tipp, Verweis, Zurueck, kommtNach, useApp, useAppState, useBlobs, useBuehne, useEinmal, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, ZAHLWORT, breite, dot, formOf, gesicht, kuerzen, stillOf, yAt, knopf, NEBEN_ZEICHEN, GRUND, kopf as farbKopf, kapsel, umbruch, TINTE, LEUTE_FARBEN, hash } from "../z";
import { artFarbe, feld, marke, zeitKachel } from "../karte";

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

type Zeile = { art: "treffen"; m: Meetup; weg?: boolean } | { art: "idee"; i: Idea } | { art: "trenner"; zahl: number };

// ====================== Deine Woche ======================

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
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [jetzt, setJetzt] = useState(false);
  // Die Gegend: gewählt, sonst die aus dem Profil. Ohne Gegend zeigt die Woche alles.
  const gegend = s.gegend ?? (s.account ? gegendVon(w.users[ME]?.region) : null);

  const { kopf, meins, tage, bald } = useMemo(() => {
    const kommende = upcomingMeetups(w, now);
    const mein = kommende.find((m) => m.attendeeIds.includes(ME));
    const offenAlle = kommende.filter((m) => !m.attendeeIds.includes(ME) && placesLeft(m) > 0);
    // Eigene Treffen gehören immer dazu, auch wenn sie anderswo sind.
    const nah = (m: Meetup) => m.hostId === ME || liegtIn(m.region, gegend);
    const offen = offenAlle.filter(nah);
    const heute = startOfDay(now);
    const ideenListe = ideen.list.filter((i) => new Date(i.start) > now && (i.from === ME || liegtIn(i.region, gegend)));
    const zeit = (z: Zeile) => (z.art === "treffen" ? Date.parse(z.m.start) : z.art === "idee" ? Date.parse(z.i.start) : 0);
    return {
      meins: !!mein,
      // Ein echtes Treffen geht einem Beispiel vor, eines in der Nähe einem weiter weg.
      kopf: mein ?? offen.find((m) => !m.sample) ?? offen[0] ?? offenAlle.find((m) => !m.sample) ?? offenAlle[0] ?? kommende[0],
      bald: offen.filter((m) => new Date(m.start).getTime() - now.getTime() <= BALD_MIN * MIN),
      tage: Array.from({ length: 7 }, (_, i) => {
        const d = addDays(heute, i), key = dayKey(d);
        const amTag = (m: Meetup) => dayKey(new Date(m.start)) === key;
        const liste: Zeile[] = [
          ...offen.filter(amTag).map((m) => ({ art: "treffen" as const, m })),
          ...ideenListe.filter((x) => dayKey(new Date(x.start)) === key).map((x) => ({ art: "idee" as const, i: x })),
        ].sort((p, q) => zeit(p) - zeit(q));
        // Was weiter weg ist, steht darunter, getrennt: So ist die Woche nie leer, und es ist klar, was nah ist.
        const weg = gegend ? offenAlle.filter((m) => amTag(m) && !nah(m)) : [];
        return { d, liste, weg };
      }),
    };
  }, [w, now, ideen.list, gegend]);
  const zeigtJetzt = jetzt && bald.length > 0;
  const tag = gewaehlt ?? Math.max(0, tage.findIndex((t) => t.liste.length > 0));
  const heuteTag = tage[tag];
  const liste: Zeile[] = zeigtJetzt
    ? bald.map((m) => ({ art: "treffen" as const, m }))
    : [...heuteTag.liste, ...(heuteTag.weg.length ? [{ art: "trenner" as const, zahl: heuteTag.weg.length }, ...heuteTag.weg.map((m) => ({ art: "treffen" as const, m, weg: true }))] : [])];
  const nahLeer = !zeigtJetzt && heuteTag.liste.length === 0;
  // Fürs Vorlesen: wer auf dem Foto steht, mit Vornamen.
  const wer = (ids: string[]): string => {
    const namen = ids.slice(0, 3).map((id) => vorname(w.users[id]?.name ?? "")).filter(Boolean);
    return namen.length ? `. Es kommen schon ${namen.length > 1 ? `${namen.slice(0, -1).join(", ")} und ${namen.at(-1)}` : namen[0]}${ids.length > 3 ? " und weitere" : ""}` : "";
  };
  const gegendWort = gegend ? `Offen in ${gegend}` : "Gegend wählen";
  const gegendB = Math.ceil(breite(gegendWort, "titel", true));

  // Im niedrigen Fenster gibt das Bild oben Platz ab, damit die Liste mehr als eine Zeile zeigt.
  const ab = Math.max(-90, Math.min(0, dy));
  // Die Tage als Pillen (Befund Dezember 2026: das Raster mit Strich sah aus wie ein Bürokalender).
  const KOPF = 336 + ab, PILLE_Y = KOPF + 58, PILLE_H = 62, LISTE = PILLE_Y + PILLE_H + 10, LISTE_H = M.hauptY + dy - 36 - LISTE;
  const PB = (BR - 6 * 6) / 7, px = (i: number) => R + i * (PB + 6);
  // Ist in der Gegend nichts offen, steht oben ein Satz dazu, und die Liste rückt nach unten.
  const VOR = nahLeer ? 96 : 0;
  const zeileH = (z: Zeile) => (z.art === "trenner" ? 44 : 80);
  const ys: number[] = [];
  liste.reduce((y, z) => (ys.push(y), y + zeileH(z)), VOR);
  const h = Math.max(LISTE_H, VOR + liste.reduce((a, z) => a + zeileH(z), 0) + 8);
  const baldWort = zeigtJetzt ? "Ganze Woche" : `Heute noch · ${bald.length}`;
  const baldB = Math.ceil(breite(baldWort, "klein", true));
  const BALD_X = RE - 40;

  const oben = useSzene(() => {
    let kopfTeil = "";
    if (kopf) {
      const wann = new Date(kopf.start), d = AB.linie(formOf(kopf.form), 150, 366, KOPF - 30, 120 + ab * 0.55);
      const leute = kopf.attendeeIds.filter((id) => id !== ME).slice(0, 3);
      kopfTeil =
        AB.kopfbild(stillOf(kopf.cover), KOPF, AB.dach({ voll: 142, aus: 236 }) + AB.hauch(KOPF - 52, KOPF + 4, 0, 0.25)) +
        AB.rubrik(meins ? "Dein nächstes" : "Das nächste offene", { fill: WHITE }) +
        AB.t(R, 112, fmtStamp(wann), "zahl", { fill: WHITE }) +
        AB.t(R, 134, kuerzen(`${kopf.title} · ${fmtRelDay(wann, now)}`, "klein", BR), "klein", { fill: WHITE }) +
        AB.zug(d) +
        // Runde 6 (simuliert): «LB, SA und RA als Punkte» las niemand als Leute. Jetzt sitzen sie gross mit Bild auf der Linie.
        leute.map((id, i) => {
          const x = 174 + i * 30, y = yAt(d, x) - LR - 4;
          return dot(x, y, LR + 2, WHITE, "wl" + i) + (gast ? farbKopf(id, undefined, x, y, LR, true) : gesicht(w.users[id], x, y, { r: LR }));
        }).join("") +
        (meins ? ((x: number) => dot(x, yAt(d, x) - LR - 4, LR + 2, WHITE, "wow") + dot(x, yAt(d, x) - LR - 4, LR, RED, "wo"))(174 + leute.length * 30) : "");
    } else {
      kopfTeil = AB.rubrik("Treffen", { fill: INK3 }) + AB.t(R, 112, "Noch nichts geplant.", "kopf");
    }
    return (
      kopfTeil +
      (zeigtJetzt
        ? AB.t(R, KOPF + 40, "Heute noch · 3 Std.", "titel")
        : AB.t(R, KOPF + 40, gegendWort, "titel") + AB.ikon("weiter", R + gegendB + 10, KOPF + 34, 14, { c: INK })) +
      // Was in den nächsten drei Stunden beginnt, steht oben rechts: ein Tipp, und nur das ist zu sehen.
      (bald.length > 0
        ? (zeigtJetzt ? "" : dot(BALD_X - baldB - 10, KOPF + 36, 4, INK, "bald")) + AB.t(BALD_X, KOPF + 40, baldWort, "klein", { stark: true, anchor: "end" })
        : "") +
      AB.ikon("lupe", RE - 12, KOPF + 36, 24) +
      tage
        .map((t, i) => {
          const x = px(i), a = !zeigtJetzt && i === tag, n = Math.min(3, t.liste.length), leer = t.liste.length === 0;
          // Eine Pille je Tag: oben der Tag, gross das Datum, unten ein Punkt je offenes Treffen in der Gegend (höchstens drei).
          const ink = a ? GRUND : leer ? INK3 : INK;
          return (
            feld(x, PILLE_Y, PB, PILLE_H, 18, a ? INK : AB.SOFT) +
            AB.t(x + PB / 2, PILLE_Y + 21, WEEKDAYS[weekdayIndex(t.d)], "klein", { anchor: "middle", fill: ink, stark: true }) +
            AB.t(x + PB / 2, PILLE_Y + 43, `${t.d.getDate()}`, "titel", { anchor: "middle", fill: ink }) +
            Array.from({ length: n }, (_, k) => dot(x + PB / 2 + (k - (n - 1) / 2) * 7, PILLE_Y + 53, 2.4, a ? GRUND : RED, `wt${i}${k}`)).join("")
          );
        })
        .join("") +
      knopf(M.hauptY + dy, "Selbst einladen", "Oder frag erst, wer auch will.", { zeichen: "plus" })
    );
  }, [kopf, meins, tage, tag, gast, now, dy, ab, blobs, w.users, bald.length, zeigtJetzt, baldWort, baldB, gegend, gegendWort, gegendB, PILLE_Y, PB]);

  const zeilen = useSzene(
    () =>
      (nahLeer
        ? AB.t(R, 40, gegend ? `In ${gegend} ist an diesem Tag noch nichts offen.` : "An diesem Tag ist nichts offen.", "text", { stark: true }) +
          AB.t(R, 62, "Lad zwei Leute ein, die du kennst. Ein Satz genügt.", "klein", { fill: INK2 }) +
          AB.t(R, 80, "«Selbst einladen» unten.", "klein", { fill: INK2 })
        : "") +
      liste
            .map((z, i) => {
              // Jede Zeile ist eine Karte: links die Zeit in der Farbe der Art, rechts das Foto. Keine Striche dazwischen.
              const y = ys[i] + 44, tx = R + 86;
              if (z.art === "trenner") return AB.t(R, y - 6, `Weiter weg · ${z.zahl}`, "titel", { fill: INK3 });
              const trenn = "";
              if (z.art === "idee") {
                const x = z.i, wann = new Date(x.start), fehlt = nochFehlen(x), mein = x.from === ME, dabei = x.joined.includes(ME);
                const wer = mein ? "Deine Idee" : `Idee von ${vorname(w.users[x.from]?.name ?? "jemandem")}`;
                const zuSatz = `noch ${fehlt} bis es stattfindet`;
                const knopf = gast || mein ? "" : dabei ? "Dabei" : "Ich auch";
                const kb = knopf ? Math.ceil(breite(knopf, "text", true)) + (dabei ? 22 : 0) : 0;
                return (
                  // Eine Idee ist noch kein Treffen: Die Karte hat einen gestrichelten Rand, wie ein Entwurf.
                  feld(R, y - 36, BR, 72, 22, AB.SOFT) +
                  `<rect x="${R + 1}" y="${y - 35}" width="${BR - 2}" height="70" rx="21" fill="none" stroke="${INK3}" stroke-width="1.5" stroke-dasharray="5 4"/>` +
                  zeitKachel({ group: "", title: x.title, short: "" }, R + 8, y - 28, fmtTime(wann)) +
                  AB.t(tx, y - 3, kuerzen(x.title, "text", RE - tx - kb - 18, true), "text", { stark: true }) +
                  AB.t(tx, y + 16, kuerzen(`${zuSatz} · ${wer}`, "klein", RE - tx - kb - 18), "klein", { fill: INK3 }) +
                  (knopf ? (dabei ? AB.ikon("haken", RE - 12 - kb + 8, y - 8, 16) : "") + AB.t(RE - 12, y - 3, knopf, "text", { stark: true, anchor: "end", fill: dabei ? INK3 : RED }) : "") +
                  trenn
                );
              }
              const m = z.m, wann = new Date(m.start);
              const frei = placesLeft(m);
              // Weiter weg steht der Ort zuerst: Er ist das, was zählt.
              // Fehlt die Gegend (eigene Einladung ohne Ort in der Liste), steht der Treffpunkt da.
              // Runde 3: Die zweite Zeile war zu lang und klein. Die Altersgruppe steht jetzt in der Zeitkachel, vom Ort nur der erste Teil.
              const ort = gast || z.weg ? m.region || (gast ? "" : m.place.split(",")[0]) : m.place.split(",")[0] || m.region;
              const wo = `${m.sample ? "Beispiel · " : ""}${ort}`;
              const zweite = zeigtJetzt ? `${inZeit(wann, now)} · ${wo}` : wo;
              const tb = RE - 8 - 56 - 12 - tx;
              return (
                feld(R, y - 36, BR, 72, 22, AB.SOFT) +
                // Runde 4: «14–17» unter «14:00» las sich wie eine Uhrzeit. Darum «U18» und «18+».
                zeitKachel(m, R + 8, y - 28, fmtTime(wann), m.privat ? "Nur ihr" : m.fuer === "u18" ? "U18" : m.fuer === "ab18" ? "18+" : "") +
                AB.t(tx, y - 3, kuerzen(m.title, "text", tb, true), "text", { stark: true }) +
                AB.t(tx, y + 16, zweite ? `${kuerzen(zweite, "klein", tb - breite(` · ${frei} frei`, "klein"))} · ${frei} frei` : `${frei} frei`, "klein", { fill: zeigtJetzt ? INK : INK2 }) +
                AB.bild(stillOf(m.cover), RE - 8 - 56, y - 28, 56, 56, { r: 14 }) +
                // Wer schon kommt, steht auf dem Foto: Menschen vor Orten. Ohne Zahl (Regel 9), nur Gesichter.
                m.attendeeIds
                  .slice(0, 3)
                  .map((id, k) => dot(RE - 8 - 56 + 12 + k * 13, y + 21, 11, AB.SOFT, "wr" + k) + gesicht(w.users[id], RE - 8 - 56 + 12 + k * 13, y + 21, { r: 9 }))
                  .join("") +
                trenn
              );
            })
            .join(""),
    [liste, gast, blobs, w.users, zeigtJetzt, now, nahLeer, gegend, ys],
  );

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

  return (
    <div className="ansicht">
      <h1 className="vorlesen">Treffen. Deine Woche</h1>
      <Szene html={oben} h={H} />
      {kopf && <Tipp x={0} y={M.oben} w={M.B} h={KOPF - M.oben} label={`${meins ? "Dein nächstes Treffen" : "Das nächste offene Treffen"}: ${kopf.title}, ${fmtDay(new Date(kopf.start))}`} onTap={() => nav.push({ k: "treffen", id: kopf.id })} />}
      {bald.length > 0 && (
        <Tipp
          x={BALD_X - baldB - 22}
          y={KOPF + 14}
          w={baldB + 28}
          h={44}
          an={zeigtJetzt}
          label={zeigtJetzt ? "Wieder die ganze Woche zeigen" : `Heute noch: ${bald.length === 1 ? "ein Treffen beginnt" : `${bald.length} Treffen beginnen`} in den nächsten drei Stunden`}
          onTap={() => setJetzt(!zeigtJetzt)}
        />
      )}
      <Tipp cx={RE - 12} cy={KOPF + 36} label="Treffen suchen" onTap={() => nav.open({ k: "treffensuche" })} />
      {!zeigtJetzt && <Tipp x={R - 8} y={KOPF + 14} w={gegendB + 40} h={44} label={gegend ? `Gegend: ${gegend}. Ändern` : "Gegend wählen: Wo bist du meistens?"} onTap={() => nav.open({ k: "gegend" })} />}
      {tage.map((t, i) => (
        <Tipp key={i} x={px(i)} y={PILLE_Y} w={PB} h={PILLE_H} an={!zeigtJetzt && i === tag} label={`${fmtDay(t.d)}: ${t.liste.length} offen${gegend ? ` in ${gegend}` : ""}`} onTap={() => { setJetzt(false); setGewaehlt(i); }} />
      ))}
      <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
        <div className="inhalt" style={{ height: h }}>
          <Szene html={zeilen} h={h} />
          {liste.map((z, i) =>
            z.art === "trenner" ? null : z.art === "treffen" ? (
              <Tipp key={z.m.id} x={R} y={4 + ys[i]} w={BR} h={80} label={`${z.m.title}, ${zeigtJetzt ? inZeit(new Date(z.m.start), now) : fmtTime(new Date(z.m.start))}, ${z.weg ? `weiter weg, ${z.m.region}, ` : ""}${placesLeft(z.m)} frei${wer(z.m.attendeeIds)}`} onTap={() => nav.push({ k: "treffen", id: z.m.id })} />
            ) : (
              <Tipp
                key={z.i.id}
                x={R}
                y={4 + ys[i]}
                w={BR}
                h={80}
                an={z.i.joined.includes(ME)}
                label={`Idee: ${z.i.title}, ${fmtTime(new Date(z.i.start))}. ${z.i.from === ME ? "Deine Idee" : z.i.joined.includes(ME) ? "Du bist dabei. Tippen nimmt es zurück" : "Ich auch"}. Noch ${nochFehlen(z.i)}, dann findet es statt.`}
                onTap={() => ideeTippen(z.i)}
              />
            ),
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
  const ELTERN_B = Math.ceil(breite("Eltern Bescheid", "klein", true)) + 44;
  const LINK_B = Math.ceil(breite("Link teilen", "klein", true)) + 50;
  // Runde 4: Die Kürzel auf der Linie las niemand als «Wer kommt». Darum steht es als Wort auf dem Foto.
  const kommenN = m ? m.attendeeIds.length + (m.gaeste?.length ?? 0) : 0;
  const kommenWort = `${kommenN} ${kommenN === 1 ? "kommt" : "kommen"}`;
  const kommenPille = !!m && !linkPille && !elternPille && kommenN > 0;
  const KOMMEN_B = Math.ceil(breite(kommenWort, "klein", true)) + 44;

  const html = useSzene(() => {
    if (!m) return AB.t(R + NACH_ZURUECK, M.rubrikY, "Treffen", "rubrik", { fill: INK3 }) + AB.t(R, 112, "Dieses Treffen gibt es nicht mehr.", "titel");
    const g = lage(m.form), base = 500 + dy, d = AB.linie(formOf(m.form), g.x0, g.x1, base, g.hh), wann = new Date(m.start);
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
      AB.kopfbild(stillOf(m.cover), 556 + dy, AB.dach() + AB.hauch(396 + dy, 560 + dy, 0, 0.3)) +
      // Die Art in ihrer Farbe, unten auf dem Foto: dieselbe Farbe wie die Karte auf Start und in der Woche.
      artMarke +
      // «Nur deine Leute»: Wer es sieht, hat den Link. Gleich daneben lässt er sich weitergeben.
      (m.privat ? marke(R + artMarkeB + 6, 524 + dy, "Nur deine Leute", { bg: WHITE, fg: TINTE.INK }).svg : "") +
      (kommenPille ? feld(RE - KOMMEN_B, 518 + dy, KOMMEN_B, 34, 17, WHITE) + AB.t(RE - KOMMEN_B + 16, 540 + dy, kommenWort, "klein", { fill: TINTE.INK, stark: true }) + AB.ikon("weiter", RE - 18, 535 + dy, 12, { c: TINTE.INK, w: 1.8 }) : "") +
      (elternPille ? feld(RE - ELTERN_B, 518 + dy, ELTERN_B, 34, 17, WHITE) + AB.t(RE - ELTERN_B + 16, 540 + dy, "Eltern Bescheid", "klein", { fill: TINTE.INK, stark: true }) + AB.ikon("weiter", RE - 18, 535 + dy, 12, { c: TINTE.INK, w: 1.8 }) : "") +
      (linkPille ? feld(RE - LINK_B, 518 + dy, LINK_B, 34, 17, WHITE) + AB.ikon("hinaus", RE - LINK_B + 20, 535 + dy, 16, { c: TINTE.INK }) + AB.t(RE - LINK_B + 34, 540 + dy, "Link teilen", "klein", { fill: TINTE.INK, stark: true }) : "") +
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
  const leuteY = m && gForm ? yAt(AB.linie(formOf(m.form), gForm.x0, gForm.x1, 500 + dy, gForm.hh), g0 + ((andereZahl - 1) * gSchritt) / 2) - LR - 4 : 0;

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
