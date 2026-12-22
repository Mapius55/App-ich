// Drawing the river: the bed the plan asks for, the bands of what was done, gates and the boat.
// The geometry comes from lib/river.ts; these are SVG parts to put inside an <svg>.
import { useId } from "react";
import type { RiverGeometry } from "../lib/river";
import type { Priority } from "../lib/types";

/** `until`: where today is along the flow. The bands of what was done end there; beyond it only the bed is drawn. */
export function RiverArt({ geo, until }: { geo: RiverGeometry; until?: number }) {
  const clip = useId();
  const [x, y] = geo.point(0, 0);
  const down = geo.point(0, 1)[0] === 1;
  const far = 100000;
  return (
    <g>
      {until !== undefined && <clipPath id={clip}>{down ? <rect x={x - far} y={y - far} width={2 * far} height={far + until} /> : <rect x={x - far} y={y - far} width={far + until} height={2 * far} />}</clipPath>}
      <path className="river__bed" d={geo.channel} />
      <g clipPath={until !== undefined ? `url(#${clip})` : undefined}>
        {geo.bands.map((b) => (
          <path key={b.category} className="river__band" data-cat={b.category} d={b.d} />
        ))}
      </g>
      <path className="river__shine" d={geo.thalweg} />
    </g>
  );
}

const POLE_THICK = 7;
/** how long a gate's poles are: the season's A races stand out by size, not only by colour */
export const poleLength = (priority: Priority) => (priority === "A" ? 30 : 22);

/** One striped pole: five bands, the outer ones in the gate's colour. `along` = the pole lies along x. */
function Pole({ x, y, along, len }: { x: number; y: number; along: boolean; len: number }) {
  const w = along ? len : POLE_THICK;
  const h = along ? POLE_THICK : len;
  const seg = len / 5;
  return (
    <g>
      <rect className="gate__pole" x={x} y={y} width={w} height={h} rx={POLE_THICK / 2} />
      {[1, 3].map((i) => (along ? <rect key={i} className="gate__white" x={x + i * seg} y={y} width={seg} height={h} /> : <rect key={i} className="gate__white" x={x} y={y + i * seg} width={w} height={seg} />))}
      <rect className="gate__rim" x={x} y={y} width={w} height={h} rx={POLE_THICK / 2} />
    </g>
  );
}

/**
 * A gate across the river at a position along the flow: two striped poles flank the water, the line
 * passes between them. Red-white is the season's A race (the upstream gate: the hard one), green-white
 * the others.
 */
export function Gate({ geo, along, priority, done, plate }: { geo: RiverGeometry; along: number; priority: Priority; done?: boolean; plate?: string }) {
  const c = geo.centerAt(along);
  const half = Math.max(geo.halfWidthAt(along), 5) + 4;
  const down = geo.point(0, 1)[0] === 1; // the flow runs down the screen: poles lie along x
  const len = poleLength(priority);
  const [ax, ay] = geo.point(along, c - half - len);
  const [bx, by] = geo.point(along, c + half);
  const off = POLE_THICK / 2;
  // the number plate hangs at the outer end of the first pole
  const pw = plate ? 12 + plate.length * 6.4 : 0;
  const [px, py] = down ? [ax - pw - 4, ay - 8] : [ax - pw / 2, Math.max(2, ay - 19)];
  return (
    <g className="gate" data-prio={priority} data-done={done || undefined}>
      {plate && (
        <g className="gate__plate">
          <rect x={px} y={py} width={pw} height={16} rx={5} />
          <text x={px + pw / 2} y={py + 11.6} textAnchor="middle">
            {plate}
          </text>
        </g>
      )}
      {down ? (
        <>
          <Pole x={ax} y={ay - off} along len={len} />
          <Pole x={bx} y={by - off} along len={len} />
        </>
      ) : (
        <>
          <Pole x={ax - off} y={ay} along={false} len={len} />
          <Pole x={bx - off} y={by} along={false} len={len} />
        </>
      )}
    </g>
  );
}

/** Hairlines across the water where one phase hands over to the next. */
export function PhaseCuts({ geo, at }: { geo: RiverGeometry; at: number[] }) {
  return (
    <g>
      {at.map((along, i) => {
        const c = geo.centerAt(along);
        const half = Math.max(geo.halfWidthAt(along), 5) + 5;
        const [x1, y1] = geo.point(along, c - half);
        const [x2, y2] = geo.point(along, c + half);
        // two phases may start on the same day: the place is no key
        return <line key={i} className="river__cut" x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
    </g>
  );
}

/** The kayak at today's place on the line, seen from above and pointing downstream: hull, cockpit, paddle across. */
export function Boat({ geo, along }: { geo: RiverGeometry; along: number }) {
  const [x, y] = geo.point(along, geo.centerAt(along));
  const [x2, y2] = geo.point(along + 6, geo.centerAt(along + 6));
  const angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI - 90; // the shape points down
  return (
    <g className="boat" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`}>
      <circle className="boat__ring" r="14" />
      <g className="boat__body">
        <path className="boat__hull" d="M0 -16C2.8 -11 4.4 -5.6 4.4 0S2.8 11 0 16C-2.8 11 -4.4 5.6 -4.4 0S-2.8 -11 0 -16Z" />
        <ellipse className="boat__pit" cx="0" cy="-1.2" rx="2.1" ry="3.2" />
        <line className="boat__paddle" x1="-9.4" y1="-3.6" x2="9.4" y2="1.2" />
        <ellipse className="boat__blade" cx="-10.8" cy="-3.95" rx="2.7" ry="1.5" transform="rotate(14.3 -10.8 -3.95)" />
        <ellipse className="boat__blade" cx="10.8" cy="1.55" rx="2.7" ry="1.5" transform="rotate(14.3 10.8 1.55)" />
      </g>
    </g>
  );
}
