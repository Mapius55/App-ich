// Adduktoren / Leiste, batch 3: side lunge, cossack squats, standing straddle, wall straddle, happy baby, kneeling groin.
import { turnFrame, armDownL, armDownR, armHipL, armHipR, BASES, flat, flow, hold, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Frame, Pose } from "../../figure/pose.ts";

/** Spine frame tipped forward: a = 180 upright, 90 horizontal, 0 hanging down. */
const tip = (a: number): Frame => ({ up: sag(a), fwd: [0, -Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)] });

/** Both feet planted at x = ±half, pelvis shifted by px, at height y. `bendR`/`bendL` = where the knees point. */
const wide = (half: number, px: number, y: number, rest: Partial<Pose>, toe = 0, bend = 0.2): Pose => ({
  pelvis: UPRIGHT,
  legL: { ankle: { floor: [half, 0] }, bend: [bend, 0, 1], foot: flat(toe) },
  legR: { ankle: { floor: [-half, 0] }, bend: [-bend, 0, 1], foot: flat(-toe) },
  armL: armDownL,
  armR: armDownR,
  at: [px, 0],
  y,
  ...rest,
});

// --- side lunge: sit back over the right leg, the left leg stays long ---
const lungeStart = wide(0.45, 0, 0.84, { armL: armHipL, armR: armHipR });
const lungeEnd = wide(0.45, -0.25, 0.69, {
  pelvis: tip(150),
  chest: { up: [-0.3, 0.8, 0.5], fwd: [0.1, -0.5, 0.85] },
  head: { up: [0, 0.95, 0.3], fwd: [0, -0.3, 0.95] },
  legR: { ankle: { floor: [-0.45, 0] }, bend: [-0.1, 0.15, 1], foot: flat(0) },
  armL: { wrist: { at: "hipL", offset: [0.1, -0.02, 0.14] }, bend: [0.6, -0.3, -0.6] },
  armR: { wrist: { at: "kneeR", offset: [-0.03, 0.1, -0.2] }, bend: [-0.6, -0.4, -0.6] },
});

// --- cossack squat: hips travel from one foot over to the other ---
const HALF = 0.6;
const cossack = (side: -1 | 0 | 1, deep: number, lean: number, hands: Partial<Pose>): Pose => {
  // side = -1: squat over the right foot (x = -HALF); +1: over the left foot
  const y = side === 0 ? 0.62 : 0.45 + (1 - deep) * 0.1;
  const px = side * 0.275;
  const chest = tip(180 - (side === 0 ? lean * 0.3 : lean));
  const base = wide(HALF, px, y, { pelvis: chest, chest, ...hands }, 20, 0.3);
  if (side === 0) return base;
  const bent = side === -1 ? "legR" : "legL";
  const straight = side === -1 ? "legL" : "legR";
  const sgn = side === -1 ? 1 : -1; // x direction of the straight foot
  return {
    ...base,
    [bent]: { ankle: { floor: [side * HALF, 0] }, bend: [side * 0.4, 0.1, 1], foot: flat(-side * 20) },
    [straight]: { ankle: { floor: [sgn * HALF, 0] }, bend: [sgn * 0.1, 0, 1], foot: flat(sgn * 20), point: -35 },
  };
};
const armsFwd: Partial<Pose> = { armL: { upper: [0.08, 0.05, 1], fore: [0.04, 0.08, 1] }, armR: { upper: [-0.08, 0.05, 1], fore: [-0.04, 0.08, 1] } };
const cossackFree = (s: -1 | 0 | 1) => cossack(s, 1, 30, armsFwd);

// the paddle stands upright 40 cm in front; hands slide down it in the squat
const paddleHands = (hi: number, lo: number): Partial<Pose> => ({
  armL: { wrist: [0.05, hi, 0.34], bend: [0.6, -0.5, -0.3] },
  armR: { wrist: [-0.05, lo, 0.34], bend: [-0.6, -0.5, -0.3] },
});
const cossackPaddle = (s: -1 | 0 | 1) => cossack(s, 0.8, 15, s === 0 ? paddleHands(1.2, 1.05) : paddleHands(0.72, 0.6));

