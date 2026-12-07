// Die Gipfelkarte: die eigene Bergkette als Bild zum Weitergeben. Jedes Treffen ein Gipfel.
// Die Täler (verpasst) gehören nur dir: Sie kommen nicht auf die Karte.

import { AB, NIGHT, R, RE, WHITE, kuerzen } from "./z";

/** Grau, das auf der Nacht noch gut lesbar ist. */
const LEISE = "#A9B4C0";

const B = 390, H = 520, MAL = 3;

export interface Gipfel {
  name: string;
  gipfel: number;
  leute: number;
  seit?: string;
}

export function gipfelSvg(g: Gipfel): string {
  const leute = g.leute === 1 ? "1 Mensch getroffen" : `${g.leute} Menschen getroffen`;
  const treffen = g.gipfel === 1 ? "1 Treffen" : `${g.gipfel} Treffen`;
  const innen =
    `<rect width="${B}" height="${H}" fill="${NIGHT}"/>` +
    AB.t(R, 54, "inscunter · Gipfelkarte", "rubrik", { fill: LEISE }) +
    AB.t(R, 128, kuerzen(g.name || "Du", "kopf", RE - R), "kopf", { fill: WHITE }) +
    AB.t(R, 156, `${treffen} · ${leute}`, "text", { fill: WHITE }) +
    (g.seit ? AB.t(R, 178, `Seit ${g.seit}`, "klein", { fill: LEISE }) : "") +
    AB.kette(400, { seed: 7, n: Math.max(1, Math.min(g.gipfel, 24)), lichter: Math.max(6, Math.min(g.leute * 2, 40)) }) +
    AB.t(R, 470, "Jedes Treffen ein Gipfel.", "klein", { fill: WHITE });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B * MAL}" height="${H * MAL}" font-family="Inter, system-ui, sans-serif">${innen}</svg>`;
}

/** Zeichnet die Karte als PNG. Ohne fremde Bilder: Die Leinwand bleibt sauber. */
export async function gipfelPng(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((ok, nein) => {
      img.onload = () => ok();
      img.onerror = () => nein(new Error("bild"));
      img.src = url;
    });
    const c = document.createElement("canvas");
    c.width = B * MAL;
    c.height = H * MAL;
    const g = c.getContext("2d");
    if (!g) throw new Error("leinwand");
    g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, nein) => c.toBlob((b) => (b ? ok(b) : nein(new Error("png"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Teilt die Karte, wo das Gerät Dateien teilen kann; sonst wird sie geladen. Gibt zurück, was geschah. */
export async function teileGipfel(g: Gipfel): Promise<"geteilt" | "geladen" | "abgebrochen"> {
  const png = await gipfelPng(gipfelSvg(g));
  const datei = new File([png], "gipfelkarte.png", { type: "image/png" });
  try {
    if (typeof navigator.canShare === "function" && navigator.canShare({ files: [datei] })) {
      await navigator.share({ files: [datei], title: "Meine Gipfelkarte" });
      return "geteilt";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return "abgebrochen";
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(png);
  a.download = "gipfelkarte.png";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "geladen";
}
