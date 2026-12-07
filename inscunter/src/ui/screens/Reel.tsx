// «Entdecken»: ein Reel füllt den Bildschirm. Acht Teile, wie im Heft gezeichnet (AB_reel, AB_strecke):
// Bild, drei Zeichen rechts, ein Satz, wer es war und was als Nächstes kommt, die Punkte, die Lupe, die Leiste.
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
import { AB, BR, M, NIGHT, R, RE, WHITE, bildnis, breite, dot, kuerzen, stillOf, tonOf } from "../z";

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
const PUNKTE = (cx: number, cy: number) => [-8, 0, 8].map((d) => `<circle cx="${cx + d}" cy="${cy}" r="3.6" fill="#08101A" opacity="0.5"/>`).join("") + [-8, 0, 8].map((d, i) => dot(cx + d, cy, 2.4, WHITE, `mp${i}`)).join("");

const mitte = M.tipp / 2;
export const HERZ = [AB.ikon("herz", mitte, mitte, GR, { c: WHITE, rand: true }), AB.ikon("herz", mitte, mitte, GR, { c: WHITE, rand: true, voll: true })];
export const BLASE = [AB.ikon("blase", mitte, mitte, GR, { c: WHITE, rand: true }), AB.ikon("blase", mitte, mitte, GR, { c: WHITE, rand: true, punkte: true })];
export const MERKEN = [AB.ikon("merken", mitte, mitte, GR, { c: WHITE, rand: true }), AB.ikon("merken", mitte, mitte, GR, { c: WHITE, rand: true, voll: true })];

