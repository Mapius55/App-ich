// The body as round shapes: every part is the hull of a few spheres that sit on the skeleton.
import type { Lr, SpotName } from "./pose.ts";
import type { Skeleton } from "./solve.ts";
import { add, cross, dot, madd, mul, norm, perp, sub, type Vec } from "./vec.ts";

export interface Sphere {
  c: Vec;
  r: number;
}

export type Part = "skin" | "top" | "shorts" | "hair";

export interface Blob {
  id: string;
  part: Part;
  s: Sphere[];
  /** the 3D drawing leaves out the last sphere, so the part ends in a clean round edge (a hem) */
  open?: boolean;
}

export type Limb = "legL" | "legR" | "armL" | "armR";

const sp = (c: Vec, r: number): Sphere => ({ c, r });

/** All body parts of a solved skeleton. `skip` leaves limbs out (used while they are not solved yet). `breath` 0..1 widens the ribs a little. */
export function bodyBlobs(sk: Skeleton, breath = 0, skip?: Partial<Record<Limb, boolean>>): Blob[] {
  const P = sk.p;
  const pb = sk.pelvisB;
  const cb = sk.chestB;
  const hb = sk.headB;
  const midLeft = norm(add(pb.left, cb.left), pb.left);
  const S = madd(P.chest, cb.up, 0.13);
  const out: Blob[] = [];
  const ribs = 0.1 * (1 + 0.035 * breath);

  out.push({ id: "pelvis", part: "shorts", s: [sp(P.hipL, 0.09), sp(P.hipR, 0.09), sp(madd(P.waist, pb.left, 0.055), 0.088), sp(madd(P.waist, pb.left, -0.055), 0.088)] });
  out.push({
    id: "belly",
    part: "top",
    s: [sp(madd(P.waist, midLeft, 0.058), 0.085), sp(madd(P.waist, midLeft, -0.058), 0.085), sp(madd(P.chest, cb.left, 0.07), 0.097), sp(madd(P.chest, cb.left, -0.07), 0.097)],
  });
  out.push({
    id: "ribs",
    part: "top",
    s: [sp(madd(P.chest, cb.left, 0.075), ribs), sp(madd(P.chest, cb.left, -0.075), ribs), sp(madd(S, cb.left, 0.135), 0.074), sp(madd(S, cb.left, -0.135), 0.074), sp(add(add(madd(S, cb.left, 0.075), mul(cb.fwd, 0.045)), mul(cb.up, -0.06)), 0.072), sp(add(add(madd(S, cb.left, -0.075), mul(cb.fwd, 0.045)), mul(cb.up, -0.06)), 0.072)],
  });
  out.push({ id: "neck", part: "skin", s: [sp(madd(S, cb.up, 0.03), 0.045), sp(madd(P.head, hb.up, -0.06), 0.042)] });
  out.push({
    id: "head",
    part: "skin",
    s: [sp(P.head, 0.1), sp(add(madd(P.head, hb.up, -0.05), mul(hb.fwd, 0.03)), 0.074), sp(add(madd(P.head, hb.fwd, 0.097), mul(hb.up, -0.012)), 0.017)],
  });
  // the muscles of the trunk: glutes (shorts), lats and the lower chest (shirt), the shoulder blades
  for (const sg of [1, -1]) {
    const hip = sg === 1 ? P.hipL : P.hipR;
    out.push({ id: `glute${sg}`, part: "shorts", s: [sp(add(add(madd(hip, pb.fwd, -0.055), mul(pb.up, 0.03)), mul(pb.left, 0.012 * sg)), 0.082), sp(add(madd(hip, pb.fwd, -0.05), mul(pb.up, -0.045)), 0.07)] });
    out.push({ id: `lat${sg}`, part: "top", s: [sp(add(add(madd(P.chest, cb.left, 0.115 * sg), mul(cb.fwd, -0.035)), mul(cb.up, 0.06)), 0.07), sp(add(add(madd(P.waist, midLeft, 0.09 * sg), mul(cb.fwd, -0.02)), mul(pb.up, 0.05)), 0.06)] });
    out.push({ id: `blade${sg}`, part: "top", s: [sp(add(add(madd(S, cb.left, 0.085 * sg), mul(cb.fwd, -0.06)), mul(cb.up, -0.07)), 0.06)] });
    out.push({ id: `oblique${sg}`, part: "top", s: [sp(add(madd(P.waist, midLeft, 0.085 * sg), mul(pb.up, 0.02)), 0.07)] });
  }

  // ears, and the slope from the neck to the shoulders (trapezius) under the shirt
  for (const sg of [1, -1]) {
    out.push({ id: `ear${sg}`, part: "skin", s: [sp(add(madd(P.head, hb.left, 0.093 * sg), mul(hb.fwd, -0.012)), 0.022), sp(add(add(madd(P.head, hb.left, 0.09 * sg), mul(hb.fwd, -0.018)), mul(hb.up, -0.025)), 0.017)] });
    out.push({ id: `trap${sg}`, part: "top", s: [sp(add(madd(S, cb.left, 0.06 * sg), mul(cb.up, 0.035)), 0.048), sp(add(madd(S, cb.left, 0.13 * sg), mul(cb.up, 0.005)), 0.05)] });
  }
  out.push({ id: "hair", part: "hair", s: [sp(add(madd(P.head, hb.up, 0.028), mul(hb.fwd, -0.02)), 0.094)] });

  for (const side of ["L", "R"] as Lr[]) {
    if (!skip?.[`leg${side}`]) {
      const leg = sk.leg[side];
      const hip = P[`hip${side}`];
      const knee = P[`knee${side}`];
      const ankle = P[`ankle${side}`];
      const mid = madd(hip, leg.thigh, 0.2);
      // the leg of the shorts ends in a straight hem a little wider than the thigh below it
      out.push({ id: `thighUp${side}`, part: "shorts", s: [sp(hip, 0.09), sp(mid, 0.089)], open: true });
      out.push({ id: `thighLow${side}`, part: "skin", s: [sp(mid, 0.08), sp(madd(knee, leg.thigh, -0.08), 0.066), sp(knee, 0.054)] });
      const sgn = side === "L" ? 1 : -1;
      const outer = mul(cross(leg.thighFront, leg.thigh), sgn);
      // the thigh as muscles: the front (quadriceps), the outer side, the back (hamstrings), the inner side (adductors)
      out.push({ id: `quad${side}`, part: "skin", s: [sp(add(madd(hip, leg.thigh, 0.27), mul(leg.thighFront, 0.026)), 0.07), sp(add(madd(hip, leg.thigh, 0.34), mul(leg.thighFront, 0.028)), 0.06)] });
      out.push({ id: `vastusLat${side}`, part: "skin", s: [sp(add(add(madd(hip, leg.thigh, 0.28), mul(outer, 0.028)), mul(leg.thighFront, 0.005)), 0.066), sp(add(madd(hip, leg.thigh, 0.36), mul(outer, 0.03)), 0.054)] });
      out.push({ id: `hams${side}`, part: "skin", s: [sp(add(madd(hip, leg.thigh, 0.27), mul(leg.thighFront, -0.026)), 0.068), sp(add(madd(hip, leg.thigh, 0.36), mul(leg.thighFront, -0.025)), 0.055)] });
      out.push({ id: `adductor${side}`, part: "shorts", s: [sp(add(madd(hip, leg.thigh, 0.1), mul(outer, -0.035)), 0.07)] });
      out.push({ id: `tibialis${side}`, part: "skin", s: [sp(add(add(madd(knee, leg.shank, 0.12), mul(leg.shinFront, 0.01)), mul(outer, 0.014)), 0.04), sp(add(madd(knee, leg.shank, 0.26), mul(leg.shinFront, 0.004)), 0.032)] });
      // kneecap, the inner bulge above the knee (vastus medialis), the calf
      out.push({ id: `kneecap${side}`, part: "skin", s: [sp(madd(knee, norm(add(leg.thighFront, leg.shinFront), leg.shinFront), 0.036), 0.029)] });
      out.push({ id: `vmo${side}`, part: "skin", s: [sp(add(madd(knee, leg.thigh, -0.075), mul(outer, -0.03)), 0.042), sp(add(madd(knee, leg.thigh, -0.03), mul(outer, -0.022)), 0.034)] });
      out.push({ id: `calf${side}`, part: "skin", s: [sp(add(madd(knee, leg.shank, 0.1), mul(leg.shinFront, -0.03)), 0.056), sp(add(madd(knee, leg.shank, 0.2), mul(leg.shinFront, -0.02)), 0.045), sp(madd(ankle, leg.shinFront, -0.012), 0.03)] });
      out.push({ id: `shank${side}`, part: "skin", s: [sp(knee, 0.053), sp(madd(madd(knee, leg.shank, 0.11), leg.shinFront, -0.018), 0.062), sp(ankle, 0.037)] });
      out.push({
        id: `foot${side}`,
        part: "skin",
        s: [
          sp(add(madd(ankle, leg.foot, -0.03), mul(leg.footUp, -0.04)), 0.04),
          sp(add(madd(ankle, leg.foot, 0.115), mul(leg.footUp, -0.048)), 0.032),
          sp(add(madd(ankle, leg.foot, 0.168), mul(leg.footUp, -0.057)), 0.023),
        ],
      });
    }
    if (!skip?.[`arm${side}`]) {
      const arm = sk.arm[side];
      const sh = P[`shoulder${side}`];
      const el = P[`elbow${side}`];
      const wr = P[`wrist${side}`];
      out.push({ id: `sleeve${side}`, part: "top", s: [sp(sh, 0.064), sp(madd(sh, arm.upper, 0.09), 0.059)], open: true });
      out.push({ id: `upperArm${side}`, part: "skin", s: [sp(madd(sh, arm.upper, 0.1), 0.05), sp(madd(sh, arm.upper, 0.19), 0.045), sp(el, 0.038)] });
      out.push({ id: `forearm${side}`, part: "skin", s: [sp(el, 0.038), sp(madd(el, arm.fore, 0.07), 0.042), sp(wr, 0.028)] });
      // biceps and the forearm muscle near the elbow, the thumb
      out.push({ id: `biceps${side}`, part: "skin", s: [sp(add(madd(sh, arm.upper, 0.15), mul(perp(cb.fwd, arm.upper, cb.fwd), 0.016)), 0.046), sp(add(madd(sh, arm.upper, 0.23), mul(perp(cb.fwd, arm.upper, cb.fwd), 0.012)), 0.038)] });
      out.push({ id: `thumb${side}`, part: "skin", s: [sp(add(madd(wr, arm.hand, 0.03), mul(perp(cb.fwd, arm.hand, cb.fwd), 0.016)), 0.014), sp(add(madd(wr, arm.hand, 0.065), mul(perp(cb.fwd, arm.hand, cb.fwd), 0.022)), 0.011)] });
      out.push({ id: `hand${side}`, part: "skin", s: [sp(wr, 0.03), sp(madd(wr, arm.hand, 0.08), 0.038), sp(madd(wr, arm.hand, 0.145), 0.028)] });
    }
  }
  restHands(out);
  return out;
}

