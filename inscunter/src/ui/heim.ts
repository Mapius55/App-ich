// Auf den Home-Bildschirm: Läuft inscunter schon als eigene App? Und wenn nicht: Wie legt man sie dort ab?
// Manche Browser bieten das selbst an (dann genügt ein Tipp), auf dem iPhone geht es über «Teilen».

import { useSyncExternalStore } from "react";

/** Was der Browser meldet, wenn er die App selbst ablegen kann. */
interface Angebot extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** «knopf»: ein Tipp genügt. «teilen»: auf iPhone und iPad über «Teilen». «menue»: im Menü des Browsers. */
export type HeimWeg = "app" | "knopf" | "teilen" | "menue";

const hoerer = new Set<() => void>();
let angebot: Angebot | null = null;
let abgelegt = false;

const melden = () => hoerer.forEach((h) => h());

function alsApp(): boolean {
  if (abgelegt) return true;
  try {
    return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

function apfel(): boolean {
  const ua = navigator.userAgent;
  // Ein iPad meldet sich als Mac, hat aber einen Bildschirm zum Berühren.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function weg(): HeimWeg {
  if (alsApp()) return "app";
  if (angebot) return "knopf";
  return apfel() ? "teilen" : "menue";
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    angebot = e as Angebot;
    melden();
  });
  window.addEventListener("appinstalled", () => {
    angebot = null;
    abgelegt = true;
    melden();
  });
}

export const heim = {
  weg,
  subscribe(h: () => void) {
    hoerer.add(h);
    return () => hoerer.delete(h);
  },
  /** Aus einem Tipp gerufen: Der Browser fragt, ob die App abgelegt werden soll. */
  async ablegen(): Promise<boolean> {
    const a = angebot;
    if (!a) return false;
    angebot = null;
    try {
      await a.prompt();
      const wahl = await a.userChoice;
      abgelegt = wahl.outcome === "accepted";
    } catch {
      abgelegt = false;
    }
    melden();
    return abgelegt;
  },
};

/** Ein Satz, der sagt, wie es geht. */
export const HEIM_SATZ: Record<Exclude<HeimWeg, "app">, string> = {
  knopf: "Ein Tipp, und sie liegt bei deinen Apps.",
  teilen: "In Safari: «Teilen», dann «Zum Home-Bildschirm».",
  menue: "Im Menü des Browsers: «App installieren».",
};

export function useHeim(): HeimWeg {
  return useSyncExternalStore(heim.subscribe, heim.weg, heim.weg);
}
