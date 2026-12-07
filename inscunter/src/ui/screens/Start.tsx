// «Start»: was heute los ist. Oben ein Satz, darunter die Menschen mit einer Spur auf einer gezeichneten Linie.
// Darunter die nächsten Treffen als Bergreihe: jedes ein Berg in seiner Farbe, wer kommt, sitzt auf dem Gipfel.
// Darunter die Beiträge.
// Ein Beitrag ist ein Reel im Format eines Fotos: Er steht still in der Reihe, ein Tipp öffnet ihn gross unter «Entdecken».
// Im Heft «Gestaltungsprinzipien» ist dieser Ort nicht gezeichnet. Er besteht aus dessen Bausteinen und Massen:
// das Foto oben wie bei «Treffen» (Regel 10), Menschen als Punkte auf einer Linie, gross nur «wann» und «was» (Regel 7).

import { memo, useMemo, useState } from "react";
import type { Meetup, Reel, User } from "../../domain/types";
import { ME } from "../../domain/types";
import { FUER_WORT, firstUnseen, nextLine, nextMeetupOf, placesLeft, shortName, storyRows } from "../../domain/rules";
import { MONTHS_SHORT, WEEKDAYS, dayDiff, fmtAgo, fmtDay, fmtRelDay, fmtTime, weekdayIndex } from "../../domain/time";
import { toggleLike, toggleSave } from "../../app/actions";
import { upcomingMeetups, wochenRueckblick } from "../../app/world";
import { useChat } from "./Chat";
import { ORT, Szene, Tipp, useApp, useEinmal, useEndlos, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { StandZeile, beschreibung, useAuswahl } from "../bild";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, bildnis, breite, dot, gesicht, hash, kuerzen, stillOf, GRUND, HAIR, yAt, kopf as farbKopf } from "../z";
import { artFarbe, feld, marke } from "../karte";
import { BLASE, HERZ, MERKEN, Zeichen } from "./Reel";

/** Der feste Kopf, sobald der Satz oben weggerollt ist: die Rubrik und zwei Zeichen. */
const KOPF = 96;
/** Spuren an der Schnur: halbe Breite und Höhe eines Fotos, der Schritt zum nächsten, wo die Schnur hängt. */
const SPUR_HW = 33, SPUR_H = 82, FSCHRITT = 80, FX = R + SPUR_HW + 2, SCHNUR_Y = 12;
/** Die Reihe der Menschen rollt zur Seite. Oben steht kein Foto mehr (Runde 6, simuliert: «See und Schilf wie aus
 *  einer Bilddatenbank»): gleich unter dem Satz hängen die Spuren an einer Schnur. */
const FOBEN = 146, FHOCH = 128, NAME_DY = SCHNUR_Y + SPUR_H + 26;
/**
 * Die nächsten Treffen als Bergreihe (Runde 6, simuliert: «jedes Treffen so gross wie oben im Treffen, mit den Leuten
 * drauf»). Jeder Berg trägt die Farbe seiner Art und wird höher, je mehr Leute kommen. Die Leute sitzen auf dem Gipfel.
 */
const TREFFEN_Y = FOBEN + FHOCH + 40, KY = TREFFEN_Y + 4, BERG_H = 236, BODEN = BERG_H - 2, HW = 100, BSCHRITT = 176, KARTEN = 8;
const bx = (i: number) => R + HW + i * BSCHRITT;
/** Der Grat eines Bergs (offen) und seine Fläche (geschlossen). */
function grat(cx: number, h: number): string {
  const top = BODEN - h;
  // Eine Kuppe: steil unten, oben breit und rund. So hat der Text darin Platz und die Leute sitzen oben bequem.
  const h6 = BODEN - (BODEN - top) * 0.62;
  return `M${cx - HW} ${BODEN}C${cx - HW * 0.8} ${h6} ${cx - HW * 0.42} ${top} ${cx} ${top}C${cx + HW * 0.42} ${top} ${cx + HW * 0.8} ${h6} ${cx + HW} ${BODEN}`;
}
const bergHoehe = (n: number) => 146 + Math.min(n, 6) * 8;

