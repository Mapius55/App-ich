// Ein Reel bearbeiten (AB_schnitt): drei Vorlagen, mehr nicht. Wort, Linie, Kreis.
// Gezogenes zieht sich in 0,3 Sekunden, Gesetztes steht in 0,1 da (Entscheidungen 16 bis 18).
// Dazu, nicht im Heft gezeichnet: der Stift für freie Striche, eine Farbe je Teil, eine Farbstimmung je Bild und ein Lied.
// Was nach «Fertig» kommt, ist im Heft nicht gezeichnet: ein Blatt mit zwei Wegen, Beitrag (mit dem einen Satz) oder Story.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent as RPointerEvent } from "react";
import type { Media, Part, Song, Track } from "../../domain/types";
import { GPX_MAX_BYTES, gpxZuStrecke } from "../../domain/strecke";
import { LOOKS } from "../../domain/looks";
import { CAPTION_MAX, PARTS_PER_SLIDE, STROKES_PER_SLIDE, WORD_MAX, canAddPart, canDraw, clampCaption, clampWord, thinStroke } from "../../domain/rules";
import { fmtClock, fmtKm } from "../../domain/time";
import { LIEDER } from "../../data/lieder";
import { DIENST_NAME, lizenzName, liedLink, liedVonLink, sucheMusik, type Fund } from "../../data/musik";
import { SONG_TITLE_MAX, postReel, postStory, storeBlob } from "../../app/actions";
import { isAudio } from "../../infra/media";
import { Blatt, Feld, Heim, NACH_ZURUECK, ORT, Szene, Tipp, Zurueck, blattOben, useApp, useBuehne, useNav, useRuhig, useSzene, type ZeigeArt } from "../basis";
import { glatt } from "./Reel";
import { bergVerlauf } from "../karte";
import { Bild, faerben } from "../bild";
import { FARBEN, Vorlagen, teilHtml, useBildMass, wortX } from "../teile";
import { probe, useLied } from "../ton";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, breite, dot, grenze, kuerzen, rememberBlob, tonOf, umbruch, type ZeichenName, wartetSatz, GRUND } from "../z";

type Art = Part["kind"];
/** Was gesetzt wird und zu den drei Teilen zählt. Striche mit dem Stift zählen für sich. */
type Setzbar = Exclude<Art, "strich">;
const NAME: Record<Art, string> = { wort: "Wort", linie: "Linie", kreis: "Kreis", strich: "Strich" };
const ZEICHEN = { wort: "wort", linie: "linie", kreis: "ring" } as const;
const WERKZEUG: Setzbar[] = ["wort", "linie", "kreis"];
/** Sechs Werkzeuge im gleichen Schritt über die ganze Breite. */
const WX = (i: number) => R + 14 + (i * (BR - 28)) / 5;
/** Die Zeile unter der Rubrik: Farben, Stimmungen oder ein Hinweis. */
const OBEN = 110;
const FX = (i: number) => R + 12 + i * 32;
const LX = (i: number) => R + ((i + 0.5) * BR) / LOOKS.length;
const ZAHL = ["", "Ein Strich", "Zwei Striche", "Drei Striche", "Vier Striche", "Fünf Striche", "Sechs Striche"];
const BLASS = "#B4BEC7";
/** Der Griff am Kreis sitzt unten rechts auf dem Strich, das Kreuz gegenüber. */
const GW = 0.72, GX = Math.cos(GW) * 1.03, GY = Math.sin(GW) * 1.03;

const mitte = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const rund = (v: number) => Math.round(v * 10) / 10;
const imBild = (x: number, y: number): [number, number] => [rund(grenze(x, 12, M.B - 12)), rund(grenze(y, 96, 700))];
/** Abstand eines Punkts zur Strecke von a nach b */
function zurStrecke(a: [number, number], b: [number, number], x: number, y: number): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? grenze(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1) : 0;
  return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
}

/** Trifft ein Tipp dieses Teil? */
function trifft(p: Part, x: number, y: number): boolean {
  if (p.kind === "kreis") return ((x - p.x) / (p.r * p.wide + 14)) ** 2 + ((y - p.y) / (p.r + 14)) ** 2 <= 1;
  if (p.kind === "strich") return p.points.some((q, i) => i > 0 && zurStrecke(p.points[i - 1], q, x, y) < 22);
  if (p.kind === "wort") {
    const wx = wortX(p), w = breite(p.text || " ", M.vorlage.wort);
    return x >= wx - 16 && x <= wx + w + 16 && y >= p.y - 38 && y <= p.y + 20;
  }
  const c = [2 * p.m[0] - (p.a[0] + p.b[0]) / 2, 2 * p.m[1] - (p.a[1] + p.b[1]) / 2];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, u = 1 - t;
    if (Math.hypot(u * u * p.a[0] + 2 * u * t * c[0] + t * t * p.b[0] - x, u * u * p.a[1] + 2 * u * t * c[1] + t * t * p.b[1] - y) < 26) return true;
  }
  return false;
}

/** Wo das Kreuz zum Entfernen steht. */
function kreuzOrt(p: Part): [number, number] {
  if (p.kind === "kreis") return [p.x - GX * p.r * p.wide, p.y - GY * p.r];
  if (p.kind === "strich") return [grenze(p.points[0][0] - 18, 18, M.B - 18), grenze(p.points[0][1] - 18, 104, 700)];
  if (p.kind === "linie") {
    const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], l = Math.hypot(dx, dy) || 1;
    // neben der Biegung, auf der Seite, zu der sie sich wölbt
    const m0 = mitte(p.a, p.b), seite = (p.m[0] - m0[0]) * (-dy / l) + (p.m[1] - m0[1]) * (dx / l) >= 0 ? 1 : -1;
    return [p.m[0] + (-dy / l) * 30 * seite, p.m[1] + (dx / l) * 30 * seite];
  }
  const wx = wortX(p), w = breite(p.text || " ", M.vorlage.wort);
  return p.align === "rechts" ? [wx - 22, p.y - 8] : [wx + w + 22, p.y - 8];
}

const punkt = (x: number, y: number, seed: string) => dot(x, y, 9.5, AB.DUNKEL, seed + "0") + dot(x, y, 7.5, WHITE, seed + "1");
function griffeHtml(p: Part): string {
  const [kx, ky] = kreuzOrt(p);
  const kreuz = `<g opacity=".78">${dot(kx, ky, 12, AB.DUNKEL, "vg2")}</g>` + AB.ikon("zu", kx, ky, 12, { c: WHITE, w: 1.9 });
  if (p.kind === "kreis") return punkt(p.x + GX * p.r * p.wide, p.y + GY * p.r, "vg") + kreuz;
  if (p.kind === "linie") return punkt(p.a[0], p.a[1], "va") + punkt(p.b[0], p.b[1], "vb") + kreuz;
  return kreuz;
}

function neuesTeil(art: Setzbar, at: number, schon: Part[]): Part {
  const n = schon.filter((p) => p.kind === art).length;
  if (art === "kreis") return { kind: "kreis", at, x: 195 + n * 24, y: 400 + n * 40, r: 64, wide: 1.4 };
  if (art === "linie") return { kind: "linie", at, a: [120 + n * 70, 300], m: [103 + n * 70, 378], b: [112 + n * 70, 450] };
  return { kind: "wort", at, x: R, y: 644 - n * 56, text: "", align: "links" };
}

interface Griff {
  art: "ganz" | "gross" | "anfang" | "ende" | "wisch";
  idx: number;
  x0: number;
  y0: number;
  von: Part | null;
  weit: boolean;
  schonGewaehlt: boolean;
}

// ====================== Das Blatt nach «Fertig» ======================

/** Zwei Wege: ein Beitrag, der bleibt (mit einem Satz), oder eine Story, die 24 Stunden zu sehen ist. */
/** Was beim Zeigen herauskommt: wohin es danach geht, oder ein Satz, warum es nicht ging. */
type Gezeigt = { danach: () => void } | { fehler: string };

/** Das Blatt «Zeigen» ist aus Glas: Das Foto bleibt dahinter gross zu sehen (Befund Runde 7: «sieht aus wie ein Formular,
 *  ich will sehen, wie es aussieht, und das Lied»). Oben die Wahl Einblick oder Spur, dann der Satz, Lied und Strecke als
 *  zwei Kapseln, unten der rote Schritt. Alles in Weiss auf dem Glas. */
