// «Entdecken»: ein Reel füllt den Bildschirm. Acht Teile, wie im Heft gezeichnet (AB_reel, AB_strecke):
// Bild, drei Zeichen in einer Glas-Kapsel unten rechts, ein Satz, wer es war und was als Nächstes kommt, die Punkte, die Lupe, die Leiste.
// Hat ein Bild Ton (ein Video, oder ein Lied liegt darüber), steht oben links der Schalter dafür.

import { memo, useEffect, useRef, useState, type MouseEvent } from "react";
import type { Id, Reel } from "../../domain/types";
import { ME } from "../../domain/types";
import { initials, nextLine, nextMeetupOf, shortName } from "../../domain/rules";
import { fmtKm, fmtTrackTime } from "../../domain/time";
import { STRECKE_FELD } from "../../domain/strecke";
import { toggleLike, toggleSave } from "../../app/actions";
import { ORT, Szene, Tipp, Verweis, useApp, useEndlos, useAppState, useBlobs, useBuehne, useNav, useNow, useRuhig, useSzene, useWorld } from "../basis";
import { Bild } from "../bild";
import { Vorlagen } from "../teile";
import { ton, useLied, useTon } from "../ton";
import { liedZeile, spieltTon } from "../../data/musik";
import { AB, BR, M, NIGHT, R, RE, RED, WHITE, bildnis, breite, dot, gesicht, kopf, kuerzen, stillOf, tonOf } from "../z";
import { artFarbe } from "../karte";

const GR = M.zeichen.gross;

/** Ein Zeichen mit zwei Zuständen. Der Wechsel blendet in 0,1 Sekunden über, nichts hüpft. */
export function Zeichen({ x, y, aus, an, ist }: { x: number; y: number; aus: string; an: string; ist: boolean }) {
  return (
    <div className="zeichen" style={{ left: x - M.tipp / 2, top: y - M.tipp / 2 }}>
      <Szene html={aus} h={M.tipp} w={M.tipp} style={{ opacity: ist ? 0 : 1 }} />
      <Szene html={an} h={M.tipp} w={M.tipp} style={{ opacity: ist ? 1 : 0 }} />
    </div>
  );
}

/** Drei Punkte: mehr zum eigenen Beitrag. Weiss mit dunklem Rand wie die anderen Zeichen auf dem Bild. */
const MEHR_X = RE - M.zeichen.mittel / 2 - M.tipp;
const PUNKTE = (cx: number, cy: number) => [-8, 0, 8].map((d) => `<circle cx="${cx + d}" cy="${cy}" r="3.6" fill="#071319" opacity="0.5"/>`).join("") + [-8, 0, 8].map((d, i) => dot(cx + d, cy, 2.4, WHITE, `mp${i}`)).join("");

const mitte = M.tipp / 2;
export const HERZ = [AB.ikon("herz", mitte, mitte, GR, { c: WHITE, rand: true }), AB.ikon("herz", mitte, mitte, GR, { c: WHITE, rand: true, voll: true })];
export const BLASE = [AB.ikon("blase", mitte, mitte, GR, { c: WHITE, rand: true }), AB.ikon("blase", mitte, mitte, GR, { c: WHITE, rand: true, punkte: true })];
export const MERKEN = [AB.ikon("merken", mitte, mitte, GR, { c: WHITE, rand: true }), AB.ikon("merken", mitte, mitte, GR, { c: WHITE, rand: true, voll: true })];

/** Antworten auf ein Bild: Gipfel, Antworten, Merken liegen quer in einer Kapsel aus Glas, nicht als Spalte am Rand
 *  (Befund Runde 7: «rechte Spalte wie TikTok»). Wer den Gipfel setzt, sitzt als roter Punkt darauf: Rot bist du. */