/** Der erste Berg: selbst abmachen, mit den eigenen Leuten. Er ist dunkel, wo die anderen farbig sind; auf dem Gipfel du. */
function abmachBerg(): string {
  const cx = bx(0), d = grat(cx, 166), gy = yAt(d, cx);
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
function berg(
  m: Meetup,
  i: number,
  o: { tag: string; zeit: string; leute: (User | undefined)[]; mehr: number; rechts: string; marke: string; dabei: boolean; gast: boolean; neu: boolean },
): string {
  const f = artFarbe(m), cx = bx(i), d = grat(cx, bergHoehe(m.attendeeIds.length));
  const sitz: ((x: number, y: number, k: number) => string)[] = o.leute.map((u, k) => (x, y) =>
    dot(x, y, 16, GRUND, `bw${m.id}${k}`) + (o.gast ? farbKopf(u?.id, undefined, x, y, 14, true) : gesicht(u, x, y, { r: 14 })),
  );
  if (o.dabei) sitz.push((x, y) => dot(x, y, 16, GRUND, `bwi${m.id}`) + dot(x, y, 14, RED, `bi${m.id}`) + AB.t(x, y + 4.5, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" }));
  const c = sitz.length, xs = sitz.map((_, k) => cx + (k - (c - 1) / 2) * 25);
  const leute = sitz.map((zeichne, k) => zeichne(xs[k], yAt(d, xs[k]) - 13, k)).join("");
  const mehr = o.mehr > 0 && c ? AB.t(xs[c - 1] + 22, yAt(d, xs[c - 1]) - 8, `+${o.mehr}`, "klein", { fill: INK2, stark: true }) : "";
  const mk = o.marke ? marke(0, 0, o.marke, { bg: "#0B0C0E", fg: WHITE, opacity: 0.4 }) : null;
  return (
    `<g class="${o.neu ? "berg berg--neu" : "berg"}" style="animation-delay:${(0.08 * i).toFixed(2)}s">` +
    `<path d="${d}Z" fill="${f.bg}"/>` +
    (mk ? marke(cx - mk.b / 2, BODEN - 132, o.marke, { bg: "#0B0C0E", fg: WHITE, opacity: 0.4 }).svg : "") +
    AB.t(cx, BODEN - 90, o.tag, "klein", { fill: f.fg2, stark: true, anchor: "middle" }) +
    AB.t(cx, BODEN - 58, o.zeit, "zahl", { fill: f.fg, anchor: "middle" }) +
    AB.t(cx, BODEN - 34, kuerzen(m.title, "text", 2 * HW - 40, true), "text", { fill: f.fg, stark: true, anchor: "middle" }) +
    AB.t(cx, BODEN - 13, o.rechts, "klein", { fill: f.fg2, stark: true, anchor: "middle" }) +
    leute +
    mehr +
    "</g>"
  );
}
/** Ein Beitrag: das Bild, der Satz, wer es war und was als Nächstes kommt. Dieselbe Reihenfolge wie auf dem Reel. */
const IH = 420, AY = IH + 66, PH = IH + 136;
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
  const weiter = next ? kuerzen(nextLine(next), "klein", BR - 48 - 20) : "";
  const schnitt = useMemo(() => AB.schnitt(0, 0, BR, IH, { seed: reel.id }), [reel.id]);
  const xs = RE - 28, ys = [IH - 146, IH - 90, IH - 34];

  const html = useSzene(() => {
    const wann = seit(reel.takenAt, now), wo = author?.region ?? "";
    return (
      (reel.slides[akt]?.kind === "video" ? AB.ikon("spiel", R + 24, 24, 18, { c: WHITE, rand: true, voll: true }) : "") +
      // Ein Lied liegt darüber: Zu hören ist es, wenn der Beitrag gross geöffnet ist.
      (reel.song ? AB.ikon("note", R + (reel.slides[akt]?.kind === "video" ? 50 : 24), 24, 18, { c: WHITE, rand: true }) : "") +
      (n > 1 ? AB.weg(n, akt, { y: IH - 18, mitte: M.B / 2 }) : "") +
      AB.t(R, IH + 28, kuerzen(reel.caption, "text", BR), "text") +
      // Wer es war und was als Nächstes kommt: wie auf dem Reel, der Kreis führt zum Menschen, die Zeile zum Treffen.
      gesicht(author, R + 18, AY, { r: 18, fill: AB.SOFT, ink: INK }) +
      AB.t(R + 48, AY + (weiter || wo ? -4 : 6), kuerzen(nameZeile, "titel", BR - 48 - (weiter ? breite(wann, "klein") + 12 : 0)), "titel") +
      (weiter
        ? AB.t(RE, AY - 4, wann, "klein", { fill: INK3, anchor: "end" }) + AB.t(R + 48, AY + 15, weiter, "klein", { fill: INK2 }) + AB.ikon("weiter", R + 48 + breite(weiter, "klein") + 9, AY + 10.5, 12, { w: 1.8, c: INK2 })
        : AB.t(R + 48, AY + 15, kuerzen([wann, wo].filter(Boolean).join(" · "), "klein", BR - 48), "klein", { fill: INK3 }))
    );
  }, [author, name, nameZeile, reel, akt, n, weiter, now, blobs]);

  if (!author) return null;
  const zumMenschen = () => (author.id === ME ? nav.go(ORT.ich) : nav.push({ k: "profil", userId: author.id }));
  return (
    <article className="beitrag" style={{ top: y, height: PH }} aria-label={`Einblick von ${name}: ${reel.caption}`}>
      <div className="post-bilder" style={{ left: R, top: 0, width: BR, height: IH, clipPath: `path('${schnitt}')` }} onScroll={(e) => setAkt(Math.round(e.currentTarget.scrollLeft / BR))} role="group" aria-label={n > 1 ? `${n} Bilder von ${name}, zur Seite rollen` : `Bild von ${name}`} tabIndex={n > 1 ? 0 : -1}>
        {reel.slides.map((m, i) => (
          <div className="post-bild" key={i}>
            {/* Ohne Datei bleibt die Fläche ruhig: kein Zeichen für ein kaputtes Bild. */}
            {stillOf(m) && <img className="voll" src={stillOf(m)} alt={beschreibung(m)} loading="lazy" draggable={false} />}
          </div>
        ))}
      </div>
      <div className="post-schleier" style={{ left: R, top: 0, width: BR, height: IH, clipPath: `path('${schnitt}')` }} />
      <Szene html={html} h={PH} />
      <Zeichen x={xs} y={ys[0]} aus={HERZ[0]} an={HERZ[1]} ist={herz} />
      <Zeichen x={xs} y={ys[1]} aus={BLASE[0]} an={BLASE[1]} ist={geschrieben} />
      <Zeichen x={xs} y={ys[2]} aus={MERKEN[0]} an={MERKEN[1]} ist={gemerkt} />

      <Tipp x={R} y={0} w={BR - 56} h={IH} label={`Einblick von ${name} gross ansehen: ${reel.caption}`} onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" />
      <Tipp x={RE - 56} y={0} w={56} h={IH - 174} label="Einblick gross ansehen" onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" stumm />
      <Tipp cx={xs} cy={ys[0]} label={`Herz für den Einblick von ${name}`} an={herz} onTap={() => nav.tun(() => toggleLike(app, reel.id))} />
      <Tipp cx={xs} cy={ys[1]} label={`${geschrieben ? "Antworten lesen und schreiben" : "Antworten"} zum Einblick von ${name}`} onTap={() => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))} />
      <Tipp cx={xs} cy={ys[2]} label={`Einblick von ${name} merken`} an={gemerkt} onTap={() => nav.tun(() => toggleSave(app, reel.id))} />
      <Tipp cx={R + 18} cy={AY} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
      {next ? (
        <Tipp x={R + 46} y={AY - 28} w={BR - 46} h={56} label={`${nextLine(next)}. Treffen ansehen`} onTap={() => nav.zeigeTreffen(next.id)} />
      ) : (
        <Tipp x={R + 46} y={AY - 28} w={BR - 46} h={56} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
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
  const story = useAuswahl((slides) => nav.bearbeite(slides, "story"));

  // Die Reihenfolge der Menschen bleibt, solange man hier ist: Was man eben ansah, springt nicht ans Ende.
  const [gesehenBeimStart] = useState(s.seenStories);
  const reihen = useMemo(() => storyRows(w.stories, gast ? null : ME, gesehenBeimStart, now), [w.stories, gast, gesehenBeimStart, now]);
  const meine = !gast && reihen[0]?.authorId === ME ? reihen[0] : undefined;
  const andere = meine ? reihen.slice(1) : reihen;
  const fx = (i: number) => FX + i * FSCHRITT;
  const reiheB = fx(andere.length) + SPUR_HW + R;
  // Beim ersten Öffnen zeichnet sich die Linie und die Berge steigen auf; danach steht alles still.
  const frisch = useEinmal("start", true, 1600);
  const karten = useMemo(() => {
    const kommende = upcomingMeetups(w, now);
    const offen = kommende.filter((m) => !m.attendeeIds.includes(ME) && placesLeft(m) > 0);
    // Erst die eigenen, dann echte, zuletzt Beispiele.
    return [...kommende.filter((m) => m.attendeeIds.includes(ME)), ...offen.filter((m) => !m.sample), ...offen.filter((m) => m.sample)].slice(0, KARTEN);
  }, [w, now]);
  // Endlos, aber nicht alles auf einmal: Die Seite zeigt immer zwanzig mehr, wenn man unten ankommt.
  const [zahl, setZahl] = useState(20);
  const [unten, setUnten] = useState(false);
  // Gebaut werden nur die Einblicke in der Nähe des Bildschirms (Rückmeldung «es laggt»). Die Stelle zählt in ganzen Einblicken.
  const [sicht, setSicht] = useState(0);
  const reels = useMemo(() => w.reels.slice(0, zahl), [w.reels, zahl]);
  const alleDa = useEndlos(w.reels, unten && zahl >= w.reels.length - 3);

  // Der erste Berg ist immer «Mit deinen Leuten»: Wer niemanden kennt in der App, macht mit seinen eigenen Leuten ab.
  const treffenEnde = KY + BERG_H;
  const reiheK = bx(karten.length) + HW + R;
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
  const stand = zeigen.stand || story.stand;
  const lage = useMemo(() => {
    if (gast) return { gross: "Raus mit deinen Leuten", klein: "Per Link abmachen. Nur ihr seht es." };
    const mein = karten.find((m) => m.attendeeIds.includes(ME));
    if (mein) {
      const wann = new Date(mein.start);
      const mit = mein.attendeeIds.filter((id) => id !== ME).map((id) => (w.users[id]?.name ?? "").trim().split(/\s+/)[0]).filter(Boolean);
      return { gross: `${gross(fmtRelDay(wann, now))} um ${fmtTime(wann)}`, klein: mit.length ? `${mein.title} mit ${mit.slice(0, 2).join(" und ")}${mit.length > 2 ? " und weiteren" : ""}` : mein.title };
    }
    // Runde 6 (simuliert): «Wer kommt mit raus?» war stillen Leuten zu direkt. Jetzt steht da, was läuft, ohne Aufforderung.
    return { gross: "Diese Woche draussen", klein: meine ? "Deine Spur hängt oben an der Schnur." : "Schau rein, sag zu, wenn du magst." };
  }, [karten, meine, w.users, now, gast]);

  const bild = useSzene(
    () =>
      AB.rubrik(heute, { fill: INK3 }) +
      AB.t(R, 112, kuerzen(lage.gross, "zahl", BR), "zahl") +
      (stand ? "" : AB.t(R, 134, kuerzen(lage.klein, "klein", BR), "klein", { fill: INK2 })),
    [heute, lage, stand],
  );

  const menschen = useSzene(() => {
    // Runde 6 (simuliert): Auch mit Linie lasen sich die runden Gesichter als Story-Kreise wie bei Instagram. Jetzt hängen
    // die Spuren als kleine Fotos an einer gezeichneten Schnur, wer sie zeigte, steht klein unten an der Ecke.
    // Gesehene werden blasser. Beim ersten Öffnen zieht sich die Schnur und die Fotos schwingen kurz.
    const ich = w.users[ME];
    const haken = (k: number) => fx(k);
    const P: [number, number][] = [[-8, SCHNUR_Y + 6]];
    for (let k = 0; k <= andere.length; k++) {
      if (k > 0) P.push([(haken(k - 1) + haken(k)) / 2, SCHNUR_Y + 7 + (hash(String(k)) % 4)]);
      P.push([haken(k), SCHNUR_Y]);
    }
    const ende = haken(andere.length);
    P.push([ende + FSCHRITT / 2, SCHNUR_Y + 8], [ende + FSCHRITT + 40, SCHNUR_Y + 4]);
    const d = "M" + P.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join("L");
    const schnur = frisch
      ? `<mask id="tag-linie" maskUnits="userSpaceOnUse" x="-20" y="0" width="${ende + FSCHRITT + 80}" height="${FHOCH}"><path class="tag-zug" d="${d}" pathLength="1" fill="none" stroke="#fff" stroke-width="12" stroke-linejoin="round"/></mask>` +
        `<g mask="url(#tag-linie)">${AB.zieh(d, { w: 1.6, c: INK2, wackel: 0.5, schritt: 3 })}</g>`
      : AB.zieh(d, { w: 1.6, c: INK2, wackel: 0.5, schritt: 3 });
    // Ein Foto an der Schnur: leicht schräg, mit einer Klammer oben.
    const karte = (k: number, key: string, innen: string, blass = false) => {
      const x = haken(k), winkel = ((hash(key) % 7) - 3) * 1.2;
      return (
        `<g transform="rotate(${winkel.toFixed(1)} ${x} ${SCHNUR_Y})"><g class="${frisch ? "spur-haengt--neu" : ""}" style="animation-delay:${(0.25 + k * 0.06).toFixed(2)}s"${blass ? ' opacity="0.5"' : ""}>` +
        innen +
        `<rect x="${x - 3}" y="${SCHNUR_Y - 5}" width="6" height="12" rx="1.5" fill="${INK2}"/>` +
        "</g></g>"
      );
    };
    const rahmen = (x: number) => `<rect x="${x - SPUR_HW}" y="${SCHNUR_Y + 2}" width="${2 * SPUR_HW}" height="${SPUR_H}" rx="6" fill="${WHITE}"/>`;
    const foto = (x: number, src: string, seed: string) =>
      rahmen(x) + AB.bild(src, x - SPUR_HW + 3, SCHNUR_Y + 5, 2 * SPUR_HW - 6, SPUR_H - 6, { r: 4, amp: 0, ecke: 0, seed });
    const du = (() => {
      const x = haken(0);
      const eigenes = meine ? stillOf(meine.stories[meine.stories.length - 1]?.media) : "";
      const innen = eigenes
        ? foto(x, eigenes, "spdu")
        : `<rect x="${x - SPUR_HW}" y="${SCHNUR_Y + 2}" width="${2 * SPUR_HW}" height="${SPUR_H}" rx="6" fill="none" stroke="${INK3}" stroke-width="1.6" stroke-dasharray="5 5"/>` +
          dot(x, SCHNUR_Y + 2 + SPUR_H / 2, 16, RED, "du-p") +
          AB.ikon("plus", x, SCHNUR_Y + 2 + SPUR_H / 2, 16, { c: WHITE, w: 2.4 });
      const ecke = !gast && eigenes ? dot(x - SPUR_HW + 4, SCHNUR_Y + SPUR_H, 13, GRUND, "du-w") + (bildnis(ich, x - SPUR_HW + 4, SCHNUR_Y + SPUR_H, 11) || gesicht(ich, x - SPUR_HW + 4, SCHNUR_Y + SPUR_H, { r: 11 })) : "";
      return karte(0, "du", innen + ecke) + AB.t(x, NAME_DY, "Du", "klein", { anchor: "middle", fill: INK2 });
    })();
    return (
      schnur +
      du +
      andere
        .map((r, k) => {
          const u = w.users[r.authorId], x = haken(k + 1);
          const st = r.stories[firstUnseen(r, gesehenBeimStart)] ?? r.stories[r.stories.length - 1];
          const src = stillOf(st?.media) || stillOf(u?.avatar) || stillOf(u?.photo);
          const innen = src ? foto(x, src, `sp${r.authorId}`) : rahmen(x) + `<rect x="${x - SPUR_HW + 3}" y="${SCHNUR_Y + 5}" width="${2 * SPUR_HW - 6}" height="${SPUR_H - 6}" rx="4" fill="${AB.SOFT}"/>`;
          const ex = x - SPUR_HW + 4, ey = SCHNUR_Y + SPUR_H;
          const ecke = dot(ex, ey, 13, GRUND, `spw${r.authorId}`) + (gast ? farbKopf(u?.id, undefined, ex, ey, 11, true) : gesicht(u, ex, ey, { r: 11 }));
          return (
            karte(k + 1, r.authorId, innen + ecke, r.seen) +
            AB.t(x, NAME_DY, kuerzen(u ? u.name.trim().split(/\s+/)[0] : "", "klein", FSCHRITT - 6, !r.seen), "klein", { anchor: "middle", fill: r.seen ? INK3 : INK, stark: !r.seen })
          );
        })
        .join("")
    );
  }, [andere, meine, gast, w.users, blobs, frisch, gesehenBeimStart]);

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
      abmachBerg() +
      karten
        .map((m, j) => {
          const wann = new Date(m.start), dabei = m.attendeeIds.includes(ME), frei = placesLeft(m);
          const tag = dayDiff(wann, now) > 6 ? fmtDay(wann) : gross(fmtRelDay(wann, now));
          const marken = [m.sample ? "Beispiel" : "", m.privat ? "Nur ihr" : "", m.fuer ? FUER_WORT[m.fuer] : ""].filter(Boolean);
          const andere = m.attendeeIds.filter((id) => id !== ME);
          return berg(m, j + 1, {
            tag: kuerzen(gast ? m.region : [tag, m.region || m.place.split(",")[0]].filter(Boolean).join(" · "), "klein", 2 * HW - 40, true),
            zeit: kuerzen(gast ? tag : fmtTime(wann), "zahl", 2 * HW - 30),
            leute: andere.slice(0, 3).map((id) => w.users[id]),
            mehr: Math.max(0, andere.length - 3),
            rechts: dabei ? "Du kommst" : frei === 0 ? "voll" : `${frei} frei`,
            marke: marken[0] ?? "",
            dabei,
            gast,
            neu: frisch,
          });
        })
        .join(""),
    [karten, gast, now, w.users, blobs, frisch],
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
      <h1 className="vorlesen">Start. Spuren von heute, die nächsten Treffen und Einblicke</h1>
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

          <div className="quer" style={{ left: 0, top: FOBEN, width: M.B, height: FHOCH }} role="group" aria-label="Spuren">
            <div className="inhalt" style={{ width: Math.max(M.B, reiheB) }}>
              <Szene html={menschen} h={FHOCH} w={Math.max(M.B, reiheB)} />
              <Tipp
                cx={fx(0)}
                y={0}
                w={FSCHRITT}
                h={FHOCH}
                label={meine ? "Deine Spur ansehen" : "Eine Spur zeigen: Foto oder Video wählen, 24 Stunden zu sehen"}
                onTap={() => (meine ? nav.zeigeStory(ME) : gast ? nav.tun(() => undefined) : story.oeffne())}
              />
              {andere.map((r, k) => (
                <Tipp key={r.authorId} cx={fx(k + 1)} y={0} w={FSCHRITT} h={FHOCH} label={`Spur von ${shortName(w.users[r.authorId]?.name ?? "")}${r.seen ? ", schon gesehen" : ""}`} onTap={() => nav.zeigeStory(r.authorId)} />
              ))}
            </div>
          </div>

          {karten.length > 0 && <Tipp x={RE - 64} y={TREFFEN_Y - 34} w={72} h={48} label="Alle Treffen ansehen" onTap={() => nav.go(ORT.treffen)} />}
          {(
            <div className="quer" style={{ left: 0, top: KY, width: M.B, height: BERG_H }} role="group" aria-label="Bald: die nächsten Treffen, zur Seite wischen">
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
      {story.feld}
      {stand && (
        // Der Satz steht unter den zwei Zeilen auf dem Foto, nicht darauf. Ist das Foto weggerollt, steht er unter dem Kopf.
        <p className="zeile zeile--marke" style={{ left: R, top: gerollt ? KOPF + 8 : 120, maxWidth: BR }} role="status">
          <StandZeile text={stand} />
        </p>
      )}
    </div>
  );
}