const ZEIGEN_OBEN = 448;
/** Wo im Blatt der Knopf «Zeigen» steht. */
const ZEIGEN_Y = 300;
/** Die zwei Kapseln «Lied» und «Strecke». */
const CHIP_Y = 162, CHIP_H = 48, CHIP_B = (BR - 8) / 2;
const SATZ_Y = 96;
const W70 = "rgba(255,255,255,.78)";

function Zeigen({ als, bilder, lied, onLiedWahl, onClose, onZeigen, onVerwerfen, onStrecke }: { als: ZeigeArt; bilder: number; lied: Song | undefined; onLiedWahl: () => void; onClose: () => void; onZeigen: (art: ZeigeArt, satz: string, melde: (stand: string) => void, strecke?: Track) => Promise<Gezeigt>; onVerwerfen: () => void; onStrecke: (t: Track | null, satz: string) => void }) {
  const [art, setArt] = useState<ZeigeArt>(als);
  const [satz, setSatz] = useState("");
  // Eine Strecke aus Strava, Komoot oder der Uhr (GPX). Sie steht am Schluss des Einblicks: nur die Linie, ohne Karte.
  const [strecke, setStreckeWert] = useState<Track | null>(null);
  // Runde 9 (simuliert): «Die Strecke gleich als Berg übers Foto legen wie auf 31, statt nur 11,4 km in einer Kapsel.»
  // Das Bild darüber zeichnet das Höhenprofil, solange ein Einblick mit Strecke entsteht.
  const setStrecke = (t: Track | null) => {
    setStreckeWert(t);
    onStrecke(t, satz);
  };
  // Der Satz gibt dem Berg seine Farbe, wie später am Schluss des Einblicks.
  useEffect(() => onStrecke(art === "beitrag" ? strecke : null, satz), [art, strecke, satz]); // eslint-disable-line react-hooks/exhaustive-deps
  const gpx = useRef<HTMLInputElement>(null);
  const [sicher, setSicher] = useState(false);
  /** Es lädt hoch: null heisst nein, sonst steht hier, was gerade hochgeht. */
  const [laeuft, setLaeuft] = useState<string | null>(null);
  const [fehler, setFehler] = useState("");
  const beitrag = art === "beitrag";
  const gut = (!beitrag || satz.trim().length >= 2) && laeuft === null;
  const mitte = M.B / 2;
  const streckeGewaehlt = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > GPX_MAX_BYTES) return setFehler("Diese Datei ist zu gross für eine Strecke.");
    let text = "";
    try {
      text = await f.text();
    } catch {
      return setFehler("Die Datei liess sich nicht lesen. Versuch es noch einmal.");
    }
    const r = gpxZuStrecke(text, bilder);
    if ("fehler" in r) return setFehler(r.fehler);
    setFehler("");
    setStrecke(r);
  };
  const glasFlaeche = (x: number, y: number, b: number, h: number, an = false) => AB.flaeche(x, y, b, h, an ? WHITE : "rgba(255,255,255,.14)", { r: h / 2, amp: 0, ecke: 0, seed: "gz" + x + y });
  /** Eine Kapsel: Zeichen links, eine Zeile, darunter leise, was sie tut. Rechts bleibt Platz für ein Kreuz. */
  const chip = (x: number, zeichen: string, titel: string, unter: string, kreuz = false) =>
    glasFlaeche(x, CHIP_Y, CHIP_B, CHIP_H) +
    zeichen +
    AB.t(x + 44, CHIP_Y + 21, kuerzen(titel, "text", CHIP_B - 56 - (kreuz ? 22 : 0), true), "text", { stark: true, fill: WHITE }) +
    AB.t(x + 44, CHIP_Y + 38, kuerzen(unter, "klein", CHIP_B - 56 - (kreuz ? 22 : 0)), "klein", { fill: W70 });
  const liedChip = () => chip(R, AB.ikon("note", R + 22, CHIP_Y + CHIP_H / 2, 20, { c: WHITE, w: M.strich.zeichen }), lied ? lied.title : "Lied dazu", lied ? "Ändern" : "Läuft mit");
  const streckeChip = () => {
    const x = R + CHIP_B + 8;
    const linie = AB.spur(x + 12, CHIP_Y + 12, 22, CHIP_H - 24, strecke ? { punkte: strecke.points, amp: 0.2, schritt: 3 } : { amp: 0.2, schritt: 3 });
    return (
      chip(x, AB.zieh(linie.d, { w: 2, c: WHITE, wackel: 0.2 }), strecke ? fmtKm(strecke.km) : "Strecke dazu", strecke ? (strecke.up > 0 ? `${strecke.up} m hinauf` : "Am Schluss") : "GPX aus Strava", !!strecke) +
      (strecke ? AB.ikon("zu", x + CHIP_B - 20, CHIP_Y + CHIP_H / 2, 14, { c: WHITE, w: 2 }) : "")
    );
  };
  const verwerfenWort = sicher ? "Wirklich verwerfen?" : "Verwerfen";
  const knopfB = BR - breite(verwerfenWort, "text", true) - 16;
  const hinweis = fehler || (beitrag ? "Wer einen Einblick zeigt, den findet die Suche." : bilder > 1 ? `Jedes der ${bilder} Bilder wird eine eigene Spur.` : "Ohne Satz: Was du sagen willst, steht im Bild.");
  const html = useSzene(
    () =>
      // Runde 18 (simuliert): «Einblick | Spur ist einfach Beitrag und Story als Schalter». Jetzt bleibt, was man zeigt;
      // wer will, schaltet nur «Nur 24 Stunden» ein. Ein leiser Schalter statt zwei gleich grosser Hälften.
      AB.t(R, 50, "Nur 24 Stunden", "text", { stark: true, fill: WHITE }) +
      AB.t(R, 69, beitrag ? "Aus: Es bleibt auf deinem Profil." : "An: Danach ist es weg.", "klein", { fill: W70 }) +
      AB.flaeche(RE - 52, 38, 52, 32, beitrag ? "rgba(255,255,255,.2)" : "#34C759", { r: 16, amp: 0, ecke: 0, seed: "sch" }) +
      `<circle cx="${beitrag ? RE - 36 : RE - 16}" cy="54" r="13" fill="${WHITE}"/>` +
      (beitrag
        ? // Der Satz steht weiss und gross auf dem Glas, wie später auf dem Bild. Ist er voll, steht es da.
          AB.strecke(R, SATZ_Y + 44, RE, SATZ_Y + 44, { w: 1.2, c: "rgba(255,255,255,.34)", wackel: 0 }) +
          AB.t(RE, SATZ_Y + 26, satz.length >= CAPTION_MAX ? "Voll" : satz.length >= CAPTION_MAX - 10 ? `Noch ${CAPTION_MAX - satz.length}` : "", "klein", { stark: true, anchor: "end", fill: W70 }) +
          liedChip() +
          streckeChip()
        : AB.t(R, SATZ_Y + 18, "24 Stunden zu sehen.", "titel", { fill: WHITE }) +
          AB.t(R, SATZ_Y + 42, "Oben auf «Start», im Kreis mit deinem Bild.", "klein", { fill: W70 }) +
          liedChip()) +
      // Eine Zeile über dem Knopf: der Hinweis, oder warum es eben nicht ging. Der Entwurf bleibt dann, wie er ist.
      umbruch(hinweis, "klein", BR, !!fehler)
        .slice(0, 2)
        .map((z, i) => AB.t(R, 236 + i * 18, z, "klein", fehler ? { stark: true, fill: WHITE } : { fill: W70 }))
        .join("") +
      (laeuft !== null
        ? glasFlaeche(R, ZEIGEN_Y - 26, BR, 52) + AB.t(R + 22, ZEIGEN_Y + 6, kuerzen(laeuft ? `Lädt hoch … ${laeuft}` : "Lädt hoch …", "titel", BR - 44, true), "titel", { fill: WHITE })
        : (gut
            ? AB.flaeche(R, ZEIGEN_Y - 26, knopfB, 52, "#E8452B", { r: 26, amp: 0, ecke: 0 }) + AB.t(R + 22, ZEIGEN_Y + 6, fehler ? "Noch einmal" : "Zeigen", "titel", { fill: WHITE }) + AB.ikon("weiter", R + knopfB - 24, ZEIGEN_Y, 16, { c: WHITE, w: 2.4 })
            : glasFlaeche(R, ZEIGEN_Y - 26, knopfB, 52) + AB.t(R + 22, ZEIGEN_Y + 6, "Zuerst ein Satz", "titel", { fill: W70 })) +
          AB.t(RE, ZEIGEN_Y + 5, verwerfenWort, "text", { stark: true, anchor: "end", fill: WHITE })),
    [satz.length, gut, sicher, beitrag, bilder, mitte, laeuft, fehler, strecke, lied, hinweis, knopfB, verwerfenWort],
  );
  return (
    <Blatt top={ZEIGEN_OBEN} onClose={onClose} label="Zeigen" mitTastatur grund={0.08} fest={laeuft !== null} glas>
      {(zu) => {
        const los = async () => {
          if (!gut) return;
          setFehler("");
          setLaeuft("");
          const r = await onZeigen(art, satz, setLaeuft, beitrag && strecke ? strecke : undefined);
          setLaeuft(null);
          if ("fehler" in r) return setFehler(r.fehler);
          zu(r.danach);
        };
        const frei = laeuft === null;
        return (
          <>
            <Szene html={html} h={392} />
            <input ref={gpx} className="datei" type="file" onChange={(e) => void streckeGewaehlt(e)} tabIndex={-1} aria-hidden="true" />
            <p className="vorlesen" role="status">{laeuft !== null ? `Lädt hoch. ${laeuft}` : fehler}</p>
            {frei && <Tipp x={R} y={26} w={BR} h={56} label="Nur 24 Stunden zeigen, als Spur" an={!beitrag} onTap={() => setArt(beitrag ? "story" : "beitrag")} />}
            {beitrag && frei && <Feld x={R} y={SATZ_Y} w={BR - 52} h={40} wert={satz} onWert={(v) => setSatz(clampCaption(v))} label={`Ein Satz zum Einblick, höchstens ${CAPTION_MAX} Zeichen${satz.length >= CAPTION_MAX ? ". Der Satz ist voll." : ""}`} leer="Ein Satz dazu …" art="feld--titel feld--glas" max={CAPTION_MAX} onFertig={() => void los()} />}
            {beitrag && !frei && <Szene html={AB.t(R, SATZ_Y + 26, kuerzen(satz, "titel", BR - 52), "titel", { fill: WHITE })} h={392} />}
            {frei && <Tipp x={R} y={CHIP_Y - 4} w={CHIP_B} h={CHIP_H + 8} label={lied ? `Lied: ${lied.title}. Ändern` : "Lied dazu wählen"} onTap={onLiedWahl} />}
            {beitrag && frei && (
              <Tipp
                x={R + CHIP_B + 8}
                y={CHIP_Y - 4}
                w={strecke ? CHIP_B - 40 : CHIP_B}
                h={CHIP_H + 8}
                label={strecke ? `Strecke: ${fmtKm(strecke.km)}, ${strecke.up} Meter hinauf. Andere GPX-Datei wählen` : "Strecke dazu: eine GPX-Datei wählen, etwa aus Strava (Aktivität, GPX exportieren)"}
                onTap={() => gpx.current?.click()}
              />
            )}
            {beitrag && frei && strecke && <Tipp x={RE - 44} y={CHIP_Y - 4} w={48} h={CHIP_H + 8} label="Strecke wieder weg" onTap={() => setStrecke(null)} />}
            {frei && <Tipp x={R} y={ZEIGEN_Y - 28} w={knopfB} label={fehler ? "Noch einmal zeigen" : "Zeigen"} onTap={() => void los()} />}
            {frei && <Tipp x={R + knopfB + 8} y={ZEIGEN_Y - 28} w={BR - knopfB} label={sicher ? "Wirklich verwerfen: Bilder und Vorlagen gehen verloren" : "Verwerfen"} onTap={() => (sicher ? zu(onVerwerfen) : setSicher(true))} />}
          </>
        );
      }}
    </Blatt>
  );
}