const KF = M.tipp, KPAD = 4;
export const KAPSEL_B = 3 * KF + 2 * KPAD, KAPSEL_H = 52;
// Runde 17 (simuliert): «Milchglas, schwebende Leiste: der Look, den gerade alle Apps haben». Die Zeichen stehen jetzt
// ohne Glas direkt im Bild, weiss mit einem dunklen Rand, wie im Berg der Strecke.
const kz = (name: "herz" | "blase" | "merken" | "berg", o: Record<string, unknown> = {}) => AB.ikon(name, mitte, mitte, 26, { c: WHITE, w: M.strich.zeichen, rand: true, ...o });
// Runde 8 (simuliert): Das Herz in der Kapsel las sich wie Instagram und TikTok. Jetzt setzt man sich selbst auf den Gipfel:
// Ein Tipp, und dein roter Punkt springt auf den Berg (Rot bist du). Gezählt wird nichts.
const GIPFEL_X = mitte - 3.25, GIPFEL_Y = mitte - 8.2;
const K_HERZ = [kz("berg"), kz("berg") + `<g class="landet">${dot(GIPFEL_X, GIPFEL_Y - 5, 5.4, RED, "kg")}</g>`];
const K_BLASE = [kz("blase"), kz("blase", { punkte: true })];
const K_MERKEN = [kz("merken"), kz("merken", { voll: true })];
export function Kapsel(p: { rechts: number; y: number; herz: boolean; geschrieben: boolean; gemerkt: boolean; labels: [string, string, string]; onHerz: () => void; onAntworten: () => void; onMerken: () => void }) {
  const x0 = p.rechts - KAPSEL_B, cx = (i: number) => x0 + KPAD + KF / 2 + i * KF;
  return (
    <>
      <Zeichen x={cx(0)} y={p.y} aus={K_HERZ[0]} an={K_HERZ[1]} ist={p.herz} />
      <Zeichen x={cx(1)} y={p.y} aus={K_BLASE[0]} an={K_BLASE[1]} ist={p.geschrieben} />
      <Zeichen x={cx(2)} y={p.y} aus={K_MERKEN[0]} an={K_MERKEN[1]} ist={p.gemerkt} />
      <Tipp cx={cx(0)} cy={p.y} label={p.labels[0]} an={p.herz} onTap={p.onHerz} />
      <Tipp cx={cx(1)} cy={p.y} label={p.labels[1]} onTap={p.onAntworten} />
      <Tipp cx={cx(2)} cy={p.y} label={p.labels[2]} an={p.gemerkt} onTap={p.onMerken} />
    </>
  );
}
/** Mitte der Kapsel auf dem Reel: über dem Satz, rechts auf dem Rand. */
export const KAPSEL_Y = M.satzY - 58;

/** Glatte Linie durch Punkte (Catmull-Rom als Bézier), ohne Hand: Das Profil ist gemessen, nicht gezeichnet. */
export function glatt(P: [number, number][]): string {
  let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}

