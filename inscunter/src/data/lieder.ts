// Die Lieder, die mit der App kommen: eigene Stücke, gerechnet in scripts/make-lieder.py.
// Niemand sonst hat Rechte daran. Die Dateien liegen in public/lied.

export interface Lied {
  id: string;
  title: string;
  /** Wie es klingt, in zwei Wörtern */
  art: string;
  /** Länge in Sekunden; danach beginnt es von vorn */
  sek: number;
}

export const LIEDER: Lied[] = [
  { id: "l01", title: "Erste Bahn", art: "ruhig, Tasten", sek: 25 },
  { id: "l02", title: "Znüni", art: "fröhlich, gezupft", sek: 28 },
  { id: "l03", title: "Föhn", art: "warm, mit Takt", sek: 23 },
  { id: "l04", title: "Nebelmeer", art: "weit, still", sek: 32 },
  { id: "l05", title: "Feierabend", art: "beschwingt", sek: 25 },
  { id: "l06", title: "Heimweg", art: "leicht, Dreitakt", sek: 30 },
];

export const liedOf = (id: string | undefined): Lied | undefined => LIEDER.find((l) => l.id === id);