// ====================== Das Blatt «Lied» ======================

const TON_MB = 10;
const FY = 72, FH = 44, LY = FY + FH + 34, LZ = 52;
/** So viele Treffer stehen auf einmal da */
const PRO_SEITE = 7;

type Reihe = { key: string; titel: string; rechts: string; an: boolean; label?: string };

/** Ein Lied wählen: eines der sechs, die zur App gehören, freie Musik aus der Suche, ein Link zu Spotify oder SoundCloud,
 * eine eigene Tondatei, oder keines. Ein Tipp wählt und spielt es an (ein Link spielt nicht). */
function Lieder({ lied, onLied, onClose }: { lied: Song | undefined; onLied: (s: Song | undefined) => void; onClose: () => void }) {
  const app = useApp();
  const datei = useRef<HTMLInputElement>(null);
  const [hinweis, setHinweis] = useState("");
  const [frage, setFrage] = useState("");
  const [funde, setFunde] = useState<Fund[]>([]);
  const [mehr, setMehr] = useState(false);
  const [ab, setAb] = useState(0);
  const [stand, setStand] = useState<"" | "sucht" | "leer" | "fehler">("");
  const [verlinkt, setVerlinkt] = useState<Song | null>(null);
  const seite = useRef(1);
  // Schliesst das Blatt, ist Ruhe.
  useEffect(() => () => probe(null), []);

  // Suchen, sobald man kurz nicht tippt. Ein Link zu Spotify oder SoundCloud wird erkannt, nicht gesucht.
  useEffect(() => {
    const q = frage.trim();
    setAb(0);
    seite.current = 1;
    if (!q) {
      setFunde([]);
      setStand("");
      setVerlinkt(null);
      return;
    }
    let weg = false;
    const t = setTimeout(async () => {
      if (liedLink(q)) {
        setFunde([]);
        setStand("sucht");
        const s = await liedVonLink(q);
        if (weg) return;
        setVerlinkt(s);
        setStand("");
        return;
      }
      setVerlinkt(null);
      setStand("sucht");
      try {
        const r = await sucheMusik(q, 1);
        if (weg) return;
        setFunde(r.funde);
        setMehr(r.mehr);
        setStand(r.funde.length ? "" : "leer");
      } catch {
        if (!weg) setStand("fehler");
      }
    }, 400);
    return () => {
      weg = true;
      clearTimeout(t);
    };
  }, [frage]);

  const eigen = lied && lied.blob ? lied : lied?.path ? lied : undefined;
  const sucht = !!frage.trim();
  const gezeigt = funde.slice(ab, ab + PRO_SEITE);
  const weiter = ab + PRO_SEITE < funde.length || mehr;
  const reihen: Reihe[] = useMemo(() => {
    if (verlinkt?.dienst) {
      return [{ key: "link", titel: kuerzen(verlinkt.title, "titel", 200), rechts: `Link zu ${DIENST_NAME[verlinkt.dienst]}`, an: lied?.link === verlinkt.link, label: `${verlinkt.title}, als Link zu ${DIENST_NAME[verlinkt.dienst]} wählen` }];
    }
    if (sucht) {
      const r: Reihe[] = gezeigt.map((f, i) => ({
        key: `f${i}`,
        titel: kuerzen(f.song.title, "titel", 190),
        rechts: kuerzen(`${f.song.von} · ${f.sek ? fmtClock(f.sek) : ""}`, "klein", 120),
        an: lied?.url === f.song.url,
        label: `${f.song.title} von ${f.song.von}, ${lizenzName(f.song.lizenz)}. Wählen und anhören`,
      }));
      if (weiter && gezeigt.length) r.push({ key: "weiter", titel: "Weitere Lieder", rechts: "", an: false });
      return r;
    }
    const r: Reihe[] = [{ key: "ohne", titel: "Ohne Lied", rechts: "Ein Video behält seinen Ton.", an: !lied }];
    // Was aus der Suche oder als Link gewählt ist, bleibt sichtbar.
    if (lied && (lied.url || lied.link)) r.push({ key: "gewaehlt", titel: kuerzen(lied.title, "titel", 190), rechts: lied.link && lied.dienst ? DIENST_NAME[lied.dienst] : kuerzen(lied.von ?? "", "klein", 110), an: true });
    r.push(...LIEDER.map((l) => ({ key: l.id, titel: l.title, rechts: `${l.art} · ${fmtClock(l.sek)}`, an: lied?.id === l.id })));
    r.push({ key: "eigen", titel: eigen ? kuerzen(eigen.title, "titel", 190) : "Eigene Tondatei", rechts: eigen ? "von deinem Gerät" : "wählen", an: !!eigen, label: eigen ? undefined : "Eigene Tondatei vom Gerät wählen" });
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lied, eigen, sucht, verlinkt, funde, ab, mehr]);

  const unten =
    hinweis ||
    (verlinkt
      ? "Spotify und SoundCloud erlauben keine Lieder unter Bildern. Man sieht den Namen und hört es dort."
      : stand === "sucht"
        ? "Sucht …"
        : stand === "leer"
          ? "Nichts gefunden. Versuch ein anderes Wort, zum Beispiel Gitarre oder ruhig."
          : stand === "fehler"
            ? "Die Suche geht gerade nicht. Prüf das Netz und versuch es gleich nochmal."
            : sucht
              ? "Freie Musik (Creative Commons). Wer sie gemacht hat und die Lizenz stehen beim Lied."
              : "Such freie Musik oder füg einen Link ein.");
  const html = useSzene(
    () =>
      AB.t(R, 54, "Lied", "rubrik", { fill: INK3 }) +
      AB.t(RE, 56, "Fertig", "text", { stark: true, anchor: "end" }) +
      AB.flaeche(R, FY, BR, FH, AB.SOFT, { r: FH / 2, amp: 0.5 }) +
      AB.ikon("lupe", R + 24, FY + FH / 2, 18, { c: INK2 }) +
      reihen
        .map((r, i) => {
          const y = LY + i * LZ;
          const mark = r.key === "weiter" ? AB.ikon("weiter", R + 10, y, 11, { c: INK, w: 1.8 }) : r.an ? dot(R + 10, y, 9, INK, "lw" + i) + AB.ikon("haken", R + 10, y, 11, { c: GRUND, w: 2 }) : AB.ring(R + 10, y, 9, { seed: "lw" + i });
          return mark + AB.t(R + 34, y + 5, r.titel, "titel", r.key === "weiter" ? { stark: true } : {}) + AB.t(RE, y + 5, r.rechts, "klein", { fill: INK3, anchor: "end" }) + (i < reihen.length - 1 ? AB.haar(R + 34, y + LZ / 2, RE) : "");
        })
        .join("") +
      (!hinweis && stand === "sucht"
        ? wartetSatz(R, LY + reihen.length * LZ + 4, "Sucht …", "klein")
        : umbruch(unten, "klein", BR, !!hinweis)
            .slice(0, 3)
            .map((z, i) => AB.t(R, LY + reihen.length * LZ + 4 + i * 18, z, "klein", hinweis ? { stark: true } : { fill: INK3 }))
            .join("")),
    [reihen, unten, hinweis, stand],
  );
  const waehle = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!isAudio(f)) return setHinweis("Diese Datei ist kein Ton.");
    if (f.size > TON_MB * 1024 * 1024) return setHinweis(`Diese Tondatei ist zu gross. Bis ${TON_MB} MB geht es.`);
    const blob = await storeBlob(app, f);
    rememberBlob(blob, f);
    const s: Song = { blob, title: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, SONG_TITLE_MAX) || "Eigener Ton" };
    setHinweis("");
    onLied(s);
    probe(tonOf(s));
  };
  const naechste = async () => {
    const neuAb = ab + PRO_SEITE;
    if (neuAb < funde.length) return setAb(neuAb);
    if (!mehr) return;
    setStand("sucht");
    try {
      seite.current += 1;
      const r = await sucheMusik(frage.trim(), seite.current);
      setFunde((alt) => [...alt, ...r.funde]);
      setMehr(r.mehr);
      setAb(neuAb);
      setStand("");
    } catch {
      setStand("fehler");
    }
  };
  const tipp = (key: string) => {
    setHinweis("");
    if (key === "ohne") {
      onLied(undefined);
      return probe(null);
    }
    if (key === "weiter") return void naechste();
    if (key === "gewaehlt") return probe(tonOf(lied) || null);
    if (key === "link") {
      if (!verlinkt) return;
      onLied(verlinkt);
      return probe(null);
    }
    if (key.startsWith("f")) {
      const f = gezeigt[Number(key.slice(1))];
      if (!f) return;
      onLied(f.song);
      return probe(tonOf(f.song));
    }
    if (key === "eigen") {
      // Schon gewählt: noch einmal anspielen. Sonst vom Gerät holen.
      if (eigen) return probe(tonOf(eigen));
      return datei.current?.click();
    }
    const l = LIEDER.find((x) => x.id === key);
    if (!l) return;
    const s: Song = { id: l.id, title: l.title };
    onLied(s);
    probe(tonOf(s));
  };
  const eigenI = reihen.findIndex((r) => r.key === "eigen");
  return (
    <Blatt top={190} onClose={onClose} label="Lied wählen" grund={0.45} mitTastatur>
      {(zu) => (
        <>
          <Szene html={html} h={640} />
          <Feld x={R + 46} y={FY} w={BR - 62} h={FH} wert={frage} onWert={setFrage} label="Lied suchen oder Link von Spotify oder SoundCloud einfügen" leer="Suchen oder Link einfügen" max={300} onFertig={() => (document.activeElement as HTMLElement | null)?.blur()} />
          <input ref={datei} className="datei" type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg" onChange={(e) => void waehle(e)} tabIndex={-1} aria-hidden="true" />
          <Tipp x={RE - 76} y={56 - 30} w={84} label="Fertig" onTap={() => zu()} />
          {reihen.map((r, i) => (
            <Tipp key={`${r.key}${ab}`} x={R - 8} y={LY + i * LZ - LZ / 2} w={BR + 16} h={LZ} label={r.label ?? `${r.titel}. ${r.rechts}`} an={r.an} onTap={() => tipp(r.key)} />
          ))}
          {eigen && eigenI >= 0 && <Tipp x={RE - 120} y={LY + eigenI * LZ - LZ / 2} w={128} h={LZ} label="Andere Tondatei wählen" onTap={() => datei.current?.click()} />}
        </>
      )}
    </Blatt>
  );
}

