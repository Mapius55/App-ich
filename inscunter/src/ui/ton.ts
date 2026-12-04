// Ton: ein Schalter für die ganze App und ein einziger Spieler für Lieder.
// Browser lassen Ton erst nach einem Tipp zu. Geht es nicht, läuft das Bild stumm weiter und der Schalter zeigt «aus»;
// ein Tipp auf ihn schaltet den Ton ein, und zwar noch im Tipp selbst, damit der Browser es annimmt.

import { useEffect, useSyncExternalStore } from "react";

const SCHLUESSEL = "inscunter.ton";
const hoerer = new Set<() => void>();
/** Videos, die gerade laufen und zu hören sein dürfen */
const videos = new Set<HTMLVideoElement>();
let spieler: HTMLAudioElement | null = null;
/** Das Lied, das gerade dran ist; leer, wenn keines. */
let lied = "";
let an = lesen();

function lesen(): boolean {
  try {
    return localStorage.getItem(SCHLUESSEL) !== "aus";
  } catch {
    return true;
  }
}

function melden(): void {
  hoerer.forEach((h) => h());
}

function player(): HTMLAudioElement {
  if (!spieler) {
    spieler = new Audio();
    spieler.loop = true;
    spieler.preload = "auto";
  }
  return spieler;
}

/** Der Browser hat den Ton abgelehnt: Der Schalter steht auf «aus», bis ein Tipp ihn einschaltet. Gemerkt wird das nicht. */
function abgelehnt(e: unknown): void {
  if ((e as { name?: string } | null)?.name !== "NotAllowedError" || !an) return;
  an = false;
  spieler?.pause();
  melden();
}

export const ton = {
  an: () => an,
  subscribe(h: () => void) {
    hoerer.add(h);
    return () => hoerer.delete(h);
  },
  /** Aus einem Tipp gerufen: Was gerade läuft, wird sofort laut oder stumm. */
  setze(wert: boolean): void {
    an = wert;
    try {
      localStorage.setItem(SCHLUESSEL, wert ? "an" : "aus");
    } catch {
      // Dann gilt die Wahl für diese Sitzung.
    }
    for (const v of videos) v.muted = !wert;
    if (!wert) spieler?.pause();
    else if (lied) void player().play().catch(abgelehnt);
    melden();
  },
  /** Ein Video läuft und darf zu hören sein. Gibt zurück, wie man es wieder abmeldet. */
  video(v: HTMLVideoElement): () => void {
    videos.add(v);
    return () => videos.delete(v);
  },
  abgelehnt,
};

export function useTon(): boolean {
  return useSyncExternalStore(ton.subscribe, ton.an, ton.an);
}

/** Spielt ein Lied in der Schleife, solange `spielt` gilt und der Ton an ist. Dasselbe Lied läuft weiter, ein anderes beginnt vorn. */
export function useLied(src: string, spielt: boolean): void {
  const laut = useTon();
  useEffect(() => {
    if (!src || !spielt) return;
    const a = player();
    if (a.dataset.lied !== src) {
      a.src = src;
      a.dataset.lied = src;
    }
    lied = src;
    if (laut) void a.play().catch(abgelehnt);
    return () => {
      lied = "";
      a.pause();
    };
  }, [src, spielt, laut]);
}

/** Zum Probehören in einer Liste: ein Lied von vorn, oder Ruhe. Aus einem Tipp gerufen. */
export function probe(src: string | null): void {
  const a = player();
  a.pause();
  if (!src) return;
  if (a.dataset.lied !== src) {
    a.src = src;
    a.dataset.lied = src;
  }
  a.currentTime = 0;
  void a.play().catch(() => undefined);
}
