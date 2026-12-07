// Die Wörter unter den Zeichen der Leiste. Sie stehen da, bis jeder der vier Orte dreimal besucht wurde,
// dann fallen sie weg (Heft «Gestaltungsprinzipien», Entscheidung «Die Leiste ohne Wort», Weg C).
// Apple rät zum Wort (Tab bars › Best practices: «Include tab labels to help with navigation»).
// Gezählt wird auf dem Gerät, nicht im Konto: Wer die Orte kennt, kennt sie auch als Gast.

import { useSyncExternalStore } from "react";

const KEY = "inscunter.orte";
/** So oft muss jeder Ort besucht sein. Annahme: Dreimal genügt. */
export const GENUG = 3;
const ORTE = 4;

/** Kennt jemand alle Orte? */
export const kenntAlle = (zahl: readonly number[]): boolean => zahl.length >= ORTE && zahl.slice(0, ORTE).every((n) => n >= GENUG);

function lesen(): number[] {
  try {
    const r: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(r)) return Array.from({ length: ORTE }, (_, i) => Math.max(0, Math.min(GENUG, Number(r[i]) || 0)));
  } catch {
    // Ohne Speicher (privates Fenster) zählt die App nur, solange sie offen ist.
  }
  return Array.from({ length: ORTE }, () => 0);
}

let zahl = lesen();
const hoerer = new Set<() => void>();

/** Ein Ort wurde geöffnet. */
export function besuch(ort: number): void {
  if (ort < 0 || ort >= ORTE || zahl[ort] >= GENUG) return;
  zahl = zahl.map((n, i) => (i === ort ? n + 1 : n));
  try {
    localStorage.setItem(KEY, JSON.stringify(zahl));
  } catch {
    // siehe oben
  }
  hoerer.forEach((l) => l());
}

const abo = (l: () => void) => {
  hoerer.add(l);
  return () => hoerer.delete(l);
};
// Unter den Zeichen der Leiste steht nie ein Wort (Entscheid 8. Dez 2026). Die Namen hören Vorleser weiterhin.
const mitWort = () => false;

/** Stehen die Wörter noch unter den Zeichen? Nein: immer nur das Zeichen. */
export function useMitWort(): boolean {
  return useSyncExternalStore(abo, mitWort, mitWort);
}

/** So viel höher steht ein Zeichen der Leiste, solange ein Wort darunter steht. */
export const WORT_HUB = 8;
