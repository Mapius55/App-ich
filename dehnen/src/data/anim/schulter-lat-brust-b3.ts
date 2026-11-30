// Schulter / Lat / Brust, Teil 3: Paddel-Schulterübungen, Brustöffner, CARs, Wandengel.
import { armDownL, armDownR, BASES, flow, hold, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Arm, Pose, Prop } from "../../figure/pose.ts";
import type { Vec } from "../../figure/vec.ts";

const PADDLE: Prop = { type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.25, paddle: true };
/** straight arms, mirrored: `v` is the LEFT arm direction, the right one is mirrored in x */
const straight = (v: Vec): { armL: Arm; armR: Arm } => ({
  armL: { upper: v, fore: v },
  armR: { upper: [-v[0], v[1], v[2]], fore: [-v[0], v[1], v[2]] },
});

// --- Sleeper stretch: lying on the LEFT side (belly toward +X), left forearm tips toward the feet ---
const sleeper = (rot: number): Pose => ({
  pelvis: { up: [0, 0.1, -1], fwd: [1, 0, 0] },
  chest: { up: [0, 0.1, -1], fwd: [1, 0.3, 0] }, // rolled back a little
  head: { up: [0, -0.05, -1], fwd: [1, 0, 0] },
  legL: { thigh: [0.7, 0, 0.7], shank: [0.05, 0, 1], foot: [1, 0, 0.1] },
  legR: { thigh: [0.7, 0.12, 0.7], shank: [0.05, 0.1, 1], foot: [1, 0, 0.1] },
  armL: { upper: [1, -0.1, 0], fore: [0, Math.cos((rot * Math.PI) / 180), Math.sin((rot * Math.PI) / 180)] },
  armR: { wrist: { at: "wristL", offset: [0, 0.07, 0] }, bend: [0.3, 0.2, -1] },
});

// --- Paddle pull-throughs: arms straight, stick travels front -> over the head -> behind the buttocks ---
const through = (deg: number): Pose => withPose(BASES.stand, straight([0.35, -Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]));
const durchzug = [through(15), through(95), through(172), through(235), through(-14), through(235), through(172), through(95)];

// --- Paddle overhead lying on the back ---
const overheadLying = (a: Vec): Pose => withPose(BASES.supineHook, straight(a));

// --- External rotation with the paddle ---
const aussen = (right: Vec, left: Vec): Pose => ({
  ...BASES.stand,
  armL: { upper: [0.04, -1, 0], fore: left },
  armR: { upper: [-0.04, -1, 0], fore: right },
});

// --- Paddle up the back ---
const behindBack = (rise: number, rightUp: number): Pose => ({
  ...BASES.stand,
  armR: { wrist: { at: "neck", offset: [0, 0.03 + rightUp, -0.13] }, bend: [-0.3, 1, -0.2] },
  armL: { wrist: { at: "waist", offset: [0, rise, -0.15] }, bend: [1, 0.2, -1] },
});

// --- hands joined behind the back ---
const joined = (lift: number): Pose => {
  const d: Vec = [-0.3, -Math.cos((lift * Math.PI) / 180), -Math.sin((lift * Math.PI) / 180)];
  return {
    ...BASES.stand,
    chest: { up: [0, 0.99, -0.1 * (lift / 40)], fwd: [0, -0.1 * (lift / 40), 1] },
    armL: { upper: d, fore: d },
    armR: { upper: [-d[0], d[1], d[2]], fore: [-d[0], d[1], d[2]] },
    anchor: "ankleR",
  };
};
const foldBack: Pose = {
  pelvis: { up: [0, -0.09, 1], fwd: [0, -1, -0.09] },
  chest: { up: [0, -0.85, 0.5], fwd: [0, -0.5, -0.85] },
  head: { up: [0, -1, 0.1], fwd: [0, -0.1, -1] },
  legL: { thigh: [0.04, -0.97, 0.25], shank: [0, -0.98, -0.18] },
  legR: { thigh: [-0.04, -0.97, 0.25], shank: [0, -0.98, -0.18] },
  armL: { upper: [-0.25, 0.95, 0.26], fore: [-0.25, 0.95, 0.26] },
  armR: { upper: [0.25, 0.95, 0.26], fore: [0.25, 0.95, 0.26] },
  anchor: "ankleR",
};

// --- Paddle behind the back ---
const paddleBack = (deg: number): Pose => withPose(BASES.stand, straight([0.03, -Math.cos((deg * Math.PI) / 180), -Math.sin((deg * Math.PI) / 180)]));

