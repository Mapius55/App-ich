// Glutes and hip rotation, part 1: the "figure 4" (on the back, knee to the opposite shoulder, at the wall, on a chair)
// and the pigeon (upright, folded forward, on a block, at a bench). See scripts/dehnen/POSEN.md.
import { BASES, dir, DOWN, hold, hold3, ON_BACK, sag, UPRIGHT } from "../../figure/bases.ts";
import type { AnimSet, Arm, Frame, Leg, Pose, Prop } from "../../figure/pose.ts";
import type { Vec } from "../../figure/vec.ts";

/** Pelvis or chest hinged `deg` degrees forward from upright (straight spine if both get the same). */
const hinge = (deg: number): Frame => ({ up: sag(180 - deg), fwd: sag(90 - deg) });

// ---------- on the back ----------

const headDown: Frame = { up: [0, 0.21, -1], fwd: [0, 1, 0.21] }; // the back of the head on the mat
const restL: Arm = { upper: [0.28, -0.1, 1], fore: [0.1, 0, 1] };
const restR: Arm = { upper: [-0.28, -0.1, 1], fore: [-0.1, 0, 1] };

/** Flat on the back (pelvis, shoulders and head on the mat); only the legs and arms differ. */
const onBack = (legL: Leg, legR: Leg, armL: Arm = restL, armR: Arm = restR): Pose => ({ pelvis: ON_BACK, head: headDown, legL, legR, armL, armR });

const longL: Leg = { thigh: [0.06, -0.03, 1], shank: [0, -0.04, 1] };
const longR: Leg = { thigh: [-0.06, -0.03, 1], shank: [0, -0.04, 1] };
const hookL: Leg = { thigh: [0.05, 0.72, 0.7], shank: [0, -0.8, 0.6], foot: [0, 0, 1] };
const hookR: Leg = { thigh: [-0.05, 0.72, 0.7], shank: [0, -0.8, 0.6], foot: [0, 0, 1] };

/** The left leg as a "4": its ankle lies on the front of the right thigh (`off` from the right knee), the left knee opens toward `bend`. */
const four = (off: Vec, bend: Vec): Leg => ({ ankle: { at: "kneeR", offset: off }, bend });

// figure 4: ankle on the thigh, then the right leg comes up and both hands clasp behind the right thigh
const fourPlaced = onBack(four([-0.02, 0.01, -0.13], [1, 0.3, -0.2]), hookR);
const fourPulled = onBack(
  four([-0.02, -0.11, -0.07], [1, 0.2, -0.3]),
  { thigh: [-0.02, 0.94, -0.34], shank: [0, 0.05, 1] }, // hip about 110°, shin level
  { wrist: { at: "hipR", offset: [0.09, 0.22, -0.02] }, bend: [1, 0.2, 0], hand: [-0.8, 0.1, 0.5] }, // through the gap between the legs
  { wrist: { at: "hipR", offset: [-0.1, 0.22, -0.02] }, bend: [-1, 0.1, 0], hand: [0.8, 0.1, 0.5] }, // round the outside
);

/** Left knee drawn in: the right hand on the outside of the knee, the left hand on the shin. */
const kneeIn = (thigh: Vec, shank: Vec): Pose => {
  const s = dir(shank[0], shank[1], shank[2]);
  return onBack(
    { thigh, shank },
    longR,
    { wrist: { at: "kneeL", offset: [0.18 * s[0] + 0.05, 0.18 * s[1] + 0.07, 0.18 * s[2] - 0.02] }, bend: [1, -0.2, 0.2], hand: s },
    { wrist: { at: "kneeL", offset: [0, 0.09, -0.04] }, bend: [-1, 0, 0.3], hand: [0.8, -0.4, 0.3] },
  );
};
const kneeToChest = kneeIn([0.02, 0.76, -0.65], [0, -0.1, 1]);
const kneeToShoulder = kneeIn([-0.42, 0.7, -0.57], [0.4, 0, 0.92]); // across the midline, toward the right shoulder

// at the wall: thighs vertical, shins level, soles on the wall
const WALL: Prop = { type: "wall", axis: "z", at: 0.5, faces: -1 };
const wallL: Leg = { thigh: [0.02, 1, 0], shank: [0, 0, 1], foot: [0, 1, 0] };
const wallR: Leg = { thigh: [-0.02, 1, 0], shank: [0, 0, 1], foot: [0, 1, 0] };
const fourAtWall = onBack(
  four([-0.02, -0.08, -0.1], [1, -0.1, 0.45]),
  wallR,
  { wrist: { at: "kneeL", offset: [-0.05, -0.03, -0.09] }, bend: [1, -0.3, 0], hand: [0.3, 0.3, 0.9] }, // presses the knee toward the wall
);

// ---------- on the chair ----------

const SEAT: Prop = { type: "box", at: [0, -0.1], size: [0.46, 0.43, 0.44] }; // sitting on its front half

