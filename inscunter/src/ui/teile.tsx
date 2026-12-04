// Vorlagen auf einem Bild: Wort, Linie, Kreis. Gezeichnet wie im Heft, bewegt wie im Heft:
// Gezogenes zieht sich in 0,3 Sekunden, Gesetztes steht in 0,1 da (Entscheidungen 16 bis 18).

import { useEffect, useRef, useState } from "react";
import type { Part } from "../domain/types";
import { partProgress } from "../domain/rules";
import { Szene, useBuehne, useRuhig } from "./basis";
import { AB, M, R, RE, breite } from "./z";

/** Wo ein Wort beginnt: Es rastet an einer der drei Linien ein. */
export function wortX(p: Extract<Part, { kind: "wort" }>): number {
  const w = breite(p.text || " ", M.vorlage.wort);
  return p.align === "links" ? R : p.align === "rechts" ? RE - w : M.B / 2 - w / 2;
}

/** Ein Teil, so weit es schon da ist (0 bis 1). */
export function teilHtml(p: Part, teil = 1): string {
  if (teil <= 0) return "";
  if (p.kind === "kreis") return AB.vKreis(p.x, p.y, p.r, { breit: p.wide, teil, seed: "vk" });
  if (p.kind === "linie") return AB.vLinie(p.a, p.m, p.b, { teil, seed: "vl" });
  return p.text ? AB.vWort(wortX(p), p.y, p.text, { teil }) : "";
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