/** the point of the segment a–b nearest to p, as the fraction along it */
function along(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  return l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
}

const ARM_PART = /^(sleeve|upperArm|biceps|forearm|hand|thumb)/;

/**
 * A hand that rests on the body (on the hip, the thigh, a knee) is lifted out of it, so the palm lies on the surface
 * instead of sinking in. Only the hand, the thumb and the wrist move, and never more than a few centimetres.
 */
function restHands(blobs: Blob[]): void {
  const solid = blobs.filter((b) => !ARM_PART.test(b.id) && b.part !== "hair");
  for (const side of ["L", "R"] as Lr[]) {
    const hand = blobs.find((b) => b.id === `hand${side}`);
    if (!hand) continue;
    const thumb = blobs.find((b) => b.id === `thumb${side}`);
    const fore = blobs.find((b) => b.id === `forearm${side}`);
    let total: Vec = [0, 0, 0];
    for (let round = 0; round < 3; round++) {
      let best: Vec | null = null;
      let bestLen = 0;
      for (const h of hand.s) {
        for (const b of solid) {
          for (let i = 0; i < b.s.length; i++) {
            for (let j = i; j < b.s.length; j++) {
              if (j !== i && j !== i + 1 && b.s.length <= 3) continue;
              const A = b.s[i];
              const B = b.s[j];
              const t = j === i ? 0 : along(h.c, A.c, B.c);
              const q = madd(A.c, sub(B.c, A.c), t);
              const r = A.r + (B.r - A.r) * t;
              const d = sub(h.c, q);
              const dist = Math.hypot(d[0], d[1], d[2]);
              // the palm may touch and press in a little, the way a real hand does
              const depth = r + h.r * 0.55 - dist;
              if (depth > bestLen && dist > 1e-6) {
                bestLen = depth;
                best = mul(d, depth / dist);
              }
            }
          }
        }
      }
      if (!best) break;
      const next = add(total, best);
      const len = Math.hypot(next[0], next[1], next[2]);
      const shift = len > 0.05 ? mul(next, 0.05 / len) : next;
      const step = sub(shift, total);
      total = shift;
      for (const h of hand.s) h.c = add(h.c, step);
      if (thumb) for (const q of thumb.s) q.c = add(q.c, step);
      if (fore) {
        const last = fore.s[fore.s.length - 1];
        last.c = add(last.c, step);
      }
      if (len > 0.05) break;
    }
  }
}

