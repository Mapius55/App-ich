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
      {until !== undefined && (
        <clipPath id={clip}>{down ? <rect x={x - far} y={y - far} width={2 * far} height={far + until} /> : <rect x={x - far} y={y - far} width={far + until} height={2 * far} />}</clipPath>
      )}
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

const POLE_LEN = 22;
const POLE_THICK = 7;

/** One striped pole: five bands, the outer ones in the gate's colour. `along` = the pole lies along x. */
function Pole({ x, y, along }: { x: number; y: number; along: boolean }) {
  const w = along ? POLE_LEN : POLE_THICK;
  const h = along ? POLE_THICK : POLE_LEN;
  const seg = POLE_LEN / 5;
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
export function Gate({ geo, along, priority, done }: { geo: RiverGeometry; along: number; priority: Priority; done?: boolean }) {
  const c = geo.centerAt(along);
  const half = Math.max(geo.halfWidthAt(along), 5) + 4;
  const down = geo.point(0, 1)[0] === 1; // the flow runs down the screen: poles lie along x
  const [ax, ay] = geo.point(along, c - half - POLE_LEN);
  const [bx, by] = geo.point(along, c + half);
  const off = POLE_THICK / 2;
  return (
    <g className="gate" data-prio={priority} data-done={done || undefined}>
      {down ? (
        <>
          <Pole x={ax} y={ay - off} along />
          <Pole x={bx} y={by - off} along />
        </>
      ) : (
        <>
          <Pole x={ax - off} y={ay} along={false} />
          <Pole x={bx - off} y={by} along={false} />
        </>
      )}
    </g>
  );
}

/** The kayak at today's place on the line, pointing downstream. */
export function Boat({ geo, along }: { geo: RiverGeometry; along: number }) {
  const [x, y] = geo.point(along, geo.centerAt(along));
  const [x2, y2] = geo.point(along + 6, geo.centerAt(along + 6));
  const angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI - 90; // the shape points down
  return (
    <g className="boat" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`}>
      <circle className="boat__ring" r="13" />
      <path className="boat__hull" d="M0 -14c3.200 4 4.600 8.800 4.600 14S3.200 10 0 14c-3.200-4-4.600-8.800-4.600-14S-3.200-10 0-14Z" />
      <ellipse className="boat__pit" cx="0" cy="0.500" rx="2" ry="3.300" />
    </g>
  );
}
