// Ein Reel bearbeiten (AB_schnitt): drei Vorlagen, mehr nicht. Wort, Linie, Kreis.
// Gezogenes zieht sich in 0,3 Sekunden, Gesetztes steht in 0,1 da (Entscheidungen 16 bis 18).
// Was nach «Fertig» kommt, ist im Heft nicht gezeichnet: ein Blatt mit zwei Wegen, Beitrag (mit dem einen Satz) oder Story.

import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { Part } from "../../domain/types";
import { CAPTION_MAX, PARTS_PER_SLIDE, WORD_MAX, canAddPart, clampCaption, clampWord } from "../../domain/rules";
import { fmtClock } from "../../domain/time";
import { postReel, postStory } from "../../app/actions";
import { Blatt, Feld, Heim, ORT, Szene, Tipp, useApp, useBuehne, useNav, useRuhig, useSzene, type ZeigeArt } from "../basis";
import { Bild } from "../bild";
import { Vorlagen, teilHtml, useBildMass, wortX } from "../teile";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, breite, dot, grenze } from "../z";

type Art = Part["kind"];
const NAME: Record<Art, string> = { wort: "Wort", linie: "Linie", kreis: "Kreis" };
const ZEICHEN = { wort: "wort", linie: "linie", kreis: "ring" } as const;
const WERKZEUG: Art[] = ["wort", "linie", "kreis"];
const BLASS = "#B4BEC7";
/** Der Griff am Kreis sitzt unten rechts auf dem Strich, das Kreuz gegenüber. */
const GW = 0.72, GX = Math.cos(GW) * 1.03, GY = Math.sin(GW) * 1.03;

const mitte = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const rund = (v: number) => Math.round(v * 10) / 10;
const imBild = (x: number, y: number): [number, number] => [rund(grenze(x, 12, M.B - 12)), rund(grenze(y, 96, 700))];