/** Where a "feel it here" glow sits: a point on the surface and its size. */
export function spotAt(sk: Skeleton, name: SpotName): Sphere {
  const P = sk.p;
  const pb = sk.pelvisB;
  const cb = sk.chestB;
  const S = madd(P.chest, cb.up, 0.13);
  switch (name) {
    case "lowBack":
      return sp(madd(P.waist, pb.fwd, -0.085), 0.1);
    case "midBack":
      return sp(madd(P.chest, cb.fwd, -0.095), 0.11);
    case "upperBack":
      return sp(madd(S, cb.fwd, -0.08), 0.1);
    case "belly":
      return sp(add(madd(P.waist, pb.fwd, 0.085), mul(pb.up, 0.04)), 0.1);
    case "neckBack":
      return sp(add(madd(P.neck, cb.fwd, -0.04), mul(cb.up, 0.04)), 0.05);
    case "neckFront":
      return sp(add(madd(P.neck, cb.fwd, 0.04), mul(cb.up, 0.03)), 0.045);
  }
  const side = name.slice(-1) as Lr;
  const base = name.slice(0, -1);
  const sgn = side === "L" ? 1 : -1;
  const leg = sk.leg[side];
  const arm = sk.arm[side];
  const hip = P[`hip${side}`];
  const knee = P[`knee${side}`];
  const ankle = P[`ankle${side}`];
  const sh = P[`shoulder${side}`];
  const lat = mul(pb.left, sgn);
  const clat = mul(cb.left, sgn);
  const midLeft = mul(norm(add(pb.left, cb.left), pb.left), sgn);
  const t = leg.thigh;
  const tf = leg.thighFront;
  const outer = mul(cross(tf, t), sgn);
  switch (base) {
    case "hipSide":
      return sp(add(madd(hip, lat, 0.08), mul(pb.up, 0.02)), 0.09);
    case "hipFront":
      return sp(madd(hip, norm(add(pb.fwd, tf), pb.fwd), 0.075), 0.08);
    case "glute":
      return sp(add(madd(hip, pb.fwd, -0.085), mul(pb.up, -0.01)), 0.1);
    case "groin":
      return sp(add(madd(hip, t, 0.12), mul(outer, -0.065)), 0.075);
    case "innerThigh":
      return sp(add(madd(hip, t, 0.24), mul(outer, -0.06)), 0.085);
    case "outerThigh":
      return sp(add(madd(hip, t, 0.24), mul(outer, 0.065)), 0.09);
    case "quad":
      return sp(add(madd(hip, t, 0.22), mul(tf, 0.07)), 0.09);
    case "hamstring":
      return sp(add(madd(hip, t, 0.24), mul(tf, -0.07)), 0.095);
    case "kneeBack":
      return sp(madd(knee, norm(add(tf, leg.shinFront), tf), -0.05), 0.06);
    case "calf":
      return sp(add(madd(knee, leg.shank, 0.14), mul(leg.shinFront, -0.05)), 0.075);
    case "shin":
      return sp(add(madd(knee, leg.shank, 0.2), mul(leg.shinFront, 0.045)), 0.065);
    case "ankle":
      return sp(ankle, 0.06);
    case "foot":
      return sp(madd(ankle, leg.foot, 0.1), 0.06);
    case "flank":
      return sp(add(madd(P.waist, midLeft, 0.105), mul(pb.up, 0.035)), 0.09);
    case "lat":
      return sp(add(madd(P.chest, clat, 0.115), mul(cb.fwd, -0.03)), 0.1);
    case "chest":
      return sp(add(add(madd(S, clat, 0.09), mul(cb.fwd, 0.085)), mul(cb.up, -0.07)), 0.08);
    case "shoulder":
      return sp(add(madd(sh, clat, 0.03), mul(cb.fwd, 0.03)), 0.075);
    case "shoulderBack":
      return sp(madd(sh, cb.fwd, -0.05), 0.075);
    case "triceps":
    case "biceps":
      return sp(madd(sh, arm.upper, 0.16), 0.07);
    case "forearm":
      return sp(madd(P[`elbow${side}`], arm.fore, 0.12), 0.06);
    case "wrist":
      return sp(P[`wrist${side}`], 0.05);
    case "neckSide":
      return sp(add(madd(P.neck, clat, 0.045), mul(cb.up, 0.035)), 0.05);
  }
  return sp(P.pelvis, 0.08);
}

