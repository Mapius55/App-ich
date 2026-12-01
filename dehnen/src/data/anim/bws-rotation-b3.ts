// Rotations and thoracic extension: seated twists, chair twist, roller extension, side-lying pretzel.
import { BASES, CHAIR, flat, flow, hold, UP, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// --- seated twists on the mat: the chest turns left, left foot planted, right arm against the left knee ---
const seatedStart: Pose = withPose(BASES.longSit, { anchor: "pelvis" });

const drehsitz: Pose = {
  pelvis: UPRIGHT,
  chest: { up: UP, fwd: flat(65) },
  head: { up: UP, fwd: flat(80) },
  legR: { thigh: [-0.5, -0.05, 0.85], shank: [0.95, -0.02, -0.15], point: 40 },
  legL: { ankle: { floor: [-0.36, 0.38] }, bend: [0.4, 1, 0.4] },
  armR: { wrist: { at: "kneeL", offset: [-0.04, 0.16, 0.04] }, bend: [-0.3, -0.4, 0.8] },
  armL: { wrist: { floor: [0.22, -0.18] }, bend: [0.5, 0, -1], hand: [0, 0, -1] },
};

const drehsitzLeicht: Pose = {
  pelvis: UPRIGHT,
  chest: { up: UP, fwd: flat(50) },
  head: { up: UP, fwd: flat(65) },
  legR: { thigh: [-0.04, -0.04, 1], shank: [0, -0.02, 1] },
  legL: { ankle: { floor: [-0.22, 0.34] }, bend: [0.3, 1, 0.3] },
  armR: { wrist: { at: "kneeL", offset: [0.1, 0.0, -0.1] }, bend: [-0.3, -0.8, 0.5] },
  armL: { wrist: { floor: [0.22, -0.16] }, bend: [0.5, 0, -1], hand: [0, 0, -1] },
};

// --- chair twist ---
const chairTwist: Pose = {
  ...BASES.chairSit,
  chest: { up: UP, fwd: flat(55) },
  head: { up: UP, fwd: flat(70) },
  armR: { wrist: { at: "kneeL", offset: [0.06, 0.1, -0.02] }, bend: [-0.3, -0.5, 0.8] },
  armL: { wrist: [0.2, 0.47, -0.3], bend: [0.6, 0.3, -0.5] },
};

// --- extension over the foam roller (lying on the back, head toward -Z) ---
const rollerZ = -0.4;
const overRoll = (ext: number): Pose => ({
  pelvis: { up: [0, 0.22, -1], fwd: [0, 1, 0.22] },
  chest: { up: [0, 0.3 - ext * 0.45, -1], fwd: [0, 1, 0.3 - ext * 0.45] },
  head: { up: [0, 0.3 - ext * 0.55, -1], fwd: [0, 1, 0.3 - ext * 0.55] },
  legL: BASES.supineHook.legL,
  legR: BASES.supineHook.legR,
  armL: { wrist: { at: "head", offset: [0.1, -0.02, -0.06] }, bend: [0.5, 1, 0.5] },
  armR: { wrist: { at: "head", offset: [-0.1, -0.02, -0.06] }, bend: [-0.5, 1, 0.5] },
  anchor: "pelvis",
});
const rollerProp = { type: "roller", at: [0, rollerZ], axis: "x" } as const;

const openElbows = (p: Pose): Pose =>
  withPose(p, {
    armL: { wrist: { at: "head", offset: [0.1, -0.02, -0.06] }, bend: [1, 0.3, -0.1] },
    armR: { wrist: { at: "head", offset: [-0.1, -0.02, -0.06] }, bend: [-1, 0.3, -0.1] },
  });

// --- pretzel: lying on the right side, left knee forward, right heel held, chest opens left ---
const pretzel = (open: number): Pose => ({
  ...BASES.sideLying,
  chest: { up: [0, 0.16, -1], fwd: [-Math.cos((open * 55 * Math.PI) / 180), Math.sin((open * 55 * Math.PI) / 180), 0] },
  head: { up: [0, 0.1, -1], fwd: [-Math.cos((open * 60 * Math.PI) / 180), Math.sin((open * 60 * Math.PI) / 180), 0] },
  legL: { thigh: [-1, -0.45, -0.3], shank: [0.1, 0, 1], foot: [-1, 0, 0.1] },
  legR: { thigh: [0.1, 0, 0.3], shank: [0.7, 0.1, -0.6], foot: [0.2, 0.3, 0.5] },
  armR: { wrist: { at: "kneeL", offset: [0, 0.09, 0] }, bend: [0, -1, 0.3] },
  armL: open > 0.5 ? { wrist: { at: "ankleR", offset: [0.03, 0.06, 0] }, bend: [0.4, 0.4, -1] } : { wrist: { at: "hipL", offset: [0, 0.1, 0] }, bend: [0.5, 0.5, -0.5] },
});

export const anims: AnimSet = {
  "bw-drehsitz": { ...hold(seatedStart, drehsitz), camera: { az: 20, el: 25 }, spots: ["midBack", "gluteL"] },
  "bw-drehsitz-leicht": { ...hold(seatedStart, drehsitzLeicht), camera: { az: 20, el: 25 }, spots: ["midBack", "gluteL"] },
  "bw-rotation-stuhl": {
    ...hold(BASES.chairSit, chairTwist),
    camera: { az: 20, el: 20 },
    spots: ["midBack", "upperBack"],
    props: [CHAIR],
  },
  "bw-streckung-rolle": {
    ...flow(6, [overRoll(0), overRoll(1)], 1, 0.3),
    camera: { az: 80, el: 14 },
    spots: ["upperBack", "chestL", "chestR"],
    props: [rollerProp],
  },
  "bw-streckung-rolle-gehalten": {
    ...hold(overRoll(0), openElbows(overRoll(1))),
    camera: { az: 80, el: 14 },
    spots: ["upperBack", "chestL", "chestR"],
    props: [rollerProp],
  },
  "bw-brezel": { ...hold(pretzel(0), pretzel(1)), camera: { az: -60, el: 30 }, spots: ["quadR", "hipSideL", "chestL"] },
};