/** Trifft ein Tipp dieses Teil? */
function trifft(p: Part, x: number, y: number): boolean {
  if (p.kind === "kreis") return ((x - p.x) / (p.r * p.wide + 14)) ** 2 + ((y - p.y) / (p.r + 14)) ** 2 <= 1;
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

function neuesTeil(art: Art, at: number, schon: Part[]): Part {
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
function Zeigen({ als, bilder, onClose, onZeigen, onVerwerfen }: { als: ZeigeArt; bilder: number; onClose: () => void; onZeigen: (art: ZeigeArt, satz: string) => void; onVerwerfen: () => void }) {
  const [art, setArt] = useState<ZeigeArt>(als);
  const [satz, setSatz] = useState("");
  const [sicher, setSicher] = useState(false);
  const beitrag = art === "beitrag";
  const gut = !beitrag || satz.trim().length >= 2;
  const mitte = M.B / 2;
  const html = useSzene(
    () =>
      AB.t(R, 54, "ZEIGEN", "rubrik", { fill: INK3 }) +
      AB.t((R + mitte) / 2, 96, "Beitrag", "text", beitrag ? { stark: true, anchor: "middle" } : { fill: INK3, anchor: "middle" }) +
      AB.t((mitte + RE) / 2, 96, "Story", "text", beitrag ? { fill: INK3, anchor: "middle" } : { stark: true, anchor: "middle" }) +
      AB.haar(R, 110, RE) +
      (beitrag ? AB.strecke(R, 110, mitte, 110, { w: 2.4, wackel: 0.4 }) : AB.strecke(mitte, 110, RE, 110, { w: 2.4, wackel: 0.4 })) +
      (beitrag
        ? AB.t(R, 150, "Ein Satz dazu.", "titel") +
          AB.t(RE, 150, `${satz.length} von ${CAPTION_MAX}`, "klein", { fill: INK3, anchor: "end" }) +
          AB.flaeche(R, 166, BR, 56, AB.SOFT, { r: 28, amp: 0.5, seed: "g4" }) +
          AB.t(R, 250, "Wer einen Beitrag zeigt, den findet die Suche.", "klein", { stark: true }) +
          AB.t(R, 268, "Bis dahin findet dich dort niemand.", "klein", { fill: INK3 })
        : AB.t(R, 150, "24 Stunden zu sehen.", "titel") +
          AB.t(R, 176, "Deine Story steht oben auf «Start», im Kreis", "text", { fill: INK2 }) +
          AB.t(R, 196, "mit deinem Bild. Danach ist sie weg.", "text", { fill: INK2 }) +
          AB.t(R, 232, bilder > 1 ? `Jedes der ${bilder} Bilder wird eine eigene Story.` : "Ohne Satz: Was du sagen willst, steht im Bild.", "klein", { fill: INK3 })) +
      AB.knopf(322, "Zeigen", beitrag ? (gut ? "Auf «Start» und «Entdecken»." : "Zuerst fehlt der Satz.") : "Oben auf «Start».", { fill: gut ? INK : AB.GRAU }) +
      AB.t(RE, 327, sicher ? "Wirklich verwerfen?" : "Verwerfen", "text", { stark: true, anchor: "end", fill: sicher ? RED : INK }),
    [satz.length, gut, sicher, beitrag, bilder, mitte],
  );
  return (
    <Blatt top={406} onClose={onClose} label="Zeigen" mitTastatur grund={0.45}>
      {(zu) => {
        const los = () => gut && zu(() => onZeigen(art, satz));
        return (
          <>
            <Szene html={html} h={438} />
            <Tipp x={R} y={68} w={BR / 2} h={48} label="Als Beitrag zeigen: Er bleibt" an={beitrag} onTap={() => setArt("beitrag")} />
            <Tipp x={mitte} y={68} w={BR / 2} h={48} label="Als Story zeigen: 24 Stunden zu sehen" an={!beitrag} onTap={() => setArt("story")} />
            {beitrag && <Feld x={R + 24} y={170} w={BR - 48} wert={satz} onWert={(v) => setSatz(clampCaption(v))} label="Ein Satz zum Beitrag" leer="Zum Beispiel: Kaffee um zehn, oben." max={CAPTION_MAX} onFertig={los} />}
            <Tipp x={R - 8} y={322 - 28} w={200} label="Zeigen" onTap={los} />
            <Tipp x={RE - 150} y={322 - 28} w={158} label={sicher ? "Wirklich verwerfen: Bilder und Vorlagen gehen verloren" : "Verwerfen"} onTap={() => (sicher ? zu(onVerwerfen) : setSicher(true))} />
          </>
        );
      }}
    </Blatt>
  );
}

// ====================== Der Bildschirm ======================

export function Schnitt() {
  const app = useApp();
  const nav = useNav();
  const { H, dy } = useBuehne();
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

  const nimm = (art: Art) => {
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
    const reihe = parts.map((_, j) => j).sort((a, b) => (a === wahl ? -1 : b === wahl ? 1 : b - a));
    const idx = reihe.find((j) => trifft(parts[j], x, y));
    e.currentTarget.setPointerCapture(e.pointerId);
    if (idx === undefined) {
      griff.current = { art: "wisch", idx: -1, x0: x, y0: y, von: null, weit: false, schonGewaehlt: false };
      return;
    }
    griff.current = { art: "ganz", idx, x0: x, y0: y, von: parts[idx], weit: false, schonGewaehlt: wahl === idx };
    setWahl(idx);
    setSpielt(false);
  };
  const fahr = (e: RPointerEvent) => {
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
    } else {
      // Ein Wort rastet an einer der drei Linien ein: links, Mitte, rechts.
      setze(g.idx, { ...p, y: rund(grenze(p.y + dy2, 130, 690)), align: x < 130 ? "links" : x > 260 ? "rechts" : "mitte" });
    }
  };
  const los = (e: RPointerEvent) => {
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
      if (blatt) return;
      const tippt = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === "Escape") {
        if (wahl !== null) {
          setWahl(null);
          setSchreibt(false);
        } else setBlatt(true);
      } else if (tippt) return;
      else if (e.key === "ArrowRight") zuBild(bild + 1);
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

  const chrome = useSzene(() => {
    const werkzeug = (x: number, art: Art) => {
      const an = gewaehlt?.kind === art, c = voll && !parts.some((p) => p.kind === art) ? BLASS : WHITE;
      return AB.ikon(ZEICHEN[art], x, Y, 24, { c, rand: true, w: an ? M.strich.laut : M.strich.zeichen }) + AB.t(x, Y + 29, NAME[art], "klein", { anchor: "middle", fill: c, stark: an });
    };
    const zeilen: [string, string] = gewaehlt
      ? istVideo
        ? [`${NAME[gewaehlt.kind]} ab ${fmtClock(gewaehlt.at)}`, "bleibt bis zum Schluss"]
        : [NAME[gewaehlt.kind], "kommt mit dem Bild"]
      : voll
        ? ["Drei Teile", "Mehr trägt ein Bild nicht."]
        : parts.length
          ? ["Tipp ein Teil an", "dann lässt es sich versetzen"]
          : ["Wort, Linie oder Kreis", `höchstens ${PARTS_PER_SLIDE} je Bild`];
    let strich = "";
    if (istVideo && dauer > 0) {
      const xAt = (sek: number) => R + BR * grenze(sek / dauer, 0, 1), jetzt = xAt(zeit);
      strich =
        AB.strecke(R, ZY, RE, ZY, { w: 2, c: WHITE, opacity: 0.55, wackel: 0.3, spitz: [false, false] }) +
        (jetzt > R + 3 ? AB.strecke(R, ZY, jetzt, ZY, { w: M.vorlage.strich, c: WHITE, wackel: 0.3, spitz: [false, false] }) : "") +
        parts.map((p, j) => AB.ring(xAt(p.at), ZY, j === wahl ? 5.5 : 4, { w: j === wahl ? 2.2 : 1.6, c: WHITE, fill: AB.DUNKEL, seed: "vz" + j })).join("") +
        dot(jetzt, ZY, 7, WHITE, "vz2") +
        AB.t(R, ZY - 12, fmtClock(zeit), "klein", { fill: WHITE, stark: true }) +
        AB.t(RE, ZY - 12, fmtClock(dauer), "klein", { fill: WHITE, anchor: "end" });
    }
    return (
      AB.rubrik(`REEL · BILD ${bild + 1} VON ${slides.length}`, { fill: WHITE }) +
      AB.t(RE, M.rubrikY + 2, "Fertig", "text", { stark: true, anchor: "end", fill: WHITE }) +
      strich +
      WERKZEUG.map((art, i) => werkzeug(R + 14 + i * 64, art)).join("") +
      AB.t(RE, Y - 3, zeilen[0], "klein", { stark: true, anchor: "end", fill: WHITE }) +
      AB.t(RE, Y + 15, zeilen[1], "klein", { anchor: "end", fill: WHITE })
    );
  }, [parts, gewaehlt, wahl, voll, istVideo, dauer, Math.round(zeit * 10), bild, slides.length, H, dy]);

  if (!slide) {
    return (
      <div className="ansicht ansicht--nacht">
        <Szene html={AB.rubrik("REEL", { fill: WHITE }) + AB.t(R, 112, "Kein Bild gewählt.", "titel", { fill: WHITE }) + AB.t(RE, M.rubrikY + 2, "Zurück", "text", { stark: true, anchor: "end", fill: WHITE })} h={H} />
        <Tipp x={RE - 76} y={M.rubrikY - 30} w={84} label="Zurück" onTap={() => nav.pop()} />
      </div>
    );
  }

  const kreuz = gewaehlt ? kreuzOrt(gewaehlt) : null;
  const zeigen = (art: ZeigeArt, satz: string) => {
    if (art === "story") {
      // Jedes Bild wird eine eigene Story, in der gewählten Reihenfolge.
      slides.forEach((m, i) => postStory(app, { media: m, parts: alle[i] }));
      nav.pop(true);
      return nav.go(ORT.start);
    }
    const reel = postReel(app, { slides, parts: alle, caption: satz });
    nav.pop(true);
    if (reel) nav.zeigeReel(reel.id);
  };

  return (
    <div className="ansicht ansicht--nacht">
      <h1 className="vorlesen">{`Reel bearbeiten. Bild ${bild + 1} von ${slides.length}. ${parts.length} von ${PARTS_PER_SLIDE} Vorlagen auf diesem Bild.`}</h1>
      <Bild key={bild} m={slide} spielt={spielt} onVideo={setVideo} />
      {/* Die Vorlagen stehen über dem Schleier: so hell wie später im Reel. */}
      <Szene html={schleier} h={H} />
      {spielt && istVideo ? <Vorlagen parts={parts} aktiv video={video} /> : <Szene html={teile} h={M.H} style={mass.stil} />}
      <Szene html={chrome} h={H} />

      <div ref={raum} className="bildraum" style={{ left: mass.stil.left, width: M.B, height: M.H, transform: `scale(${mass.k})` }}>
        <div className="buehne-fang" onPointerDown={aufBild} {...halter} />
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
      <Tipp x={RE - 76} y={M.rubrikY - 30} w={84} label="Fertig: als Beitrag oder Story zeigen" onTap={() => setBlatt(true)} />
      {WERKZEUG.map((art, i) => (
        <Tipp key={art} cx={R + 14 + i * 64} cy={Y + 8} h={64} label={voll ? `${NAME[art]}: Drei Teile sind das Mass für ein Bild` : `${NAME[art]} auf das Bild setzen`} an={gewaehlt?.kind === art} onTap={() => nimm(art)} />
      ))}
      <Heim hell />
      {blatt && <Zeigen als={nav.entwurfAls} bilder={slides.length} onClose={() => setBlatt(false)} onZeigen={zeigen} onVerwerfen={() => nav.pop()} />}
    </div>
  );
}

const LEER: Part[] = [];
