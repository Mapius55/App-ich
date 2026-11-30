// Gesäss / Rotation, part b2: 90/90 family, shin box, windshield wipers, internal rotation lying.
import { BASES, flat, flow, hold, hold3, UP, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// --- mirror a whole pose left <-> right (x negated, L/R names swapped) ---
const swapName = (s: string): string => s.replace(/L$/, "\u0000").replace(/R$/, "L").replace(/\u0000$/, "R");
const mirrorAny = (v: unknown, key = ""): unknown => {
  if (Array.isArray(v)) return v.map((n, i) => (i === 0 && typeof n === "number" ? -n : n));
  if (typeof v === "string") return key === "anchor" || key === "under" || key === "at" ? swapName(v) : v;
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      const nk = k === "legL" ? "legR" : k === "legR" ? "legL" : k === "armL" ? "armR" : k === "armR" ? "armL" : k;
      out[nk] = mirrorAny(val, k);
    }
    return out;
  }
  return v;
};
const mirror = (p: Pose): Pose => mirrorAny(p) as Pose;

// --- 90/90 with the LEFT leg in front ---
const front = BASES.sit9090;
const frontLean = (deg: number, hands: Pose["armL"] extends infer _ ? [number, number][] : never): Pose => {
  const s = Math.sin((deg * Math.PI) / 180), c = Math.cos((deg * Math.PI) / 180);
  return withPose(front, {
    pelvis: { up: [0, 0.98, 0.2 * s], fwd: [0, -0.2 * s, 0.98] },
    chest: { up: [0, c, s], fwd: [0, -s, c] },
    armL: { wrist: { floor: hands[0] }, bend: [0.7, 0, -0.6] },
    armR: { wrist: { floor: hands[1] }, bend: [-0.7, 0, -0.6] },
  });
};
// RIGHT leg in front, LEFT leg behind
const back = mirror(front);

const v9090Start = withPose(front, { armL: { wrist: { floor: [0.3, 0.12] }, bend: [0.7, 0, -0.6] }, armR: { wrist: { floor: [-0.22, 0.2] }, bend: [-0.7, 0, -0.6] } });
const v9090End = frontLean(40, [[0.3, 0.5], [-0.05, 0.5]]);

const backStart = withPose(back, { armL: { wrist: { floor: [0.27, -0.06] }, bend: [0.4, 0, -1] }, armR: { wrist: { floor: [-0.27, -0.06] }, bend: [-0.4, 0, -1] } });
const backTurned = withPose(back, {
  pelvis: { up: UP, fwd: flat(25) },
  chest: { up: [0.3, 0.95, 0], fwd: flat(80) },
  armL: { wrist: { floor: [0.4, -0.12] }, bend: [0, 0, -1] },
  armR: { wrist: { floor: [0.4, 0.25] }, bend: [0, 0, 1] },
});

// lift-off
const liftBackLow = withPose(back, {
  pelvis: { up: [0, 0.98, 0.2], fwd: [0, -0.2, 0.98] },
  chest: { up: [0, 0.97, 0.24], fwd: [0, -0.24, 0.97] },
  armL: { wrist: { floor: [-0.05, 0.3] }, bend: [0.5, 0, -0.6] },
  armR: { wrist: { floor: [-0.5, 0.3] }, bend: [-0.7, 0, -0.6] },
});
const liftBackHigh = withPose(liftBackLow, { legL: { thigh: [1, -0.08, 0.12], shank: [0.1, 0.3, -1], point: 60 } });

const liftFrontLow = frontLean(20, [[0.3, 0.4], [-0.05, 0.4]]);
const liftFrontHigh = withPose(liftFrontLow, { legL: { thigh: [0.38, -0.08, 1], shank: [-1, 0.2, 0.08], point: 45 } });

// --- 90/90 switch (both sides) ---
const centreLegs = {
  legL: { ankle: { floor: [0.35, 0.42] as [number, number] }, bend: [0.1, 1, 0] as [number, number, number] },
  legR: { ankle: { floor: [-0.35, 0.42] as [number, number] }, bend: [-0.1, 1, 0] as [number, number, number] },
};
const switchCentre: Pose = {
  pelvis: { up: [0, 0.98, -0.17], fwd: [0, 0.17, 0.98] },
  chest: { up: [0, 0.99, -0.12], fwd: [0, 0.12, 0.99] },
  ...centreLegs,
  armL: { wrist: { floor: [0.28, -0.3] }, bend: [0.4, 0, -1] },
  armR: { wrist: { floor: [-0.28, -0.3] }, bend: [-0.4, 0, -1] },
};
const switchLeft: Pose = withPose(front, {
  chest: { up: UP, fwd: flat(30) },
  armL: { wrist: { floor: [0.3, -0.2] }, bend: [0.4, 0, -1] },
  armR: { wrist: { floor: [-0.25, -0.2] }, bend: [-0.4, 0, -1] },
});
const switchRight = mirror(switchLeft);

const freeArms = { armL: { space: "body" as const, upper: [0.12, 0, 1] as [number, number, number], fore: [-0.08, 0, 1] as [number, number, number] }, armR: { space: "body" as const, upper: [-0.12, 0, 1] as [number, number, number], fore: [0.08, 0, 1] as [number, number, number] } };
const freeCentre = withPose(switchCentre, { pelvis: { up: [0, 0.99, -0.12], fwd: [0, 0.12, 0.99] }, chest: { up: [0, 1, -0.1], fwd: [0, 0.1, 1] }, ...freeArms });
const freeLeft = withPose(front, { chest: { up: UP, fwd: flat(30) }, ...freeArms });
const freeRight = mirror(freeLeft);