/** Wo auf dem Weg (0 bis 1) jedes Bild steht: die Länge der Linie bis zu seiner Stelle. */
function anteile(t: NonNullable<Reel["track"]>): number[] {
  const P = t.points.map(([x, y]): [number, number] => [x * STRECKE_FELD.b, y * STRECKE_FELD.h]);
  const bis = [0];
  for (let i = 1; i < P.length; i++) bis.push(bis[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const lang = bis[bis.length - 1] || 1;
  return t.pins.map((i) => (bis[Math.min(Math.max(0, i), bis.length - 1)] ?? 0) / lang);
}

/** Wo Berg, Gipfel und Leute auf der Strecke liegen. Strecke zeichnet damit, ReelBild setzt damit deinen Platz. */
function streckeMass(t: NonNullable<Reel["track"]>, nLeute: number, dy: number) {
  const unterFeld = 352 + dy / 3;
  const boden = M.satzY - 38 + dy, sockel = 22, PH = Math.max(60, Math.min(196, boden - sockel - unterFeld - 84));
  const hoehen = t.hoehen && t.hoehen.length >= 2 ? t.hoehen : [0, 0];
  const xAt = (f: number) => f * M.B;
  const yAt = (f: number) => {
    const p = f * (hoehen.length - 1), i = Math.min(Math.floor(p), hoehen.length - 2);
    return boden - sockel - (hoehen[i] + (hoehen[i + 1] - hoehen[i]) * (p - i)) * PH;
  };
  const oben = hoehen.indexOf(Math.max(...hoehen)) / (hoehen.length - 1);
  const KA = 28, halb = ((nLeute - 1) * KA) / 2;
  const gx0 = nLeute ? Math.min(Math.max(xAt(oben), R + 14 + halb), RE - 14 - halb) : xAt(oben);
  // Dein Platz: gleich neben den Leuten auf dem Gipfel, sonst auf der Spitze selbst.
  const px = !nLeute ? gx0 : gx0 + halb + KA <= RE - 14 ? gx0 + halb + KA : gx0 - halb - KA;
  return { unterFeld, boden, sockel, PH, hoehen, xAt, yAt, oben, KA, halb, gx0, platz: { x: px, y: yAt(px / M.B) - 15 } };
}

/**
 * Am Schluss die Strecke (Runde 6, simuliert: «drei grosse Zahlen wie bei Strava; zeigt sie als Berg wie überall in der
 * App, mit den Fotos von unterwegs auf der Linie»). Unten das Höhenprofil als Berg in der Farbe der Art, die Fotos
 * sitzen an ihrer Stelle am Grat, auf dem höchsten Punkt die Leute vom Treffen. Oben klein die Form des Wegs, ohne Karte,
 * und die Zahlen in einer Zeile.
 */
function Strecke({ reel, aktiv }: { reel: Reel; aktiv: boolean }) {
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const w = useWorld();
  const s = useAppState();
  const t = reel.track;
  const treffen = reel.meetupId ? w.meetups[reel.meetupId] : undefined;
  const html = useSzene(() => {
    if (!t) return "";
    const farbe = artFarbe(treffen ?? { group: "", title: reel.caption, short: "" });
    // Die Form des Wegs: klein und mittig, mit einem Punkt, wo ein Bild entstand.
    // Sie steht mittig im Raum zwischen den Zahlen und dem Berg, gemessen an ihrer wirklichen Höhe.
    const leute = treffen ? treffen.attendeeIds.slice(0, 5) : [];
    const { unterFeld, boden, xAt, yAt, KA, halb, gx0 } = streckeMass(t, leute.length, dy);
    const oberFeld = 132;
    const FB = 150, FH = (FB * STRECKE_FELD.h) / STRECKE_FELD.b, fx = (M.B - FB) / 2;
    const roh = AB.spur(fx, 0, FB, FH, { punkte: t.points, amp: 0.8, schritt: 5 });
    const ys = roh.P.map((p) => p[1]);
    const fy = (oberFeld + unterFeld) / 2 - (Math.min(...ys) + Math.max(...ys)) / 2;
    const form = AB.spur(fx, fy, FB, FH, { punkte: t.points, amp: 0.8, schritt: 5 });
    const [sx, sy] = form.P[0];
    const formPunkte = t.pins.map((stelle, k) => (form.P[stelle] ? dot(form.P[stelle][0], form.P[stelle][1], 3.4, WHITE, "fp" + k) : "")).join("");
    const maske = `sp-${reel.id}`;
    // Das Profil: über die ganze Breite, flach, wenn die Datei keine Höhen hat.
    const hoehen = t.hoehen && t.hoehen.length >= 2 ? t.hoehen : [0, 0];
    const grat = hoehen.map((_, i): [number, number] => [xAt(i / (hoehen.length - 1)), yAt(i / (hoehen.length - 1))]);
    const gratD = glatt(grat);
    const berg = `<path d="${gratD}L${M.B} ${boden + 400}L0 ${boden + 400}Z" fill="${farbe.bg}"/>` + AB.zieh(gratD, { w: M.strich.linie, c: WHITE, wackel: 0.2 });
    // Die Leute vom Treffen auf dem höchsten Punkt, wie auf «Start», jeder auf dem Grat. Für Gäste nur Farben.
    const koepfe = leute
      .map((id, i) => {
        const x = gx0 - halb + i * KA, y = yAt(x / M.B) - 15;
        return dot(x, y, 14, WHITE, "kf" + i) + (s.account ? gesicht(w.users[id], x, y, { r: 12 }) : kopf(id, undefined, x, y, 12, true));
      })
      .join("");
    const ueberKoepfen = (x: number) => leute.length > 0 && Math.abs(x - gx0) < halb + 40;
    // Die Fotos: über ihrer Stelle am Grat, nie unter der Kapsel. Liegen zwei nah, steht das zweite höher.
    let vorher = -99, hoch = false;
    const fotos = anteile(t)
      .map((f, k) => {
        const foto = stillOf(reel.slides[k]);
        const gx = xAt(f), gy = yAt(f);
        const x = Math.min(Math.max(gx, R + 24), RE - 24);
        hoch = Math.abs(x - vorher) < 52 ? !hoch : false;
        vorher = x;
        // Über den Köpfen auf dem Gipfel steht ein Foto höher.
        const y0 = ueberKoepfen(x) ? Math.min(gy, yAt(gx0 / M.B)) - (hoch ? 104 : 72) : gy - (hoch ? 82 : 48);
        const y = x + 24 > RE - KAPSEL_B - 8 ? Math.min(y0, KAPSEL_Y + dy - KAPSEL_H / 2 - 8 - 24) : y0;
        return (
          AB.strecke(gx, gy, x, y + 24, { w: 1.4, c: WHITE, opacity: 0.85 }) +
          dot(gx, gy, 4.2, WHITE, "pn" + k) +
          (foto ? AB.bild(foto, x - 24, y - 24, 48, 48, { r: 24, amp: 0.5, ecke: 0.5 }) : "") +
          AB.ring(x, y, 24, { w: 2.4, c: WHITE, seed: "pr" + k })
        );
      })
      .join("");
    const zahlen = [fmtKm(t.km), t.up > 0 ? `${t.up} m hinauf` : "", t.minutes > 0 ? fmtTrackTime(t.minutes) : ""].filter(Boolean).join(" · ");
    // Runde 24 (simuliert): «11,4 km · 860 m hinauf oben ist genau Strava», «die Zahlen oben weglassen». Gross steht jetzt,
    // mit wem man unterwegs war (oder der Satz); die Zahlen stehen leise darunter, für wen es wissen will.
    const vornamen = s.account ? leute.filter((id) => id !== reel.authorId).map((id) => (w.users[id]?.name ?? "").trim().split(/\s+/)[0]).filter(Boolean).slice(0, 3) : [];
    const mit = vornamen.length ? `Mit ${vornamen.length > 1 ? vornamen.slice(0, -1).join(", ") + " und " + vornamen[vornamen.length - 1] : vornamen[0]} hinauf` : reel.caption;
    return (
      AB.decke(0, 0, M.B, H) +
      AB.rubrik("Die Strecke", { fill: WHITE }) +
      AB.t(R, 106, kuerzen(mit, "titel", BR, true), "titel", { fill: WHITE }) +
      AB.t(R, 128, zahlen, "klein", { fill: WHITE, opacity: 0.62 }) +
      // Die Linie zieht sich in 0,3 Sekunden: eine Maske gibt sie von vorne nach hinten frei.
      `<mask id="${maske}" maskUnits="userSpaceOnUse" x="0" y="0" width="${M.B}" height="${H}"><path class="spur-zug" d="${form.d}" pathLength="1" fill="none" stroke="#fff" stroke-width="12" stroke-linejoin="round"/></mask>` +
      `<g mask="url(#${maske})">${AB.zieh(form.d, { w: M.strich.zeichen, c: WHITE, wackel: 0.3 })}</g>` +
      AB.ring(sx, sy, 4.5, { w: 2, c: WHITE, fill: NIGHT, seed: "start" }) +
      formPunkte +
      `<g class="strecke-berg">${berg}</g>` +
      `<g class="spur-pins">${fotos}${koepfe}</g>`
    );
  }, [t, reel.id, reel.slides, reel.caption, treffen, s.account, w.users, H, dy, blobs]);
  if (!t) return null;
  const hinten = stillOf(reel.slides[reel.slides.length - 1]);
  return (
    <div className={aktiv ? "bild strecke an" : "bild strecke"}>
      {hinten && <img className="unscharf" src={hinten} alt="" />}
      <Szene html={html} h={H} />
      <p className="vorlesen">{`Die Strecke: ${fmtKm(t.km)}, ${t.up} Meter hinauf${t.minutes > 0 ? `, ${fmtTrackTime(t.minutes)} unterwegs` : ""}.${t.hoehen ? " Darunter das Höhenprofil als Berg, die Fotos an ihrer Stelle." : ""}`}</p>
    </div>
  );
}

const ReelBild = memo(function ReelBild({ reel, aktiv, nah }: { reel: Reel; aktiv: boolean; nah: boolean }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const ruhig = useRuhig();
  const blobs = useBlobs();
  const bilder = useRef<HTMLDivElement>(null);
  const [akt, setAkt] = useState(0);
  const [halt, setHalt] = useState(false);
  const [videos, setVideos] = useState<Record<number, HTMLVideoElement | null>>({});

  const author = w.users[reel.authorId];
  const next = nextMeetupOf(reel.authorId, Object.values(w.meetups), now);
  const n = reel.slides.length + (reel.track ? 1 : 0);
  const aufStrecke = !!reel.track && akt === n - 1;
  const name = author ? shortName(author.name) : "";
  // Erfundene Menschen sind beim Namen als Beispiel erkennbar, nicht erst im Steckbrief (Befund Runde 2).
  const nameZeile = author?.sample ? `${name} · Beispiel` : name;
  const ini = author ? initials(author.name) : "?";
  const weiter = next ? kuerzen(nextLine(next), "klein", 230) : "";
  const pfeilX = R + 52 + breite(weiter, "klein") + 10;
  const satz = kuerzen(reel.caption, "text", BR);
  const eigen = reel.authorId === ME;
  // Mit Konto lässt sich ein fremder Einblick melden: hinter denselben drei Punkten.
  const punkte = eigen || (s.account && !!app.remote);
  const vorname = author?.name.trim().split(/\s+/)[0] ?? "";
  const geschrieben = w.comments.some((c) => c.reelId === reel.id);
  const herz = s.liked.includes(reel.id);
  const gemerkt = s.saved.includes(reel.id);
  const laut = useTon();
  const lied = reel.song ? kuerzen(liedZeile(reel.song), "klein", 200) : "";
  const hatTon = spieltTon(reel.song) || reel.slides[akt]?.kind === "video";
  /** Freie Musik und verlinkte Lieder führen zu ihrer Quelle: Dort steht, wer sie gemacht hat. */
  const liedZiel = reel.song?.link ?? reel.song?.quelle;
  // Ein Lied läuft über alle Bilder des Reels und hält mit dem Video an.
  useLied(tonOf(reel.song), aktiv && !halt);

  const schleier = useSzene(() => AB.hauch(0, 110, 0.36, 0) + AB.schleier(596 + dy, 672 + dy, M.schleier, 0.82, H), [H, dy]);
  // Runde 14 und 15 (simuliert): «Bei 31 die drei Knöpfe ins Bild einbauen, den Gipfel direkt auf dem Berg antippen.»
  // Auf der Strecke gibt es keine Kapsel: Auf dem Gipfel wartet ein leerer Platz, ein Tipp setzt deinen roten Punkt darauf.
  // Antworten und Merken stehen weiss direkt im Berg, unter dem Gipfel.
  const treffen = reel.meetupId ? w.meetups[reel.meetupId] : undefined;
  const gipfel = reel.track ? streckeMass(reel.track, treffen ? Math.min(5, treffen.attendeeIds.length) : 0, dy) : undefined;
  const imBerg = gipfel ? Math.min(Math.max(gipfel.gx0, R + M.tipp), RE - M.tipp) : 0;
  const platz = useSzene(
    () =>
      gipfel
        ? herz
          ? `<g class="landet">${dot(gipfel.platz.x, gipfel.platz.y, 14, WHITE, "dp")}${dot(gipfel.platz.x, gipfel.platz.y, 11, RED, "du")}</g>`
          : `<circle cx="${gipfel.platz.x}" cy="${gipfel.platz.y}" r="13" fill="#071319" fill-opacity="0.28" stroke="${WHITE}" stroke-width="2.4" stroke-dasharray="5 4"/>`
        : "",
    [gipfel?.platz.x, gipfel?.platz.y, herz],
  );
  const fest = useSzene(
    () =>
      AB.ikon("lupe", RE - M.zeichen.mittel / 2, M.rubrikY, M.zeichen.mittel, { c: WHITE, rand: true }) +
      // Wo bin ich? Der Ort steht oben in der Mitte, weil unten nur Zeichen stehen (Befund Runde 1). Ein Lied hat dort Vorrang.
      // Runde 44 (simuliert): «"Die Strecke" und "Umschau" überschneiden sich fast». Auf einer Strecke steht nur deren Name.
      (lied || reel.track ? "" : AB.t(M.B / 2, M.rubrikY + 5, "Umschau", "rubrik", { anchor: "middle", fill: WHITE })) +
      // Drei Punkte: am eigenen Beitrag «Entfernen», an fremden «Melden».
      (punkte ? PUNKTE(MEHR_X, M.rubrikY) : "") +
      (hatTon || lied ? AB.ikon(hatTon ? (laut ? "ton" : "stumm") : "note", R + M.zeichen.mittel / 2, M.rubrikY, M.zeichen.mittel, { c: WHITE, rand: true }) + (lied ? AB.t(R + M.zeichen.mittel + 10, M.rubrikY + 5, lied, "klein", { fill: WHITE }) : "") : "") +
      // Auf der Strecke steht statt des Satzes, woher die Linie kommt.
      (aufStrecke
        ? // Runde 31 (simuliert): «die kleinen grauen Sätze weglassen». Eine Zeile statt zwei.
          AB.t(R, M.satzY + dy, kuerzen(eigen ? "Aus deiner Uhr, ohne Start und Ziel." : `Aus der Uhr von ${vorname}, ohne Start und Ziel.`, "klein", BR), "klein", { fill: WHITE })
        : AB.t(R, M.satzY + dy, satz, "text", { fill: WHITE })) +
      AB.autor({ y: M.autorY + dy, ini, name: nameZeile, weiter, pfeilX }) +
      bildnis(author, R + 20, M.autorY + dy, 20) +
      (n > 1 ? AB.weg(n, akt, { y: M.autorY + dy }) : ""),
    [satz, ini, nameZeile, weiter, pfeilX, n, akt, dy, aufStrecke, eigen, punkte, vorname, author, blobs, hatTon, laut, lied, !!reel.track],
  );

  const geh = (i: number) => bilder.current?.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * M.B, behavior: ruhig ? "auto" : "smooth" });

  // Pfeiltasten links und rechts: voriges und nächstes Bild.
  useEffect(() => {
    if (!aktiv) return;
    const on = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector('[aria-modal="true"]')) return;
      if (e.key === "ArrowRight") geh(akt + 1);
      else if (e.key === "ArrowLeft") geh(akt - 1);
      else if (e.key === " " && reel.slides[akt]?.kind === "video") setHalt((h) => !h);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  // Rechter Rand: nächstes Bild. Linker Rand: zurück. Sonst hält ein Tipp ein Video an (Regel 12).
  const tipp = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    if (x > 0.72 && akt < n - 1) geh(akt + 1);
    else if (x < 0.28 && akt > 0) geh(akt - 1);
    else if (reel.slides[akt]?.kind === "video") setHalt((h) => !h);
  };

  if (!author) return <section className="reel" style={{ height: H }} />;
  const zumMenschen = () => (author.id === ME ? nav.go(ORT.ich) : nav.push({ k: "profil", userId: author.id }));

  return (
    <section className="reel" style={{ height: H }} aria-label={`Einblick von ${name}: ${reel.caption}`} inert={!aktiv}>
      {nah && (
        <div className="bilder" ref={bilder} onScroll={(e) => setAkt(Math.round(e.currentTarget.scrollLeft / M.B))} onClick={tipp}>
          {reel.slides.map((m, i) => (
            <div className="bild" key={i}>
              <Bild m={m} spielt={aktiv && akt === i && !halt} ton={!spieltTon(reel.song)} onVideo={(v) => setVideos((alt) => (alt[i] === v ? alt : { ...alt, [i]: v }))} />
              {/* Der Schleier gehört zum Bild; was die Person darauf gesetzt hat, steht darüber und bleibt so hell wie beim Bearbeiten. */}
              <Szene html={schleier} h={H} />
              <Vorlagen parts={reel.parts?.[i] ?? LEER} aktiv={aktiv && akt === i} video={m.kind === "video" ? videos[i] : undefined} />
            </div>
          ))}
          {reel.track && <Strecke reel={reel} aktiv={aktiv && aufStrecke} />}
        </div>
      )}
      <Szene html={fest} h={H} />
      {aufStrecke && gipfel ? (
        <>
          <Szene html={platz} h={H} />
          <Tipp cx={gipfel.platz.x} cy={gipfel.platz.y} label="Gipfel setzen" an={herz} onTap={() => nav.tun(() => toggleLike(app, reel.id))} />
          <Zeichen x={imBerg - M.tipp / 2 - 4} y={KAPSEL_Y + dy} aus={K_BLASE[0]} an={K_BLASE[1]} ist={geschrieben} />
          <Zeichen x={imBerg + M.tipp / 2 + 4} y={KAPSEL_Y + dy} aus={K_MERKEN[0]} an={K_MERKEN[1]} ist={gemerkt} />
          <Tipp cx={imBerg - M.tipp / 2 - 4} cy={KAPSEL_Y + dy} label={geschrieben ? "Antworten lesen und schreiben" : "Antworten"} onTap={() => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))} />
          <Tipp cx={imBerg + M.tipp / 2 + 4} cy={KAPSEL_Y + dy} label="Merken" an={gemerkt} onTap={() => nav.tun(() => toggleSave(app, reel.id))} />
        </>
      ) : (
      <Kapsel
        rechts={RE}
        y={KAPSEL_Y + dy}
        herz={herz}
        geschrieben={geschrieben}
        gemerkt={gemerkt}
        labels={["Gipfel setzen", geschrieben ? "Antworten lesen und schreiben" : "Antworten", "Merken"]}
        onHerz={() => nav.tun(() => toggleLike(app, reel.id))}
        onAntworten={() => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))}
        onMerken={() => nav.tun(() => toggleSave(app, reel.id))}
      />
      )}

      <Tipp x={RE - M.zeichen.mittel / 2 - M.tipp / 2} y={M.oben} label="Leute finden" onTap={() => nav.open({ k: "suche" })} />
      {eigen && <Tipp cx={MEHR_X} cy={M.rubrikY} label="Mehr zu deinem Einblick: entfernen" onTap={() => nav.open({ k: "beitrag", reelId: reel.id })} />}
      {punkte && !eigen && <Tipp cx={MEHR_X} cy={M.rubrikY} label={`Mehr: Einblick von ${name} melden`} onTap={() => nav.open({ k: "melden", art: "einblick", sache: reel.id, wen: reel.authorId, was: `Einblick von ${name}` })} />}
      {liedZiel && <Verweis x={R + M.zeichen.mittel + 6} y={M.oben} w={breite(lied, "klein") + 8} href={liedZiel} label={`Lied: ${reel.song ? liedZeile(reel.song) : ""}. Bei der Quelle öffnen`} />}
      {hatTon && <Tipp x={R + M.zeichen.mittel / 2 - M.tipp / 2} y={M.oben} w={lied && !liedZiel ? M.tipp + 4 + breite(lied, "klein") : M.tipp} label={`${reel.song ? `Lied: ${reel.song.title}. ` : ""}${laut ? "Ton ausschalten" : "Ton einschalten"}`} an={laut} onTap={() => ton.setze(!laut)} />}
      <Tipp cx={R + 20} cy={M.autorY + dy} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
      <Tipp
        x={R + 48}
        y={M.autorY + dy - M.tipp / 2}
        w={Math.max(120, pfeilX + 14 - (R + 48))}
        label={next ? `${name}. ${nextLine(next)}. Treffen ansehen` : `Steckbrief von ${name}`}
        onTap={() => (next ? nav.zeigeTreffen(next.id) : zumMenschen())}
      />
    </section>
  );
});