// ====================== Der Bildschirm ======================

export function Schnitt() {
  const app = useApp();
  const nav = useNav();
  const { H, dy, kante } = useBuehne();
  const ruhig = useRuhig();
  const mass = useBildMass();
  const slides = useMemo(() => nav.entwurf ?? [], [nav.entwurf]);
  const [bild, setBild] = useState(0);
  const [alle, setAlle] = useState<Part[][]>(() => slides.map(() => []));
  const [wahl, setWahl] = useState<number | null>(null);
  const [schreibt, setSchreibt] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [spielt, setSpielt] = useState(false);
  const [zeit, setZeit] = useState(0);
  const [laenge, setLaenge] = useState(0);
  const [neu, setNeu] = useState<{ idx: number; teil: number } | null>(null);
  const [blatt, setBlatt] = useState(false);
  const [profil, setProfil] = useState<Track | null>(null);
  const [profilSatz, setProfilSatz] = useState("");
  // Das Höhenprofil steht als voller Berg über dem Foto, gleich über dem Glas, in der Farbe, die es später am Schluss
  // des Einblicks hat. Runde 17 (simuliert): «Der Berg soll hier so stark sein wie auf 31, nicht nur eine Linie.»
  const profilSvg = useMemo(() => {
    const t = profil?.hoehen;
    if (!t || t.length < 2) return "";
    const boden = blattOben(ZEIGEN_OBEN, dy, kante) + 4, PH = 132;
    const P = t.map((h, i): [number, number] => [(i / (t.length - 1)) * M.B, boden - 12 - h * PH]);
    const d = glatt(P);
    const oben = P.reduce((a, b) => (b[1] < a[1] ? b : a));
    return (
      // Runde 23 (simuliert): «der braune Berg deckt das halbe Foto zu», «flach orange wie ein Strava-Export». Jetzt derselbe
      // Verlauf wie bei den Treffen-Bergen, und das Foto scheint durch.
      `<g class="profil-steigt">` +
      bergVerlauf({ group: "", title: profilSatz, short: "" }, "profil-v", 0, oben[1], M.B, boden + 40) +
      `<path d="${d}L${M.B} ${boden + 40}L0 ${boden + 40}Z" fill="url(#profil-v)" fill-opacity="0.72"/>` +
      AB.zieh(d, { w: M.strich.linie, c: WHITE, wackel: 0.2 }) +
      dot(oben[0], oben[1], 7, WHITE, "pgw") + dot(oben[0], oben[1], 5, RED, "pg") +
      "</g>"
    );
  }, [profil, profilSatz, dy, kante]);
  /** Der Stift zeichnet, oder die Farbstimmungen stehen zur Wahl. Sonst wird gesetzt und versetzt. */
  const [werk, setWerk] = useState<"stift" | "filter" | null>(null);
  const [stiftFarbe, setStiftFarbe] = useState(0);
  const [strich, setStrich] = useState<[number, number][] | null>(null);
  /** Farbstimmung je Bild; leer heisst: wie es ist */
  const [stimmung, setStimmung] = useState<string[]>(() => slides.map(() => ""));
  const [lied, setLied] = useState<Song | undefined>(undefined);
  const [liedBlatt, setLiedBlatt] = useState(false);
  const wegSicher = useRef(0);
  /** Bilder, denen die Stimmung schon eingerechnet ist: Ein zweiter Versuch rechnet nicht noch einmal. */
  const gefaerbt = useRef(new Map<string, Media>());
  const zeichnet = useRef<[number, number][] | null>(null);
  /** Wie viele Stories aus diesem Entwurf schon gezeigt sind */
  const gezeigt = useRef(0);
  const raum = useRef<HTMLDivElement>(null);
  const leiste = useRef<HTMLDivElement>(null);
  const griff = useRef<Griff | null>(null);
  const zug = useRef<"zeit" | "beginn" | null>(null);

  const slide = slides[bild];
  const parts = alle[bild] ?? LEER;
  const gewaehlt = wahl !== null ? parts[wahl] : undefined;
  const istVideo = slide?.kind === "video";
  const Y = M.hauptOhneY + dy, ZY = 720 + dy;
  const voll = !canAddPart(parts);
  const striche = parts.filter((p) => p.kind === "strich").length;
  const look = stimmung[bild] ?? "";
  // Das Lied läuft mit, wenn das Video läuft. Sein eigener Ton schweigt dann.
  useLied(tonOf(lied), spielt && !blatt && !liedBlatt);

  const setze = (idx: number, p: Part) => setAlle((a) => a.map((ps, i) => (i === bild ? ps.map((q, j) => (j === idx ? p : q)) : ps)));
  const entferne = (idx: number) => {
    setAlle((a) => a.map((ps, i) => (i === bild ? ps.filter((_, j) => j !== idx) : ps)));
    setWahl(null);
    setSchreibt(false);
    setNeu(null);
  };
  const zuBild = (i: number) => {
    const next = grenze(i, 0, slides.length - 1);
    if (next === bild) return;
    setBild(next);
    setWahl(null);
    setSchreibt(false);
    setNeu(null);
    setStrich(null);
    zeichnet.current = null;
    setSpielt(false);
    setZeit(0);
    setLaenge(0);
  };

  // ---------- Video: Stelle und Länge ----------
  useEffect(() => {
    if (!video) return;
    const stelle = () => setZeit(video.currentTime);
    const lang = () => setLaenge(Number.isFinite(video.duration) ? video.duration : 0);
    lang();
    video.addEventListener("timeupdate", stelle);
    video.addEventListener("seeked", stelle);
    video.addEventListener("loadedmetadata", lang);
    video.addEventListener("durationchange", lang);
    return () => {
      video.removeEventListener("timeupdate", stelle);
      video.removeEventListener("seeked", stelle);
      video.removeEventListener("loadedmetadata", lang);
      video.removeEventListener("durationchange", lang);
    };
  }, [video]);
  const dauer = laenge || slide?.duration || 0;
  const zuStelle = (sek: number) => {
    if (!video || !dauer) return;
    const s = grenze(sek, 0, Math.max(0, dauer - 0.05));
    video.currentTime = s;
    setZeit(s);
  };

  // ---------- Ein neues Teil zieht sich einmal ----------
  useEffect(() => {
    if (!neu || neu.teil >= 1) return;
    const p = parts[neu.idx];
    const lang = (p?.kind === "wort" ? M.bewegung.zeichen : M.bewegung.blatt) * 1000;
    const von = performance.now() - neu.teil * lang;
    let raf = requestAnimationFrame(function schritt() {
      const teil = Math.min(1, (performance.now() - von) / lang);
      setNeu((n) => (n ? { ...n, teil } : n));
      if (teil < 1) raf = requestAnimationFrame(schritt);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [neu?.idx, neu === null]);

  const nimm = (art: Setzbar) => {
    setWerk(null);
    if (voll) {
      const da = parts.findIndex((p) => p.kind === art);
      if (da >= 0) setWahl(da);
      return;
    }
    setSpielt(false);
    const p = neuesTeil(art, istVideo ? rund(video?.currentTime ?? 0) : 0, parts);
    setAlle((a) => a.map((ps, i) => (i === bild ? [...ps, p] : ps)));
    setWahl(parts.length);
    setSchreibt(art === "wort");
    setNeu(art === "wort" || ruhig ? null : { idx: parts.length, teil: 0 });
  };

  // ---------- Zeiger auf dem Bild: Orte im Mass des Bezugstelefons ----------
  const ort = (e: RPointerEvent): [number, number] => {
    const r = raum.current?.getBoundingClientRect();
    return r && r.width ? [((e.clientX - r.left) / r.width) * M.B, ((e.clientY - r.top) / r.height) * M.H] : [0, 0];
  };
  const ab = (art: Griff["art"], idx: number) => (e: RPointerEvent<HTMLElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = ort(e);
    griff.current = { art, idx, x0: x, y0: y, von: parts[idx] ?? null, weit: false, schonGewaehlt: wahl === idx };
  };
  const aufBild = (e: RPointerEvent<HTMLElement>) => {
    const [x, y] = ort(e);
    if (werk === "stift") {
      if (!canDraw(parts)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setSpielt(false);
      zeichnet.current = [imBild(x, y)];
      setStrich(zeichnet.current);
      return;
    }
    const reihe = parts.map((_, j) => j).sort((a, b) => (a === wahl ? -1 : b === wahl ? 1 : b - a));
    const idx = reihe.find((j) => trifft(parts[j], x, y));
    e.currentTarget.setPointerCapture(e.pointerId);
    if (idx === undefined) {
      griff.current = { art: "wisch", idx: -1, x0: x, y0: y, von: null, weit: false, schonGewaehlt: false };
      return;
    }
    griff.current = { art: "ganz", idx, x0: x, y0: y, von: parts[idx], weit: false, schonGewaehlt: wahl === idx };
    setWahl(idx);
    setWerk(null);
    setSpielt(false);
  };
  const fahr = (e: RPointerEvent) => {
    const zug2 = zeichnet.current;
    if (zug2) {
      const p = imBild(...ort(e)), l = zug2[zug2.length - 1];
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return;
      zeichnet.current = [...zug2, p];
      return setStrich(zeichnet.current);
    }
    const g = griff.current;
    if (!g) return;
    const [x, y] = ort(e), dx = x - g.x0, dy2 = y - g.y0;
    if (!g.weit && Math.hypot(dx, dy2) < 4) return;
    g.weit = true;
    const p = g.von;
    if (!p || g.art === "wisch") return;
    if (p.kind === "kreis") {
      if (g.art === "gross") {
        const r = grenze(Math.abs(y - p.y) / GY, 28, 150);
        setze(g.idx, { ...p, r: rund(r), wide: rund(grenze(Math.abs(x - p.x) / GX / r, 0.7, 2.4)) });
      } else {
        const [nx, ny] = imBild(p.x + dx, p.y + dy2);
        setze(g.idx, { ...p, x: nx, y: ny });
      }
    } else if (p.kind === "linie") {
      const biegung = [p.m[0] - (p.a[0] + p.b[0]) / 2, p.m[1] - (p.a[1] + p.b[1]) / 2];
      const mit = (a: [number, number], b: [number, number]): Part => ({ ...p, a, b, m: [rund((a[0] + b[0]) / 2 + biegung[0]), rund((a[1] + b[1]) / 2 + biegung[1])] });
      if (g.art === "anfang") setze(g.idx, mit(imBild(x, y), p.b));
      else if (g.art === "ende") setze(g.idx, mit(p.a, imBild(x, y)));
      else {
        // Die ganze Linie wandert, bis ein Ende am Rand ansteht.
        const ex = grenze(dx, 12 - Math.min(p.a[0], p.b[0]), M.B - 12 - Math.max(p.a[0], p.b[0]));
        const ey = grenze(dy2, 96 - Math.min(p.a[1], p.b[1]), 700 - Math.max(p.a[1], p.b[1]));
        setze(g.idx, { ...p, a: [rund(p.a[0] + ex), rund(p.a[1] + ey)], m: [rund(p.m[0] + ex), rund(p.m[1] + ey)], b: [rund(p.b[0] + ex), rund(p.b[1] + ey)] });
      }
    } else if (p.kind === "strich") {
      // Der ganze Strich wandert, bis er am Rand ansteht.
      const xs = p.points.map((q) => q[0]), ys = p.points.map((q) => q[1]);
      const ex = grenze(dx, Math.min(0, 12 - Math.min(...xs)), Math.max(0, M.B - 12 - Math.max(...xs))), ey = grenze(dy2, Math.min(0, 96 - Math.min(...ys)), Math.max(0, 700 - Math.max(...ys)));
      setze(g.idx, { ...p, points: p.points.map((q): [number, number] => [Math.round(q[0] + ex), Math.round(q[1] + ey)]) });
    } else {
      // Ein Wort rastet an einer der drei Linien ein: links, Mitte, rechts.
      setze(g.idx, { ...p, y: rund(grenze(p.y + dy2, 130, 690)), align: x < 130 ? "links" : x > 260 ? "rechts" : "mitte" });
    }
  };
  const los = (e: RPointerEvent) => {
    const zug2 = zeichnet.current;
    if (zug2) {
      zeichnet.current = null;
      setStrich(null);
      const points = thinStroke(zug2);
      // Ein Tupfer ist kein Strich.
      if (points.length < 2 || points.reduce((l, q, i) => (i ? l + Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) : 0), 0) < 10) return;
      const p: Part = { kind: "strich", at: istVideo ? rund(video?.currentTime ?? 0) : 0, points, ...(stiftFarbe ? { c: stiftFarbe } : {}) };
      setAlle((a) => a.map((ps, i) => (i === bild ? [...ps, p] : ps)));
      return;
    }
    const g = griff.current;
    griff.current = null;
    if (!g) return;
    if (g.art === "wisch") {
      const dx = ort(e)[0] - g.x0;
      if (Math.abs(dx) > 60 && slides.length > 1) zuBild(bild + (dx < 0 ? 1 : -1));
      else if (!g.weit) {
        if (wahl !== null) {
          setWahl(null);
          setSchreibt(false);
        } else if (istVideo) setSpielt((s) => !s);
      }
      return;
    }
    if (!g.weit && g.art === "ganz" && g.schonGewaehlt && g.von?.kind === "wort") setSchreibt(true);
  };
  const halter = { onPointerMove: fahr, onPointerUp: los, onPointerCancel: los };

  // ---------- Zeiger auf dem Zeitstrich ----------
  const anteil = (e: RPointerEvent) => {
    const r = leiste.current?.getBoundingClientRect();
    return r && r.width ? grenze((e.clientX - r.left) / r.width, 0, 1) : 0;
  };
  const zeitAb = (e: RPointerEvent<HTMLDivElement>) => {
    if (!dauer) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSpielt(false);
    const q = anteil(e), jetzt = zeit / dauer, beginn = gewaehlt ? gewaehlt.at / dauer : -1;
    // Der kleine Ring des gewählten Teils lässt sich fassen: So bekommt es eine neue Stelle.
    zug.current = gewaehlt && Math.abs(q - beginn) * BR < 16 && Math.abs(q - beginn) < Math.abs(q - jetzt) ? "beginn" : "zeit";
    zeitFahr(e);
  };
  const zeitFahr = (e: RPointerEvent) => {
    if (!zug.current || !dauer) return;
    const sek = anteil(e) * dauer;
    if (zug.current === "beginn" && gewaehlt && wahl !== null) setze(wahl, { ...gewaehlt, at: rund(grenze(sek, 0, Math.max(0, dauer - 0.4))) });
    else zuStelle(sek);
  };

  // ---------- Tasten ----------
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (blatt || liedBlatt) return;
      const tippt = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === "Escape") {
        if (werk) setWerk(null);
        else if (wahl !== null) {
          setWahl(null);
          setSchreibt(false);
        } else setBlatt(true);
      } else if (tippt) return;
      else if (e.key.startsWith("Arrow") && gewaehlt && wahl !== null) {
        // Mit Tasten lässt sich ein gewähltes Teil schieben: ein kleiner Schritt, mit der Umschalttaste ein grosser.
        const schritt = e.shiftKey ? 16 : 4;
        setze(wahl, schiebe(gewaehlt, e.key === "ArrowLeft" ? -schritt : e.key === "ArrowRight" ? schritt : 0, e.key === "ArrowUp" ? -schritt : e.key === "ArrowDown" ? schritt : 0));
      } else if (e.key === "ArrowRight") zuBild(bild + 1);
      else if (e.key === "ArrowLeft") zuBild(bild - 1);
      else if ((e.key === "Backspace" || e.key === "Delete") && wahl !== null) entferne(wahl);
      else if (e.key === " " && istVideo) setSpielt((s) => !s);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  // ---------- Zeichnungen ----------
  const fort = parts.map((_, j) => (schreibt && j === wahl ? 0 : neu && neu.idx === j ? neu.teil : 1));
  const teile = useSzene(() => parts.map((p, j) => teilHtml(p, fort[j])).join(""), [parts, fort.join(",")]);
  const schleier = useSzene(() => AB.dach() + AB.schleier(620 + dy, 696 + dy, M.schleier, 0.82, H), [H, dy]);
  const griffe = useSzene(() => (gewaehlt && !schreibt && !spielt ? griffeHtml(gewaehlt) : ""), [gewaehlt, schreibt, spielt]);

  const palette = werk === "stift" || (!!gewaehlt && werk === null);
  const farbeAn = werk === "stift" ? stiftFarbe : (gewaehlt?.c ?? 0);
  const chrome = useSzene(() => {
    const werkzeug = (i: number, zeichen: ZeichenName, wort: string, an: boolean, blass = false) => {
      const c = blass ? BLASS : WHITE;
      return AB.ikon(zeichen, WX(i), Y, 24, { c, rand: true, w: an ? M.strich.laut : M.strich.zeichen }) + AB.t(WX(i), Y + 29, wort, "klein", { anchor: "middle", fill: c, stark: an });
    };
    // Die Zeile unter der Rubrik: die Farbstimmungen, die Farbreihe für das gewählte Teil oder den Stift, sonst ein Hinweis.
    let oben: string;
    if (werk === "filter") {
      oben = LOOKS.map((l, i) => AB.t(LX(i), OBEN + 4, l.name, "klein", { anchor: "middle", fill: WHITE, stark: l.id === look }) + (l.id === look ? AB.strecke(LX(i) - 15, OBEN + 13, LX(i) + 15, OBEN + 13, { w: 2.2, c: WHITE, wackel: 0.3 }) : "")).join("");
    } else {
      const zurueck = werk === "stift" && striche > 0;
      const rechts =
        werk === "stift"
          ? striche >= STROKES_PER_SLIDE
            ? `${ZAHL[striche] ?? "Genug"}. Zurück`
            : zurueck
              ? "Zurück"
              : "Zeichne ins Bild."
          : gewaehlt
            ? istVideo
              ? `${NAME[gewaehlt.kind]} ab ${fmtClock(gewaehlt.at)}`
              : NAME[gewaehlt.kind]
            : lied
              ? `Lied: ${lied.title}`
              : "";
      const links = voll ? "Drei Teile: Mehr trägt ein Bild nicht." : parts.length > striche ? "Tipp ein Teil an, dann lässt es sich versetzen." : "Tipp unten auf Wort, Linie oder Kreis.";
      const rb = rechts ? Math.min(palette ? RE - FX(FARBEN.length - 1) - 30 : 150, breite(rechts, "klein", zurueck)) : 0;
      oben =
        (palette
          ? FARBEN.map((f, i) => dot(FX(i), OBEN, 10, f.hex, "pf" + i) + AB.ring(FX(i), OBEN, 10, { w: 1.3, c: WHITE, seed: "pr" + i }) + (i === farbeAn ? AB.ring(FX(i), OBEN, 14.5, { w: 2, c: WHITE, seed: "pa" + i }) : "")).join("")
          : AB.t(R, OBEN + 4, kuerzen(links, "klein", BR - (rb ? rb + 16 : 0)), "klein", { fill: WHITE })) + (rechts ? AB.t(RE, OBEN + 4, kuerzen(rechts, "klein", rb + 1, zurueck), "klein", { fill: WHITE, anchor: "end", stark: zurueck }) : "");
    }
    let zeitstrich = "";
    if (istVideo && dauer > 0) {
      const xAt = (sek: number) => R + BR * grenze(sek / dauer, 0, 1), jetzt = xAt(zeit);
      zeitstrich =
        AB.strecke(R, ZY, RE, ZY, { w: 2, c: WHITE, opacity: 0.55, wackel: 0.3, spitz: [false, false] }) +
        (jetzt > R + 3 ? AB.strecke(R, ZY, jetzt, ZY, { w: M.vorlage.strich, c: WHITE, wackel: 0.3, spitz: [false, false] }) : "") +
        parts.map((p, j) => AB.ring(xAt(p.at), ZY, j === wahl ? 5.5 : 4, { w: j === wahl ? 2.2 : 1.6, c: WHITE, fill: AB.DUNKEL, seed: "vz" + j })).join("") +
        dot(jetzt, ZY, 7, WHITE, "vz2") +
        AB.t(R, ZY - 12, fmtClock(zeit), "klein", { fill: WHITE, stark: true }) +
        AB.t(RE, ZY - 12, fmtClock(dauer), "klein", { fill: WHITE, anchor: "end" });
    }
    return (
      AB.t(R + NACH_ZURUECK, M.rubrikY, `Zeigen · ${istVideo ? "Video" : "Foto"}${slides.length > 1 ? ` ${bild + 1} von ${slides.length}` : ""}`, "rubrik", { fill: WHITE }) +
      AB.t(RE, M.rubrikY + 2, "Fertig", "text", { stark: true, anchor: "end", fill: WHITE }) +
      oben +
      zeitstrich +
      WERKZEUG.map((art, i) => werkzeug(i, ZEICHEN[art], NAME[art], gewaehlt?.kind === art, voll && !parts.some((p) => p.kind === art))).join("") +
      werkzeug(3, "stift", "Stift", werk === "stift", striche >= STROKES_PER_SLIDE && werk !== "stift") +
      werkzeug(4, "filter", "Filter", werk === "filter" || !!look) +
      werkzeug(5, "note", "Lied", !!lied)
    );
  }, [parts, gewaehlt, wahl, voll, istVideo, dauer, Math.round(zeit * 10), bild, slides.length, H, dy, werk, striche, look, lied, palette, farbeAn]);

  if (!slide) {
    return (
      <div className="ansicht ansicht--nacht">
        <Szene html={AB.rubrik("Zeigen", { fill: WHITE }) + AB.t(R, 112, "Kein Bild gewählt.", "titel", { fill: WHITE }) + AB.t(RE, M.rubrikY + 2, "Zurück", "text", { stark: true, anchor: "end", fill: WHITE })} h={H} />
        <Tipp x={RE - 76} y={M.rubrikY - 30} w={84} label="Zurück" onTap={() => nav.pop()} />
      </div>
    );
  }

  const kreuz = gewaehlt ? kreuzOrt(gewaehlt) : null;
  /** Das Bild mit seiner Farbstimmung: einem Foto eingerechnet, einem Video mitgegeben. */
  const mitFarbe = async (i: number): Promise<Media> => {
    const st = stimmung[i];
    if (!st) return slides[i];
    const key = `${i}:${st}`, da = gefaerbt.current.get(key);
    if (da) return da;
    const fertig = await faerben(app, slides[i], st);
    gefaerbt.current.set(key, fertig);
    return fertig;
  };
  // Der Pfeil oben links verwirft. Ist schon etwas gesetzt, fragt er einmal nach.
  const verwerfen = () => {
    const etwas = alle.some((ps) => ps.length > 0) || stimmung.some(Boolean) || !!lied;
    if (!etwas || wegSicher.current > Date.now()) return nav.pop();
    wegSicher.current = Date.now() + 6000;
    app.notice.say("Tippe noch einmal: Der Entwurf geht dann verloren.");
  };
  const zeigen = async (art: ZeigeArt, satz: string, melde: (stand: string) => void, strecke?: Track): Promise<Gezeigt> => {
    const fertig: Media[] = [];
    try {
      for (let i = 0; i < slides.length; i++) fertig.push(await mitFarbe(i));
    } catch {
      return { fehler: "Die Farbstimmung liess sich nicht einrechnen. Versuch es noch einmal." };
    }
    if (art === "story") {
      // Jedes Bild wird eine eigene Story, in der gewählten Reihenfolge. Was schon oben ist, geht bei einem zweiten Versuch nicht noch einmal hoch.
      for (let i = gezeigt.current; i < slides.length; i++) {
        melde(slides.length > 1 ? `Spur ${i + 1} von ${slides.length}` : "");
        const r = await postStory(app, { media: fertig[i], parts: alle[i], song: lied });
        if (!r.ok) return { fehler: r.error };
        gezeigt.current = i + 1;
      }
      return {
        danach: () => {
          nav.pop(true);
          nav.go(ORT.start);
        },
      };
    }
    const r = await postReel(app, { slides: fertig, parts: alle, caption: satz, song: lied, track: strecke }, (n, von) => melde(von > 1 ? `Bild ${n} von ${von}` : ""));
    if (!r.ok) return { fehler: r.error };
    return {
      danach: () => {
        nav.pop(true);
        nav.zeigeReel(r.item.id);
      },
    };
  };

  return (
    <div className="ansicht ansicht--nacht">
      {/* Liegt ein Blatt darüber, ruht die Bearbeitung darunter: auch für Tasten und Vorlesen. */}
      <div className="ansicht-innen" inert={blatt || liedBlatt}>
      <h1 className="vorlesen">{`Bearbeiten. ${istVideo ? "Video" : "Foto"} ${bild + 1} von ${slides.length}. ${parts.length - striche} von ${PARTS_PER_SLIDE} Vorlagen auf diesem Bild${striche ? `, dazu ${ZAHL[striche] ?? "Striche"}` : ""}.${lied ? ` Lied: ${lied.title}.` : ""}`}</h1>
      <Bild key={bild} m={slide} spielt={spielt} onVideo={setVideo} ton={!lied} look={look} />
      {/* Die Vorlagen stehen über dem Schleier: so hell wie später im Reel. */}
      <Szene html={schleier} h={H} />
      {spielt && istVideo ? <Vorlagen parts={parts} aktiv video={video} /> : <Szene html={teile} h={M.H} style={mass.stil} />}
      <Szene html={chrome} h={H} />

      <div ref={raum} className="bildraum" style={{ left: mass.stil.left, width: M.B, height: M.H, transform: `scale(${mass.k})` }}>
        <div className="buehne-fang" style={werk === "stift" ? { cursor: "crosshair" } : undefined} onPointerDown={aufBild} {...halter} />
        {strich && strich.length > 1 && (
          <svg className="sz" viewBox={`0 0 ${M.B} ${M.H}`} width={M.B} height={M.H} aria-hidden="true">
            <polyline points={strich.map((q) => q.join(",")).join(" ")} fill="none" stroke={FARBEN[stiftFarbe]?.hex ?? WHITE} strokeWidth={M.vorlage.strich} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        <Szene html={griffe} h={M.H} />
        {gewaehlt && !schreibt && !spielt && wahl !== null && (
          <>
            {gewaehlt.kind === "kreis" && <div className="teil-griff" style={{ left: gewaehlt.x + GX * gewaehlt.r * gewaehlt.wide - 22, top: gewaehlt.y + GY * gewaehlt.r - 22, width: 44, height: 44 }} onPointerDown={ab("gross", wahl)} {...halter} />}
            {gewaehlt.kind === "linie" && (
              <>
                <div className="teil-griff" style={{ left: gewaehlt.a[0] - 22, top: gewaehlt.a[1] - 22, width: 44, height: 44 }} onPointerDown={ab("anfang", wahl)} {...halter} />
                <div className="teil-griff" style={{ left: gewaehlt.b[0] - 22, top: gewaehlt.b[1] - 22, width: 44, height: 44 }} onPointerDown={ab("ende", wahl)} {...halter} />
              </>
            )}
            {kreuz && <Tipp cx={kreuz[0]} cy={kreuz[1]} w={44} h={44} label={`${NAME[gewaehlt.kind]} entfernen`} onTap={() => entferne(wahl)} />}
          </>
        )}
        {schreibt && gewaehlt?.kind === "wort" && wahl !== null && (
          <input
            className="feld feld--weiss feld--wort"
            style={{ left: R, top: gewaehlt.y - 23, width: BR, height: 30, textAlign: gewaehlt.align === "links" ? "left" : gewaehlt.align === "rechts" ? "right" : "center" }}
            value={gewaehlt.text}
            onChange={(e) => setze(wahl, { ...gewaehlt, text: clampWord(e.target.value) })}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            onBlur={() => {
              setSchreibt(false);
              if (!gewaehlt.text.trim()) entferne(wahl);
              else setze(wahl, { ...gewaehlt, text: gewaehlt.text.trim() });
            }}
            placeholder="Ein Wort"
            aria-label={`Wort, höchstens ${WORD_MAX} Zeichen`}
            maxLength={WORD_MAX}
            autoFocus
            enterKeyHint="done"
            autoComplete="off"
            spellCheck={false}
          />
        )}
      </div>

      {istVideo && dauer > 0 && (
        <div
          ref={leiste}
          className="teil-griff zeit-griff"
          style={{ left: R, top: ZY - 22, width: BR, height: 44 }}
          role="slider"
          tabIndex={0}
          aria-label="Stelle im Video"
          aria-valuemin={0}
          aria-valuemax={Math.round(dauer)}
          aria-valuenow={Math.round(zeit)}
          aria-valuetext={`${fmtClock(zeit)} von ${fmtClock(dauer)}`}
          onPointerDown={zeitAb}
          onPointerMove={zeitFahr}
          onPointerUp={() => (zug.current = null)}
          onPointerCancel={() => (zug.current = null)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            e.stopPropagation();
            zuStelle(zeit + (e.key === "ArrowRight" ? 0.5 : -0.5));
          }}
        />
      )}
      <Zurueck hell label="Verwerfen: zurück, ohne zu zeigen" onTap={verwerfen} />
      <Tipp x={RE - 76} y={M.rubrikY - 30} w={84} label="Fertig: als Einblick oder Spur zeigen" onTap={() => setBlatt(true)} />
      {werk === "filter" &&
        LOOKS.map((l, i) => (
          <Tipp key={l.id} cx={LX(i)} y={OBEN - 22} w={BR / LOOKS.length} h={56} label={`Farbstimmung ${l.name}`} an={l.id === look} onTap={() => setStimmung((a) => slides.map((_, j) => (j === bild ? l.id : (a[j] ?? ""))))} />
        ))}
      {werk !== "filter" &&
        palette &&
        FARBEN.map((f, i) => (
          <Tipp
            key={f.name}
            cx={FX(i)}
            cy={OBEN}
            w={32}
            h={44}
            label={`Farbe ${f.name}`}
            an={i === farbeAn}
            onTap={() => {
              if (werk === "stift") return setStiftFarbe(i);
              if (gewaehlt && wahl !== null) setze(wahl, { ...gewaehlt, c: i || undefined });
            }}
          />
        ))}
      {werk === "stift" && striche > 0 && (
        <Tipp
          x={RE - 150}
          y={OBEN - 22}
          w={158}
          h={44}
          label="Letzten Strich entfernen"
          onTap={() =>
            setAlle((a) =>
              a.map((ps, i) => {
                const letzter = ps.map((q) => q.kind).lastIndexOf("strich");
                return i === bild && letzter >= 0 ? ps.filter((_, j) => j !== letzter) : ps;
              }),
            )
          }
        />
      )}
      {WERKZEUG.map((art, i) => (
        <Tipp key={art} cx={WX(i)} cy={Y + 8} h={64} label={voll ? `${NAME[art]}: Drei Teile sind das Mass für ein Bild` : `${NAME[art]} auf das Bild setzen`} an={gewaehlt?.kind === art} onTap={() => nimm(art)} />
      ))}
      <Tipp
        cx={WX(3)}
        cy={Y + 8}
        h={64}
        label={striche >= STROKES_PER_SLIDE ? "Stift: Sechs Striche sind das Mass für ein Bild" : "Stift: frei ins Bild zeichnen"}
        an={werk === "stift"}
        onTap={() => {
          setWerk((x) => (x === "stift" ? null : "stift"));
          setWahl(null);
          setSchreibt(false);
          setSpielt(false);
        }}
      />
      <Tipp
        cx={WX(4)}
        cy={Y + 8}
        h={64}
        label="Filter: Farbstimmung für dieses Bild"
        an={werk === "filter"}
        onTap={() => {
          setWerk((x) => (x === "filter" ? null : "filter"));
          setWahl(null);
          setSchreibt(false);
        }}
      />
      <Tipp
        cx={WX(5)}
        cy={Y + 8}
        h={64}
        label={lied ? `Lied: ${lied.title}. Ändern` : "Lied dazu wählen"}
        onTap={() => {
          setSpielt(false);
          setLiedBlatt(true);
        }}
      />
      <Heim hell />
      </div>
      {blatt && profilSvg && (
        <div className="profil-ueber" aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: M.B, height: H, pointerEvents: "none" }}>
          <Szene html={profilSvg} h={H} />
        </div>
      )}
      {/* Liegt das Blatt «Lied» darüber, ruht das Blatt «Zeigen» darunter: Es behält seinen Satz, aber man tippt nicht hindurch. */}
      {blatt && (
        <div style={{ display: "contents" }} inert={liedBlatt}>
          <Zeigen
            als={nav.entwurfAls}
            bilder={slides.length}
            lied={lied}
            onLiedWahl={() => {
              setSpielt(false);
              setLiedBlatt(true);
            }}
            onClose={() => {
              setProfil(null);
              setBlatt(false);
            }}
            onZeigen={zeigen}
            onVerwerfen={() => nav.pop()}
            onStrecke={(t, s) => { setProfil(t); setProfilSatz(s); }}
          />
        </div>
      )}
      {liedBlatt && <Lieder lied={lied} onLied={setLied} onClose={() => setLiedBlatt(false)} />}
    </div>
  );
}

/** Ein Teil um ein Stück verschieben, in Punkt der Bühne. Es bleibt im Bild. */
function schiebe(p: Part, dx: number, dy: number): Part {
  const x = (v: number) => Math.min(M.B, Math.max(0, v + dx)), y = (v: number) => Math.min(M.H, Math.max(0, v + dy));
  const punkt = (q: [number, number]): [number, number] => [x(q[0]), y(q[1])];
  if (p.kind === "linie") return { ...p, a: punkt(p.a), m: punkt(p.m), b: punkt(p.b) };
  if (p.kind === "strich") return { ...p, points: p.points.map(punkt) };
  return { ...p, x: x(p.x), y: y(p.y) };
}

const LEER: Part[] = [];