// --- shin box get up ---
const clasp = {
  armL: { wrist: { at: "chest" as const, offset: [0.04, -0.02, 0.17] as [number, number, number] }, bend: [0.7, -0.6, 0] as [number, number, number] },
  armR: { wrist: { at: "chest" as const, offset: [-0.04, -0.02, 0.17] as [number, number, number] }, bend: [-0.7, -0.6, 0] as [number, number, number] },
};
const shinSit = withPose(front, { ...clasp, anchor: "kneeL", at: [0.25, 0.43] });
const shinTall: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: [0.02, -1, 0], shank: [-1, -0.02, 0.08], point: 45 },
  legR: { thigh: [-0.45, -1, 0], shank: [0.1, -0.02, -1], point: 60 },
  ...clasp,
  anchor: "kneeL",
  at: [0.25, 0.43],
};

// --- windshield wipers, supine ---
const wipe = (lk: [number, number, number], rk: [number, number, number], pelvis = BASES.supineHook.pelvis): Pose => ({
  pelvis,
  legL: { ankle: { floor: [0.33, 0.55] }, bend: lk },
  legR: { ankle: { floor: [-0.33, 0.55] }, bend: rk },
  armL: { upper: [0.7, -0.1, 0.7], fore: [0.3, 0, 1] },
  armR: { upper: [-0.7, -0.1, 0.7], fore: [-0.3, 0, 1] },
});
const wipeC = wipe([0.15, 1, 0], [-0.15, 1, 0]);
const wipeL = wipe([1, 0.9, 0], [1, 1.3, 0]);
const wipeR = mirror(wipeL);

// --- windshield wipers, prone ---
const proneW = (l: [number, number, number], r: [number, number, number]): Pose => withPose(BASES.prone, {
  legL: { thigh: [0.1, -0.03, -1], shank: l, point: 20 },
  legR: { thigh: [-0.1, -0.03, -1], shank: r, point: 20 },
});
const proneC = proneW([0, 1, 0], [0, 1, 0]);
const proneOut = proneW([0.62, 0.79, 0], [-0.62, 0.79, 0]);
const proneCross = proneW([-0.26, 0.97, -0.1], [0.26, 0.97, 0.1]);

// --- internal rotation, supine ---
const irStart = (x: number): Pose => ({
  pelvis: BASES.supineHook.pelvis,
  legL: { ankle: { floor: [x, 0.55] }, bend: [0.15, 1, 0] },
  legR: { ankle: { floor: [-x, 0.55] }, bend: [-0.15, 1, 0] },
  armL: { upper: [0.5, -0.1, 0.85], fore: [0.3, 0, 1] },
  armR: { upper: [-0.5, -0.1, 0.85], fore: [-0.3, 0, 1] },
});
const irBoth = withPose(irStart(0.4), { legL: { ankle: { floor: [0.4, 0.55] }, bend: [-1, 0.9, 0] }, legR: { ankle: { floor: [-0.4, 0.55] }, bend: [1, 0.9, 0] } });
const irOneStart = irStart(0.35);
const irOneDrop = withPose(irOneStart, { legL: { ankle: { floor: [0.35, 0.55] }, bend: [-1, 0.9, 0] } });
const irOneEnd = withPose(irOneDrop, { legR: { ankle: { at: "kneeL", offset: [0.07, 0.05, 0] }, bend: [-0.3, 1, 0.1] } });

export const anims: AnimSet = {
  "gr-90-90": { ...hold(v9090Start, v9090End), camera: { az: 60, el: 16 }, spots: ["gluteL", "outerThighL"] },
  "gr-90-90-hinten": { ...hold(backStart, backTurned), camera: { az: 45, el: 20 }, spots: ["hipSideL", "gluteL"] },
  "gr-90-90-liftoff-hinten": { ...flow(6, [liftBackLow, liftBackHigh], 1, 0), camera: { az: 50, el: 18 }, spots: ["hipSideL", "hipFrontL"] },
  "gr-90-90-liftoff-vorne": { ...flow(6, [liftFrontLow, liftFrontHigh], 1, 0), camera: { az: 50, el: 18 }, spots: ["gluteL"] },
  "gr-90-90-wechsel": { ...flow(8, [switchCentre, switchLeft, switchCentre, switchRight], 1), camera: { az: 35, el: 20 }, spots: ["gluteL", "gluteR", "hipSideL", "hipSideR"] },
  "gr-90-90-wechsel-frei": { ...flow(8, [freeCentre, freeLeft, freeCentre, freeRight], 1), camera: { az: 35, el: 20 }, spots: ["hipFrontL", "hipFrontR", "gluteL"] },
  "gr-shin-box-aufstehen": { ...flow(6, [shinSit, shinTall], 1, 0.3), camera: { az: 50, el: 16 }, spots: ["gluteL", "hipFrontR"] },
  "gr-scheibenwischer": { ...flow(6, [wipeC, wipeL, wipeC, wipeR], 1), camera: { az: 0, el: 30 }, spots: ["hipSideL", "hipSideR", "groinL", "groinR"] },
  "gr-scheibenwischer-bauchlage": { ...flow(6, [proneC, proneOut, proneCross, proneC], 1), camera: { az: 180, el: 28 }, spots: ["hipSideL", "hipSideR"] },
  "gr-innenrotation-rueckenlage": { ...hold(irStart(0.4), irBoth), camera: { az: 0, el: 30 }, spots: ["hipSideL", "hipSideR", "gluteL"] },
  "gr-innenrotation-rueckenlage-einseitig": { ...hold3(irOneStart, irOneDrop, irOneEnd), camera: { az: 0, el: 30 }, spots: ["hipSideL", "gluteL"] },
};
