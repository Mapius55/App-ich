// Vorlagen auf einem Bild: Wort, Linie, Kreis, dazu freie Striche mit dem Stift. Gezeichnet wie im Heft, bewegt wie im Heft:
// Gezogenes zieht sich in 0,3 Sekunden, Gesetztes steht in 0,1 da (Entscheidungen 16 bis 18).

import { useEffect, useRef, useState } from "react";
import type { Part } from "../domain/types";
import { partProgress } from "../domain/rules";
import { Szene, useBuehne, useRuhig } from "./basis";
import { AB, INK, M, R, RE, WHITE, breite } from "./z";

/**
 * Die Farbreihe für Wort, Linie, Kreis und Stift. Weiss ist die Regel (so steht es im Heft), dann Tinte
 * und vier Farben, die es am Berg gibt. Gespeichert wird die Stelle in der Reihe.
 */
export const FARBEN: { name: string; hex: string }[] = [
  { name: "Weiss", hex: WHITE },
  { name: "Tinte", hex: INK },
  { name: "Alpenrose", hex: "#E5306C" },
  { name: "Arnika", hex: "#F6B92B" },
  { name: "Enzian", hex: "#3C6FE4" },
  { name: "Arve", hex: "#2E9E6B" },
];
const farbe = (c: number | undefined) => FARBEN[c ?? 0] ?? FARBEN[0];
/** Dunkle Tinte bekommt keinen dunklen Rand; unter einem dunklen Wort liegt ein heller Schleier. */
const stil = (p: Part) => (p.c === 1 ? { c: farbe(1).hex, rand: false, grund: WHITE } : { c: farbe(p.c).hex });

/** Ein Strich mit dem Stift: durch seine Punkte gezogen, ruhig wie die Linie. */
export const strichPunkte = (points: [number, number][]) => AB.handPunkte(AB.kurve(points, false), "vs", 0.25);

/** Wo ein Wort beginnt: Es rastet an einer der drei Linien ein. */
export function wortX(p: Extract<Part, { kind: "wort" }>): number {
  const w = breite(p.text || " ", M.vorlage.wort);
  return p.align === "links" ? R : p.align === "rechts" ? RE - w : M.B / 2 - w / 2;
}

/** Ein Teil, so weit es schon da ist (0 bis 1). */
export function teilHtml(p: Part, teil = 1): string {
  if (teil <= 0) return "";
  if (p.kind === "kreis") return AB.vKreis(p.x, p.y, p.r, { breit: p.wide, teil, seed: "vk", ...stil(p) });
  if (p.kind === "linie") return AB.vLinie(p.a, p.m, p.b, { teil, seed: "vl", ...stil(p) });
  if (p.kind === "strich") return p.points.length > 1 ? AB.vStrich(strichPunkte(p.points), { teil, ...stil(p) }) : "";
  return p.text ? AB.vWort(wortX(p), p.y, p.text, { teil, ...stil(p) }) : "";
}

export const teileHtml = (parts: Part[], fort?: number[]) => parts.map((p, i) => teilHtml(p, fort ? fort[i] : 1)).join("");

/**
 * Die Orte der Teile gelten für das Bezugstelefon (390 auf 844). Ist die Bühne höher, wächst das Bild
 * um seine Mitte; die Teile wachsen mit, damit der Kreis auf der Hütte bleibt.
 */
export function useBildMass() {
  const { H } = useBuehne();
  const k = H / M.H;
  return {
    k,
    stil: { width: M.B * k, height: H, left: (M.B - M.B * k) / 2 } as const,
    /** Ort auf der Bühne → Ort im Bild */
    insBild: (x: number, y: number): [number, number] => [M.B / 2 + (x - M.B / 2) / k, y / k],
    /** Ort im Bild → Ort auf der Bühne */
    aufBuehne: (x: number, y: number): [number, number] => [M.B / 2 + (x - M.B / 2) * k, y * k],
  };
}

/**
 * Die Teile eines Bildes in Bewegung.
 * Foto: Sie kommen, sobald das Bild kommt. Video: an ihrer Stelle im Video.
 */
export function Vorlagen({ parts, aktiv, video }: { parts: Part[]; aktiv: boolean; video?: HTMLVideoElement | null }) {
  const ruhig = useRuhig();
  const { stil } = useBildMass();
  const [fort, setFort] = useState<number[]>(() => parts.map(() => 0));
  const von = useRef(0);

  useEffect(() => {
    if (!aktiv || parts.length === 0) {
      setFort(parts.map(() => 0));
      return;
    }
    if (ruhig) {
      // Mit «Bewegung reduzieren» blenden alle Teile zusammen ein, nichts zieht sich.
      setFort(parts.map(() => 1));
      return;
    }
    von.current = performance.now();
    let raf = 0;
    let letzte = "";
    const schritt = () => {
      const seit = (performance.now() - von.current) / 1000;
      const next = partProgress(parts, (p) => (video ? video.currentTime - p.at : seit - p.at), M.bewegung.blatt, M.bewegung.zeichen)
        // Auf Fünfzehntel gerundet: genug für eine ruhige Linie, wenig genug zum Rechnen.
        .map((v) => Math.round(v * 15) / 15);
      const key = next.join(",");
      if (key !== letzte) {
        letzte = key;
        setFort(next);
      }
      if (video || next.some((v) => v < 1)) raf = requestAnimationFrame(schritt);
    };
    raf = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(raf);
  }, [aktiv, parts, video, ruhig]);

  if (parts.length === 0) return null;
  return <Szene html={teileHtml(parts, fort)} h={M.H} style={ruhig ? { ...stil, opacity: aktiv ? 1 : 0, transition: `opacity ${M.bewegung.ruhig}s linear` } : stil} />;
}