/** Figure 4 on the chair; the torso hinges `lean` degrees forward from the hips. The hands stay on knee and ankle. */
const fourOnChair = (lean: number): Pose => ({
  pelvis: hinge(lean),
  legL: four([-0.01, 0.1, -0.09], [1, -0.1, 0.3]),
  legR: { thigh: [-0.02, -0.03, 1], shank: [0, -1, 0.04] },
  armL: { wrist: { at: "kneeL", offset: [0, 0.09, -0.03] }, bend: [0.8, 0, -0.6] },
  armR: { wrist: { at: "ankleL", offset: [0.04, 0.08, -0.02] }, bend: [-0.8, 0, -0.6] },
});

// ---------- pigeon ----------

type Torso = Pick<Pose, "pelvis" | "chest" | "head" | "armL" | "armR">;

/** Pigeon legs: left shin diagonal in front (foot before the right hip), right leg long behind. `h` = height of the hips; both knees stay on the mat. */
const pigeon = (h: number, torso: Torso): Pose => {
  const drop = (h - 0.056) / 0.44;
  const run = Math.sqrt(1 - drop * drop);
  return {
    ...torso,
    legL: { thigh: [0.3 * run, -drop, 0.95 * run], shank: [-0.8, -0.04, -0.6], point: 45 },
    legR: { thigh: [-0.05 * run, -drop, -run], shank: [0, -0.04, -1], point: 72 },
  };
};

const FLOOR = 0.105; // hips just above the mat
const chestUp: Frame = { up: [0, 1, 0.22], fwd: [0, -0.22, 1] };

const pigeonUp = pigeon(FLOOR, {
  pelvis: hinge(53),
  chest: chestUp,
  head: UPRIGHT,
  armL: { wrist: { floor: [0.32, 0.03] }, bend: [0.6, 0, -0.7] },
  armR: { wrist: { floor: [-0.32, -0.03] }, bend: [-0.6, 0, -0.7] },
});

// folded over the front shin: forearms on the mat, hands stacked, forehead on the hands
const pigeonFold = pigeon(FLOOR, {
  pelvis: hinge(60),
  chest: { up: [0, -0.12, 1], fwd: [0, -1, -0.12] },
  head: { up: [0, 0.1, 1], fwd: [0, -1, 0.1] },
  armL: { wrist: { floor: [0.07, 0.72] }, bend: [1, -0.3, 0.2], hand: [-1, 0, 0] },
  armR: { wrist: [-0.07, 0.095, 0.72], bend: [-1, -0.45, 0.2], hand: [1, 0, 0] },
});

const BLOCK: Prop = { type: "box", at: [0.1, -0.03], size: [0.2, 0.09, 0.18] }; // under the left sit bone
// higher hips: straight arms, fingertips on the mat beside the hips
const tipsL: Arm = { wrist: [0.3, 0.17, 0], bend: [0.5, 0, -0.8], hand: DOWN };
const tipsR: Arm = { wrist: [-0.3, 0.17, 0], bend: [-0.5, 0, -0.8], hand: DOWN };
const blockHover = pigeon(0.215, { pelvis: hinge(50), chest: hinge(25), head: hinge(10), armL: tipsL, armR: tipsR });
const blockSettled = pigeon(0.18, { pelvis: hinge(44), chest: UPRIGHT, armL: tipsL, armR: tipsR });

// at the bench: the left shin lies across the top, the right leg stands long behind on the ball of the foot
const BENCH: Prop = { type: "box", at: [0.03, 0.38], size: [0.9, 0.45, 0.36] };
const atBench = (lean: number): Pose => ({
  pelvis: hinge(lean),
  legL: { thigh: [0.35, -0.1, 0.93], shank: [-1, -0.03, 0] },
  legR: { ankle: [-0.1, 0.2, -0.76], bend: [0, -0.6, 0.8], foot: [0, -0.85, 0.53] },
  armL: { wrist: { floor: [0.36, 0.25] }, bend: [0.8, 0, -0.6] },
  armR: { wrist: { floor: [-0.33, 0.25] }, bend: [-0.8, 0, -0.6] },
});

export const anims: AnimSet = {
  "gr-figur4": { ...hold3(onBack(hookL, hookR), fourPlaced, fourPulled), camera: { az: 40, el: 28 }, spots: ["gluteL"] },
  "gr-figur4-gegenschulter": {
    ...hold3(onBack(longL, longR), kneeToChest, kneeToShoulder),
    camera: { az: 30, el: 30 },
    spots: ["gluteL", "hipSideL"],
  },
  "gr-figur4-wand": { ...hold(onBack(wallL, wallR), fourAtWall), camera: { az: 115, el: 22 }, spots: ["gluteL"], props: [WALL] },
  "gr-figur4-stuhl": { ...hold(fourOnChair(0), fourOnChair(35)), camera: { az: 38, el: 14 }, spots: ["gluteL"], props: [SEAT] },
  "gr-taube": { ...hold(BASES.quadruped, pigeonUp), camera: { az: 55, el: 16 }, spots: ["gluteL", "hipFrontR"] },
  "gr-taube-vorbeuge": { ...hold(pigeonUp, pigeonFold), camera: { az: 60, el: 18 }, spots: ["gluteL"] },
  "gr-taube-block": { ...hold(blockHover, blockSettled), camera: { az: 60, el: 14 }, spots: ["gluteL"], props: [BLOCK] },
  "gr-taube-bank": { ...hold(atBench(20), atBench(42)), camera: { az: 60, el: 12 }, spots: ["gluteL"], props: [BENCH] },
};
