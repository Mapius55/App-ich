// Typen für das Zeichenwerkzeug, das Heft und App teilen (siehe vite.config.ts).

declare module "virtual:zeichnung" {
  export interface Mass {
    B: number;
    H: number;
    oben: number;
    unten: number;
    rand: number;
    reihe: number[];
    tipp: number;
    zeichen: { gross: number; mittel: number; klein: number };
    strich: { haar: number; klein: number; zeichen: number; leise: number; laut: number; linie: number };
    schrift: Record<Art, number>;
    zeile: Record<Art, number>;
    gewicht: { normal: number; stark: number };
    radius: { bild: number; blatt: number };
    rubrikY: number;
    leiste: { y: number; feld: number; luecke: number; xs: number[]; oben: number; vier: { luecke: number; xs: number[] } };
    spalte: { y0: number; schritt: number; x: number; ys: number[] };
    hauptY: number;
    hauptOhneY: number;
    autorY: number;
    satzY: number;
    schleier: number;
    bewegung: { zeichen: number; blatt: number; buch: number; ruhig: number };
    vorlage: { strich: number; rand: number; wort: Art; zeichen: number; jeBild: number; schleier: number };
    buch: { b: number; h: number };
    sicherUnten: number;
  }
  export type Art = "rubrik" | "klein" | "text" | "titel" | "kopf" | "zahl";
  /** Freie Angaben an einen Zeichenbefehl (Farbe, Strich, Anker …). */
  export type O = Record<string, unknown>;
  export type Punkt = [number, number];
  export type ZeichenName =
    | "haus" | "spiel" | "berg" | "kreis" | "herz" | "blase" | "merken" | "lupe" | "plus" | "weiter" | "hoch" | "haken"
    | "hinaus" | "mikro" | "foto" | "wort" | "stift" | "zu" | "linie" | "ring" | "ton" | "stumm" | "note" | "filter";
  export type FormArt = "g" | "w" | "d" | "h" | Punkt[];

  export interface Zeichner {
    M: Mass;
    GRAU: string;
    SOFT: string;
    DUNKEL: string;
    PAPIER: string;
    KRAFT: string;
    HANDSCHRIFT: string;
    BUCH: { b: number; h: number };
    V: Mass["vorlage"];
    BSP: { foto: string; kreis: [number, number, number]; breit: number; linie: [Punkt, Punkt, Punkt]; wort: [number, number, string] };
    SPUR: Punkt[];
    kontrast(a: string, b: string): number;
    t(x: number, y: number, s: string, art?: Art, o?: O): string;
    rubrik(s: string, o?: O): string;
    hand(x: number, y: number, s: string, o?: O): string;
    zieh(d: string, o?: O): string;
    strecke(x0: number, y0: number, x1: number, y1: number, o?: O): string;
    haar(x0: number, y: number, x1: number, c?: string): string;
    kurve(P: Punkt[], zu?: boolean): string;
    schnitt(x: number, y: number, w: number, h: number, o?: O): string;
    flaeche(x: number, y: number, w: number, h: number, fill: string, o?: O): string;
    rahmen(x: number, y: number, w: number, h: number, o?: O): string;
    bild(name: string, x: number, y: number, w: number, h: number, o?: O): string;
    kopfbild(name: string, h: number, ueber?: string, o?: O): string;
    ring(cx: number, cy: number, r: number, o?: O): string;
    heim(c?: string): string;
    ikon(name: ZeichenName, cx: number, cy: number, gr?: number, o?: O): string;
    schleier(y0: number, y1: number, a1?: number, a2?: number, bis?: number): string;
    dach(o?: O): string;
    hauch(y0: number, y1: number, a0: number, a1: number): string;
    decke(x: number, y: number, w: number, h: number, a?: number): string;
    mensch(x: number, y: number, ini: string, o?: O): string;
    knopf(y: number, label: string, sub?: string, o?: O): string;
    linie(form: FormArt, x0: number, x1: number, base: number, hh: number): string;
    zug(d: string, c?: string, w?: number): string;
    spur(x: number, y: number, w: number, h: number, o?: O): { d: string; P: Punkt[] };
    spalte(o?: O): string;
    autor(o?: O): string;
    weg(punkte: number, akt: number, o?: O): string;
    kette(base: number, o?: O): string;
    leder(d: string, o?: O): string;
    messing(cx: number, cy: number, r: number): string;
    buch(o?: O): string;
    /** Das Band um das Buch, für sich. p 0 bis 1: so weit ist es von der Kante gerutscht. */
    buchBand(p?: number): string;
    buchZu(x: number, y: number, w: number, o?: O): string;
    misch(oben: string, a: number, unten: string): string;
    papier(w: number, h: number, o?: O): string;
    ruecken(h: number): string;
    kleb(name: string, x: number, y: number, w: number, h: number, rot: number, extra?: string): string;
    stempel(cx: number, cy: number, r: number, rot: number, wort: string, datum: string): string;
    band(cx: number, cy: number, w: number, h: number, rot: number, seed: string): string;
    handPunkte(d: string, seed: string, amp?: number): Punkt[];
    vStrich(P: Punkt[], o?: O): string;
    vLinie(a: Punkt, m: Punkt, b: Punkt, o?: O): string;
    vKreis(cx: number, cy: number, r: number, o?: O): string;
    vWort(x: number, y: number, s: string, o?: O): string;
  }

  export const MASS: Mass;
  export const AB: Zeichner;
  export const GELAENDE: Record<string, Punkt[]>;
  export const INK: string;
  export const INK2: string;
  export const INK3: string;
  export const RED: string;
  export const HAIR: string;
  export const WHITE: string;
  export const NIGHT: string;
  /** Der Grund des Geräts: Weiss im hellen, Schwarz im dunklen Modus. Auch die Farbe auf einer Tintenfläche. */
  export const GRUND: string;
  /** Erhabene Fläche (Blatt): im hellen Modus Weiss, im dunklen ein dunkles Grau. */
  export const FLAECHE: string;
  /** Warmes Licht: die anderen Menschen. */
  export const LICHT: string;
  /** Tinte auf Papier: bleibt in beiden Modi dunkel. */
  export const TINTE: { INK: string; INK2: string; INK3: string };
  export function setThema(dunkel: boolean): void;
  export function istDunkel(): boolean;
  export function setBildUrl(f: (name: string) => string): void;
  export function rng(seed: number): () => number;
  export function hash(s: string): number;
  export function f1(v: number): string;
  export function sample(d: string, step?: number): Punkt[];
  export function blob(cx: number, cy: number, r: number, seed?: string | number): string;
  export function dot(cx: number, cy: number, r: number, fill: string, seed?: string | number): string;
  export function txt(x: number, y: number, s: string, o?: O): string;
  export function esc(s: string): string;
  export function yAt(d: string, x: number): number;
  export function shade(y0: number, y1: number, c0: string, c1: string, w?: number): string;
}