// --- standing straddle, folded forward ---
const straddleStart = wide(0.575, 0, 0.79, { armL: armHipL, armR: armHipR }, 0, 0.05);
const straddleFold = wide(
  0.575,
  0,
  0.77,
  {
    pelvis: tip(100),
    chest: tip(30),
    head: tip(15),
    armL: { wrist: { under: "shoulderL" }, bend: [0.4, 0, -1] },
    armR: { wrist: { under: "shoulderR" }, bend: [-0.4, 0, -1] },
  },
  0,
  0.05,
);

const stuhl = { type: "box", at: [0, 0.78], size: [0.46, 0.45, 0.44] } as const;
const chairFold: Pose = wide(
  0.55,
  0,
  0.77,
  {
    pelvis: tip(95),
    chest: tip(90),
    head: tip(75),
    armL: { wrist: { floor: [0.18, 0.7] }, bend: [0.3, 0.4, 0] },
    armR: { wrist: { floor: [-0.18, 0.7] }, bend: [-0.3, 0.4, 0] },
    at: [0, -0.1],
  },
  0,
  0.05,
);
const chairStart: Pose = wide(0.55, 0, 0.83, {}, 0, 0.05);

// folded with rotation: open = -1 right, +1 left, 0 = both hands down
const twist = (open: -1 | 0 | 1): Pose => {
    const tp = (open * 20 * Math.PI) / 180;
  const pel: Frame = { up: sag(100), fwd: [Math.sin(tp) * 0.9, -Math.cos(tp), -0.17] };
  const flatBack: Frame = turnFrame(tip(38), sag(38), open * 72);
    const up = (s: 1 | -1) => ({ upper: [s * 0.2, 0.98, 0.0] as const, fore: [s * 0.2, 0.98, 0.0] as const });
  return wide(
    0.575,
    0,
    0.78,
    {
      pelvis: pel,
      chest: flatBack,
      head: open === 0 ? tip(80) : { up: flatBack.up, fwd: [open * 0.8, -0.2, 0.2] },
      armL: open === 1 ? up(1) : { wrist: { under: "shoulderL" }, bend: [0.4, 0, -1] },
      armR: open === -1 ? up(-1) : { wrist: { under: "shoulderR" }, bend: [-0.4, 0, -1] },
    },
    0,
    0.05,
  );
};

// --- wall straddle: lying on the back, buttocks near the wall (z = 0.2) ---
const wall = { type: "wall", axis: "z", at: 0.2, faces: -1 } as const;
const wallLegs = (spread: number): Partial<Pose> => {
void wallLegs;
  const z = 0.19;
  return {
    legL: { thigh: [spread, 1 - spread * 0.3, z], shank: [spread, 1 - spread * 0.3, z] },
    legR: { thigh: [-spread, 1 - spread * 0.3, z], shank: [-spread, 1 - spread * 0.3, z] },
  };
};
const onWall = (spread: number, armSpread: number): Pose => ({
  pelvis: { up: [0, 0, -1], fwd: [0, 1, 0] },
  head: { up: [0, 0.15, -1], fwd: [0, 1, 0.15] },
  legL: { thigh: [spread, 1, 0.19], shank: [spread, 1, 0.19] },
  legR: { thigh: [-spread, 1, 0.19], shank: [-spread, 1, 0.19] },
  armL: { upper: [armSpread, -0.1, 1], fore: [armSpread * 0.5, -0.05, 1] },
  armR: { upper: [-armSpread, -0.1, 1], fore: [-armSpread * 0.5, -0.05, 1] },
});

// --- happy baby ---
const knees: Pose = {
  pelvis: BASES.supine.pelvis,
  head: { up: [0, 0.15, -1], fwd: [0, 1, 0.15] },
  legL: { thigh: [0.2, 0.55, -0.8], shank: [0, -0.25, 1] },
  legR: { thigh: [-0.2, 0.55, -0.8], shank: [0, -0.25, 1] },
  armL: { wrist: { at: "kneeL", offset: [0.05, 0.07, 0] }, bend: [0.5, -0.3, 0.2] },
  armR: { wrist: { at: "kneeR", offset: [-0.05, 0.07, 0] }, bend: [-0.5, -0.3, 0.2] },
};
const babyLegL = { thigh: [0.7, 0.35, -0.5], shank: [0.02, 1, -0.3] } as const;
const babyLegR = { thigh: [-0.7, 0.35, -0.5], shank: [-0.02, 1, -0.3] } as const;
const happyBaby: Pose = withPose(knees, {
  legL: babyLegL,
  legR: babyLegR,
  armL: { wrist: { at: "ankleL", offset: [0.05, -0.09, 0] }, bend: [0.6, -0.2, 0] },
  armR: { wrist: { at: "ankleR", offset: [-0.05, -0.09, 0] }, bend: [-0.6, -0.2, 0] },
});
const lying: Pose = withPose(BASES.supine, { head: { up: [0, 0.15, -1], fwd: [0, 1, 0.15] } });
const halfBaby: Pose = withPose(lying, {
  legL: babyLegL,
  armL: { wrist: { at: "ankleL", offset: [0.05, -0.09, 0] }, bend: [0.6, -0.2, 0] },
});

