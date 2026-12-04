// Farbstimmungen für Fotos und Videos. Jede besteht aus Schritten, die es auch als CSS-Filter gibt:
// So sieht die Vorschau (CSS) genau so aus wie das fertige Foto (hier gerechnet).

type Schritt = ["saturate" | "contrast" | "brightness" | "sepia" | "grayscale", number];

export interface Look {
  id: string;
  name: string;
  steps: Schritt[];
}

/** Die erste ist das Bild, wie es ist. */
export const LOOKS: Look[] = [
  { id: "", name: "Original", steps: [] },
  { id: "warm", name: "Warm", steps: [["sepia", 0.3], ["saturate", 1.35], ["brightness", 1.03]] },
  { id: "satt", name: "Satt", steps: [["saturate", 1.55], ["contrast", 1.08]] },
  { id: "klar", name: "Klar", steps: [["contrast", 1.22], ["brightness", 1.05], ["saturate", 1.1]] },
  { id: "blass", name: "Blass", steps: [["saturate", 0.6], ["contrast", 0.88], ["brightness", 1.08]] },
  { id: "grau", name: "Grau", steps: [["grayscale", 1], ["contrast", 1.12]] },
];

const stepsOf = (id: string | undefined): Schritt[] => LOOKS.find((l) => l.id === (id ?? ""))?.steps ?? [];

export const isLook = (id: unknown): id is string => typeof id === "string" && id !== "" && LOOKS.some((l) => l.id === id);

/** Die Stimmung als CSS-Filter. Leer heisst: keiner. */
export function lookCss(id: string | undefined): string {
  return stepsOf(id).map(([f, v]) => `${f}(${v})`).join(" ");
}

/** Ein Schritt als Matrix: je Farbe drei Anteile und ein Zuschlag (Werte von 0 bis 1). So schreibt es die Norm für CSS-Filter vor. */
function matrix([f, v]: Schritt): number[] {
  if (f === "brightness") return [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0];
  if (f === "contrast") return [v, 0, 0, 0.5 - 0.5 * v, 0, v, 0, 0.5 - 0.5 * v, 0, 0, v, 0.5 - 0.5 * v];
  if (f === "saturate") return [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v, 0];
  const u = 1 - Math.max(0, Math.min(1, v));
  if (f === "grayscale") return [0.2126 + 0.7874 * u, 0.7152 - 0.7152 * u, 0.0722 - 0.0722 * u, 0, 0.2126 - 0.2126 * u, 0.7152 + 0.2848 * u, 0.0722 - 0.0722 * u, 0, 0.2126 - 0.2126 * u, 0.7152 - 0.7152 * u, 0.0722 + 0.9278 * u, 0];
  return [0.393 + 0.607 * u, 0.769 - 0.769 * u, 0.189 - 0.189 * u, 0, 0.349 - 0.349 * u, 0.686 + 0.314 * u, 0.168 - 0.168 * u, 0, 0.272 - 0.272 * u, 0.534 - 0.534 * u, 0.131 + 0.869 * u, 0];
}

/** Rechnet die Stimmung in die Bildpunkte (je vier Werte: Rot, Grün, Blau, Deckkraft). Nach jedem Schritt wird begrenzt, wie beim CSS-Filter. */
export function applyLook(px: Uint8ClampedArray | number[], id: string | undefined): void {
  const ms = stepsOf(id).map(matrix);
  if (ms.length === 0) return;
  const grenze = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i + 3 < px.length; i += 4) {
    let r = px[i], g = px[i + 1], b = px[i + 2];
    for (const m of ms) {
      const r2 = grenze(m[0] * r + m[1] * g + m[2] * b + m[3] * 255);
      const g2 = grenze(m[4] * r + m[5] * g + m[6] * b + m[7] * 255);
      b = grenze(m[8] * r + m[9] * g + m[10] * b + m[11] * 255);
      r = r2;
      g = g2;
    }
    px[i] = Math.round(r);
    px[i + 1] = Math.round(g);
    px[i + 2] = Math.round(b);
  }
}