const LEER: never[] = [];

interface Props {
  /** Der Ort ist zu sehen und nichts liegt darüber. */
  aktiv: boolean;
  /** Dieses Reel soll gezeigt werden. `n` zählt hoch, damit dasselbe Reel zweimal verlangt werden kann. */
  ziel: { reelId: Id; n: number } | null;
  /** Ein anderes Reel steht im Bild. */
  onWechsel: () => void;
}

export function Entdecken({ aktiv, ziel, onWechsel }: Props) {
  const w = useWorld();
  const { H } = useBuehne();
  const ruhig = useRuhig();
  const feed = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const reels = w.reels;
  const stand = useRef({ index, H });
  stand.current = { index, H };

  useEffect(() => {
    if (!ziel) return;
    const i = reels.findIndex((r) => r.id === ziel.reelId);
    if (i < 0) return;
    setIndex(i);
    feed.current?.scrollTo({ top: i * stand.current.H });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ziel]);

  // Ändert das Fenster seine Höhe, bleibt dasselbe Reel im Bild.
  useEffect(() => {
    feed.current?.scrollTo({ top: stand.current.index * H });
  }, [H]);

  useEffect(() => {
    if (!aktiv) return;
    const on = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector('[aria-modal="true"]')) return;
      const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      feed.current?.scrollTo({ top: Math.max(0, Math.min(reels.length - 1, stand.current.index + d)) * stand.current.H, behavior: ruhig ? "auto" : "smooth" });
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [aktiv, reels.length, ruhig]);

  const rollt = () => {
    const el = feed.current;
    if (!el) return;
    const i = Math.max(0, Math.min(reels.length - 1, Math.round(el.scrollTop / H)));
    if (i === index) return;
    setIndex(i);
    onWechsel();
  };
  // Endlos: Drei vor dem letzten holt die App die nächsten.
  useEndlos(reels, index >= reels.length - 3);

  return (
    <div className="ansicht ansicht--nacht">
      <h1 className="vorlesen">Umschau</h1>
      <div className="feed" ref={feed} onScroll={rollt}>
        {/* Gebaut werden nur die Einblicke um den sichtbaren herum. Die anderen halten als leere Fläche ihren Platz,
            damit das Wischen gleich einrastet (Rückmeldung «es laggt»: vorher stand die ganze Reihe im Speicher). */}
        {reels.map((r, i) =>
          Math.abs(i - index) <= 2 ? (
            <ReelBild key={r.id} reel={r} aktiv={aktiv && i === index} nah={Math.abs(i - index) <= 1} />
          ) : (
            <section key={r.id} className="reel" style={{ height: H }} aria-hidden="true" />
          ),
        )}
      </div>
    </div>
  );
}
