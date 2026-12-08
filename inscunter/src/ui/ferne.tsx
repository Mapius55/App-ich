/**
 * Runde 29 (simuliert): «die Berge sollten beim Wischen mit Tiefe vorbeiziehen wie in einem Game», «flache Formen».
 * Hinter den Bergen der Treffen stehen zwei ferne Ketten im Dunst. Wischt man die Reihe zur Seite, ziehen sie langsamer
 * mit als die Treffen davor: Die nahe Kette wandert gut halb so schnell, die ferne nur ein Viertel. Wer weniger
 * Bewegung eingestellt hat, sieht die Ketten still.
 */
import { memo, useEffect, useRef } from "react";
import { hash, rng } from "./z";

/** Eine lange, unruhige Kammlinie: Gipfel in unregelmässigen Abständen, kantig, ohne Muster. */
function fernGrat(b: number, boden: number, hoch: number, seed: string): string {
  const r = rng(hash(seed));
  const gipfel: { x: number; h: number; w: number }[] = [];
  for (let x = -40; x < b + 80; x += 70 + r() * 90) gipfel.push({ x, h: 0.45 + r() * 0.55, w: 50 + r() * 70 });
  const pts: string[] = [];
  for (let x = -40; x <= b + 80; x += 6) {
    let f = 0.18;
    for (const g of gipfel) {
      const t = 1 - Math.abs(x - g.x) / g.w;
      if (t > 0) f = Math.max(f, g.h * t ** 1.1);
    }
    f += (r() - 0.5) * 0.04;
    pts.push(`${x} ${(boden - f * hoch).toFixed(1)}`);
  }
  return `M${pts.join("L")}L${b + 80} ${boden + 4}L-40 ${boden + 4}Z`;
}

type Props = { b: number; h: number; boden: number; seed: string };

export const FerneKette = memo(function FerneKette({ b, h, boden, seed }: Props) {
  const fern = useRef<HTMLDivElement>(null);
  const nah = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const roll = fern.current?.closest(".quer") as HTMLElement | null;
    if (!roll || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let bild = 0;
    const setze = () => {
      bild = 0;
      const x = roll.scrollLeft;
      if (fern.current) fern.current.style.transform = `translate3d(${(x * 0.75).toFixed(1)}px,0,0)`;
      if (nah.current) nah.current.style.transform = `translate3d(${(x * 0.45).toFixed(1)}px,0,0)`;
    };
    const auf = () => {
      if (!bild) bild = requestAnimationFrame(setze);
    };
    roll.addEventListener("scroll", auf, { passive: true });
    setze();
    return () => {
      roll.removeEventListener("scroll", auf);
      if (bild) cancelAnimationFrame(bild);
    };
  }, []);
  const breit = b + 120;
  const lage = (d: string, farbe: string, deckt: number) =>
    `<svg width="${breit}" height="${h}" viewBox="0 0 ${breit} ${h}" aria-hidden="true"><path d="${d}" fill="${farbe}" fill-opacity="${deckt}"/></svg>`;
  return (
    <>
      <div ref={fern} className="ferne" style={{ width: breit, height: h }} dangerouslySetInnerHTML={{ __html: lage(fernGrat(breit, boden, h * 0.58, seed + "f"), "#9AA9E0", 0.17) }} />
      <div ref={nah} className="ferne" style={{ width: breit, height: h }} dangerouslySetInnerHTML={{ __html: lage(fernGrat(breit, boden, h * 0.4, seed + "n"), "#7E8CC4", 0.28) }} />
    </>
  );
});

/**
 * Runde 32 (simuliert): «beim Wischen leicht Schnee fallen lassen, damit es lebt und nicht nur ein schönes Bild ist».
 * Von November bis März fällt im Himmel oben leiser Schnee. Die Flocken sind nur CSS (es wird nichts neu gezeichnet);
 * wer am Gerät weniger Bewegung eingestellt hat, sieht keinen Schnee.
 */
export const Schnee = memo(function Schnee({ b, h, seed }: { b: number; h: number; seed: string }) {
  if (![10, 11, 0, 1, 2].includes(new Date().getMonth())) return null;
  const r = rng(hash("schnee" + seed));
  const flocken = Array.from({ length: 26 }, (_, k) => {
    const g = 1.6 + r() * 2.4, dauer = 7 + r() * 8;
    const stil = {
      left: Math.round(r() * b),
      width: g,
      height: g,
      opacity: 0.4 + r() * 0.45,
      animationDuration: `${dauer.toFixed(1)}s`,
      animationDelay: `-${(r() * dauer).toFixed(1)}s`,
      "--weg": `${h}px`,
      "--quer": `${Math.round((r() - 0.5) * 40)}px`,
    } as React.CSSProperties;
    return <i key={k} style={stil} />;
  });
  return (
    <div className="schnee" style={{ width: b, height: h }} aria-hidden="true">
      {flocken}
    </div>
  );
});
