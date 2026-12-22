// The ground of the content layer: water seen from above. A soft gradient and, over it, the net of
// light that sun draws on a riverbed (caustics), computed once into a small tile that drifts slowly.
import { useEffect, useState } from "react";

/** A seamless tile of caustic light as a PNG data URL (one colour, transparent where the water is calm). */
function causticTile([r, g, b]: [number, number, number], size = 256): string | null {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const img = ctx.createImageData(size, size);
    const TAU = Math.PI * 2;
    const time = 4.3;
    const steps = 5;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // the classic tileable water pattern: a point pushed around by nested waves, brightness where it bunches
        const px = (x / size) * TAU - 250;
        const py = (y / size) * TAU - 250;
        let ix = px;
        let iy = py;
        let c = 1;
        const inten = 0.005;
        for (let n = 0; n < steps; n++) {
          const t = time * (1 - 3.5 / (n + 1));
          const nx = px + Math.cos(t - ix) + Math.sin(t + iy);
          const ny = py + Math.sin(t - iy) + Math.cos(t + ix);
          ix = nx;
          iy = ny;
          c += 1 / Math.hypot(px / (Math.sin(ix + t) / inten), py / (Math.cos(iy + t) / inten));
        }
        c /= steps;
        c = 1.17 - Math.pow(c, 1.4);
        const v = Math.min(1, Math.pow(Math.abs(c), 8));
        const i = (y * size + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = Math.round(v * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

const tiles = new Map<string, string | null>();

/** the caustic colour of the current appearance, from the token */
function causticColour(): [number, number, number] {
  const probe = document.createElement("i");
  probe.style.color = "var(--caustic)";
  document.body.appendChild(probe);
  const m = /(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(getComputedStyle(probe).color);
  probe.remove();
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [255, 255, 255];
}

export function Water({ ground }: { ground: "water" | "bank" }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const paint = () => {
      const rgb = causticColour();
      const key = rgb.join(",");
      if (!tiles.has(key)) tiles.set(key, causticTile(rgb));
      setUrl(tiles.get(key) ?? null);
    };
    paint();
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", paint);
    return () => scheme.removeEventListener("change", paint);
  }, []);
  const image = url ? { backgroundImage: `url(${url})` } : undefined;
  return (
    <div className={`water${ground === "bank" ? " water--bank" : ""}`} aria-hidden="true">
      <div className="water__caustics water__caustics--a" style={image} />
      <div className="water__caustics water__caustics--b" style={image} />
    </div>
  );
}