/** Am Schluss die Strecke: eine weisse Linie ohne Karte, drei Zahlen, die Fotos an ihrer Stelle. */
function Strecke({ reel, aktiv }: { reel: Reel; aktiv: boolean }) {
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const t = reel.track;
  const html = useSzene(() => {
    if (!t) return "";
    const s = AB.spur(40, 184 + dy / 2, STRECKE_FELD.b, STRECKE_FELD.h, { punkte: t.points, amp: 1.1, schritt: 5 });
    const pins = t.pins
      .map((stelle, k) => {
        const p = s.P[stelle];
        if (!p) return "";
        const [x, y] = p;
        let dx = k % 2 ? -36 : 32;
        if (x + dx + 20 > RE) dx = -36;
        if (x + dx - 20 < R) dx = 32;
        const foto = stillOf(reel.slides[k]);
        return (
          AB.strecke(x, y, x + dx * 0.62, y - 14, { w: 1.3, c: WHITE, opacity: 0.75 }) +
          dot(x, y, 3.7, WHITE, "pn" + k) +
          (foto ? AB.bild(foto, x + dx - 20, y - 38, 40, 40, { r: 20, amp: 0.6, ecke: 0.6 }) : "") +
          AB.ring(x + dx, y - 18, 20, { w: 2, c: WHITE, seed: "pr" + k })
        );
      })
      .join("");
    const [sx, sy] = s.P[0];
    const zahl = (x: number, a: string, b: string) => AB.t(x, 116, a, "kopf", { fill: WHITE }) + AB.t(x, 136, b, "klein", { fill: WHITE });
    const maske = `sp-${reel.id}`;
    return (
      AB.decke(0, 0, M.B, H) +
      AB.rubrik("Die Strecke", { fill: WHITE }) +
      zahl(R, fmtKm(t.km), "Strecke") +
      zahl(R + BR / 3, `${t.up} m`, "hinauf") +
      (t.minutes > 0 ? zahl(R + (2 * BR) / 3, fmtTrackTime(t.minutes), "unterwegs") : "") +
      // Die Linie zieht sich in 0,3 Sekunden: eine Maske gibt sie von vorne nach hinten frei.
      `<mask id="${maske}" maskUnits="userSpaceOnUse" x="0" y="0" width="${M.B}" height="${H}"><path class="spur-zug" d="${s.d}" pathLength="1" fill="none" stroke="#fff" stroke-width="14" stroke-linejoin="round"/></mask>` +
      `<g mask="url(#${maske})">${AB.zieh(s.d, { w: M.strich.linie, c: WHITE, wackel: 0.4 })}</g>` +
      AB.ring(sx, sy, 6, { w: 2.4, c: WHITE, fill: NIGHT, seed: "start" }) +
      `<g class="spur-pins">${pins}</g>`
    );
  }, [t, reel.id, reel.slides, H, dy, blobs]);
  if (!t) return null;
  const hinten = stillOf(reel.slides[reel.slides.length - 1]);
  return (
    <div className={aktiv ? "bild strecke an" : "bild strecke"}>
      {hinten && <img className="unscharf" src={hinten} alt="" />}
      <Szene html={html} h={H} />
      <p className="vorlesen">{`Die Strecke: ${fmtKm(t.km)}, ${t.up} Meter hinauf${t.minutes > 0 ? `, ${fmtTrackTime(t.minutes)} unterwegs` : ""}.`}</p>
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
  const fest = useSzene(
    () =>
      AB.ikon("lupe", RE - M.zeichen.mittel / 2, M.rubrikY, M.zeichen.mittel, { c: WHITE, rand: true }) +
      // Wo bin ich? Der Ort steht oben in der Mitte, weil unten nur Zeichen stehen (Befund Runde 1). Ein Lied hat dort Vorrang.
      (lied ? "" : AB.t(M.B / 2, M.rubrikY + 5, "Umschau", "rubrik", { anchor: "middle", fill: WHITE })) +
      // Drei Punkte: am eigenen Beitrag «Entfernen», an fremden «Melden».
      (punkte ? PUNKTE(MEHR_X, M.rubrikY) : "") +
      (hatTon || lied ? AB.ikon(hatTon ? (laut ? "ton" : "stumm") : "note", R + M.zeichen.mittel / 2, M.rubrikY, M.zeichen.mittel, { c: WHITE, rand: true }) + (lied ? AB.t(R + M.zeichen.mittel + 10, M.rubrikY + 5, lied, "klein", { fill: WHITE }) : "") : "") +
      // Auf der Strecke steht statt des Satzes, woher die Linie kommt.
      (aufStrecke
        ? AB.t(R, M.satzY - 11 + dy, eigen ? "Aus deiner Uhr." : `Aus der Uhr von ${vorname}.`, "klein", { fill: WHITE }) +
          AB.t(R, M.satzY + 7 + dy, "Anfang und Ende sind weggeschnitten.", "klein", { fill: WHITE })
        : AB.t(R, M.satzY + dy, satz, "text", { fill: WHITE })) +
      AB.autor({ y: M.autorY + dy, ini, name: nameZeile, weiter, pfeilX }) +
      bildnis(author, R + 20, M.autorY + dy, 20) +
      (n > 1 ? AB.weg(n, akt, { y: M.autorY + dy }) : ""),
    [satz, ini, nameZeile, weiter, pfeilX, n, akt, dy, aufStrecke, eigen, punkte, vorname, author, blobs, hatTon, laut, lied],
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
  const sy = (i: number) => M.spalte.ys[i] + dy / 2;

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
      <Zeichen x={M.spalte.x} y={sy(0)} aus={HERZ[0]} an={HERZ[1]} ist={herz} />
      <Zeichen x={M.spalte.x} y={sy(1)} aus={BLASE[0]} an={BLASE[1]} ist={geschrieben} />
      <Zeichen x={M.spalte.x} y={sy(2)} aus={MERKEN[0]} an={MERKEN[1]} ist={gemerkt} />

      <Tipp x={RE - M.zeichen.mittel / 2 - M.tipp / 2} y={M.oben} label="Leute finden" onTap={() => nav.open({ k: "suche" })} />
      {eigen && <Tipp cx={MEHR_X} cy={M.rubrikY} label="Mehr zu deinem Einblick: entfernen" onTap={() => nav.open({ k: "beitrag", reelId: reel.id })} />}
      {punkte && !eigen && <Tipp cx={MEHR_X} cy={M.rubrikY} label={`Mehr: Einblick von ${name} melden`} onTap={() => nav.open({ k: "melden", art: "einblick", sache: reel.id, wen: reel.authorId, was: `Einblick von ${name}` })} />}
      {liedZiel && <Verweis x={R + M.zeichen.mittel + 6} y={M.oben} w={breite(lied, "klein") + 8} href={liedZiel} label={`Lied: ${reel.song ? liedZeile(reel.song) : ""}. Bei der Quelle öffnen`} />}
      {hatTon && <Tipp x={R + M.zeichen.mittel / 2 - M.tipp / 2} y={M.oben} w={lied && !liedZiel ? M.tipp + 4 + breite(lied, "klein") : M.tipp} label={`${reel.song ? `Lied: ${reel.song.title}. ` : ""}${laut ? "Ton ausschalten" : "Ton einschalten"}`} an={laut} onTap={() => ton.setze(!laut)} />}
      <Tipp cx={M.spalte.x} cy={sy(0)} label="Herz" an={herz} onTap={() => nav.tun(() => toggleLike(app, reel.id))} />
      <Tipp cx={M.spalte.x} cy={sy(1)} label={geschrieben ? "Antworten lesen und schreiben" : "Antworten"} onTap={() => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))} />
      <Tipp cx={M.spalte.x} cy={sy(2)} label="Merken" an={gemerkt} onTap={() => nav.tun(() => toggleSave(app, reel.id))} />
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