// --- Shoulder CARs: only the left arm circles ---
const car = (v: Vec): Pose => withPose(BASES.stand, { armL: { upper: v, fore: v } });
const carPath = [car([0.14, -1, 0]), car([0.1, -0.35, 0.93]), car([0.08, 1, 0.1]), car([0.4, 0.85, -0.3]), car([0.55, 0.25, -0.55]), car([0.14, -0.88, -0.42])];
const carRound = [...carPath, carPath[4], carPath[3], carPath[2], carPath[1]];

// --- Wall angel: standing (or lying) W -> Y ---
const wallAngel = (upper: Vec, fore: Vec): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: [0.04, -0.97, 0.25], shank: [0, -0.98, -0.18] },
  legR: { thigh: [-0.04, -0.97, 0.25], shank: [0, -0.98, -0.18] },
  armL: { upper, fore },
  armR: { upper: [-upper[0], upper[1], upper[2]], fore: [-fore[0], fore[1], fore[2]] },
});
const floorAngel = (upper: Vec, fore: Vec): Pose =>
  withPose(BASES.supineHook, {
    armL: { upper, fore },
    armR: { upper: [-upper[0], upper[1], upper[2]], fore: [-fore[0], fore[1], fore[2]] },
  });

export const anims: AnimSet = {
  "sl-sleeper": { ...hold(sleeper(0), sleeper(45)), camera: { az: 90, el: 28 }, spots: ["shoulderBackL"] },
  "sl-paddel-durchzuege": {
    ...flow(6, durchzug, 2),
    camera: { az: 70, el: 12 },
    spots: ["chestL", "chestR", "shoulderL"],
    props: [PADDLE],
  },
  "sl-paddel-ueberkopf-rueckenlage": {
    ...flow(6, [overheadLying([0.3, 1, 0]), overheadLying([0.3, 0.06, -1])], 1, 0.5),
    camera: { az: 80, el: 20 },
    spots: ["latL", "latR", "shoulderL"],
    props: [PADDLE],
  },
  "sl-aussenrotation-paddel": {
    ...hold(aussen([-0.2, 0, 1], [0.2, 0, 1]), aussen([0.45, 0, 0.89], [0.85, 0, 0.52])),
    camera: { az: 25, el: 28 },
    spots: ["shoulderL"],
    props: [PADDLE],
  },
  "sl-innenrotation-paddel": {
    ...hold(behindBack(-0.02, 0), behindBack(0.2, 0.12)),
    camera: { az: 150, el: 12 },
    spots: ["shoulderL", "tricepsR"],
    props: [{ type: "stick", a: { at: "wristR" }, b: { at: "wristL" }, extend: 0.15, paddle: true }],
  },
  "sl-haende-verschraenkt": { ...hold(joined(8), joined(38)), camera: { az: 125, el: 12 }, spots: ["chestL", "chestR", "shoulderL"] },
  "sl-haende-verschraenkt-vorbeuge": { ...hold(joined(8), foldBack), camera: { az: 75, el: 12 }, spots: ["chestL", "shoulderL", "hamstringL"] },
  "sl-paddel-hinter-ruecken": {
    ...flow(5, [paddleBack(12), paddleBack(40)], 1, 0.5),
    camera: { az: 120, el: 12 },
    spots: ["upperBack", "chestL", "chestR"],
    props: [PADDLE],
  },
  "sl-schulter-cars": { ...flow(10, carRound, 2), camera: { az: 40, el: 14 }, spots: ["shoulderL", "shoulderBackL"] },
  "sl-wandengel": {
    ...flow(6, [wallAngel([0.95, -0.2, -0.2], [0.15, 1, -0.05]), wallAngel([0.42, 0.9, -0.12], [0.42, 0.9, -0.12])]),
    camera: { az: 25, el: 12 },
    spots: ["upperBack", "shoulderBackL", "shoulderBackR"],
    props: [{ type: "wall", axis: "z", at: -0.14, faces: 1 }],
  },
  "sl-wandengel-boden": {
    ...flow(6, [floorAngel([0.87, -0.15, 0.5], [0.2, -0.1, -0.97]), floorAngel([1, -0.1, 0], [0.3, -0.1, -0.95]), floorAngel([0.4, -0.12, -0.92], [0.4, -0.12, -0.92]), floorAngel([1, -0.1, 0], [0.3, -0.1, -0.95])], 2),
    camera: { az: 60, el: 45 },
    spots: ["upperBack", "chestL", "chestR"],
  },
};