/** The direction a muscle runs at a spot and its half length (metres), so it can be drawn as a muscle, not a dot. */
export function spotAxis(sk: Skeleton, name: SpotName): { axis: Vec; half: number } | null {
  const pb = sk.pelvisB;
  const cb = sk.chestB;
  switch (name) {
    case "lowBack":
    case "belly":
      return { axis: pb.up, half: 0.07 };
    case "midBack":
    case "upperBack":
      return { axis: cb.up, half: 0.08 };
    case "neckBack":
    case "neckFront":
      return { axis: cb.up, half: 0.03 };
  }
  const side = name.slice(-1) as Lr;
  const base = name.slice(0, -1);
  const leg = sk.leg[side];
  const arm = sk.arm[side];
  switch (base) {
    case "quad":
    case "hamstring":
    case "innerThigh":
    case "outerThigh":
      return { axis: leg.thigh, half: 0.13 };
    case "groin":
      return { axis: leg.thigh, half: 0.06 };
    case "hipFront":
      return { axis: norm(add(leg.thigh, mul(pb.up, -1)), leg.thigh), half: 0.05 };
    case "calf":
    case "shin":
      return { axis: leg.shank, half: 0.1 };
    case "triceps":
    case "biceps":
      return { axis: arm.upper, half: 0.09 };
    case "forearm":
      return { axis: arm.fore, half: 0.08 };
    case "flank":
    case "hipSide":
      return { axis: pb.up, half: 0.07 };
    case "lat":
      return { axis: cb.up, half: 0.1 };
    case "chest":
      return { axis: cb.left, half: 0.06 };
    case "glute":
      return { axis: pb.up, half: 0.05 };
    case "neckSide":
      return { axis: cb.up, half: 0.035 };
  }
  return null;
}