// --- kneeling groin stretch: left knee down, right foot out to the right ---
const kneelSide = (shift: number): Pose => ({
  pelvis: shift ? { up: [0, 1, -0.1], fwd: [0, 0.1, 1] } : UPRIGHT,
  chest: UPRIGHT,
  legL: { thigh: [shift * 2.2, -1, -shift * 0.6], shank: [0, -0.03, -1], point: 68 },
  legR: { ankle: { floor: [-0.7, 0] }, bend: [-1, 0.1, 0.1], foot: flat(-90) },
  armL: armHipL,
  armR: armHipR,
  anchor: "kneeL",
});

export const anims: AnimSet = {
  "ad-seitlicher-ausfallschritt": {
    ...hold(lungeStart, lungeEnd),
    camera: { az: 25, el: 10 },
    spots: ["innerThighL", "groinL"],
  },
  "ad-kosakenhocke": {
    ...flow(8, [cossackFree(-1), cossackFree(0), cossackFree(1), cossackFree(0)], 0),
    camera: { az: 12, el: 10 },
    spots: ["innerThighL", "innerThighR"],
  },
  "ad-kosakenhocke-paddel": {
    ...flow(8, [cossackPaddle(-1), cossackPaddle(0), cossackPaddle(1), cossackPaddle(0)], 0),
    camera: { az: 12, el: 10 },
    spots: ["innerThighL", "innerThighR"],
    props: [{ type: "stick", a: [0, 0, 0.4], b: [0, 1.3, 0.4], extend: 0.0, paddle: true }],
  },
  "ad-graetsche-stand": {
    ...hold(straddleStart, straddleFold),
    camera: { az: 35, el: 10 },
    spots: ["innerThighL", "innerThighR", "hamstringL"],
  },
  "ad-graetsche-stand-stuhl": {
    ...hold(chairStart, chairFold),
    camera: { az: 50, el: 10 },
    spots: ["innerThighL", "innerThighR"],
    props: [stuhl],
  },
  "ad-graetsche-stand-rotation": {
    ...flow(8, [twist(0), twist(1), twist(0), twist(-1)], 1),
    camera: { az: 10, el: 14 },
    spots: ["midBack", "innerThighL", "innerThighR"],
  },
  "ad-wandgraetsche": {
    ...hold(onWall(0.03, 0.5), onWall(0.74, 0.5)),
    camera: { az: 180, el: 35 },
    spots: ["innerThighL", "innerThighR"],
    props: [wall],
  },
  "ad-wandgraetsche-aktiv": {
    ...flow(8, [onWall(0.03, 0.2), onWall(0.74, 0.2)], 1),
    camera: { az: 180, el: 35 },
    spots: ["innerThighL", "innerThighR"],
    props: [wall],
  },
  "ad-happy-baby": {
    ...hold(knees, happyBaby),
    camera: { az: 25, el: 25 },
    spots: ["innerThighL", "innerThighR", "gluteL"],
  },
  "ad-happy-baby-einbeinig": {
    ...hold(lying, halfBaby),
    camera: { az: 35, el: 25 },
    spots: ["innerThighL", "gluteL"],
  },
  "ad-kniestand-leiste": {
    ...hold(kneelSide(0), kneelSide(0.08)),
    camera: { az: 10, el: 10 },
    spots: ["groinL", "innerThighL"],
  },
  "ad-kniestand-leiste-dynamisch": {
    ...flow(5, [kneelSide(0), kneelSide(0.08)], 1),
    camera: { az: 10, el: 10 },
    spots: ["groinL", "innerThighL"],
  },
};
