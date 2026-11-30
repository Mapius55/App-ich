// Back / quadratus lumborum, part b2: child's pose, side bends, supine twists, knee pendulum.
import { armDownL, armDownR, BASES, flow, hold, lat, ON_BACK, UP, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// --- child's pose family ---
const childSideReach: Pose = withPose(BASES.childPose, {
  chest: { up: [-0.3, -0.26, 1], fwd: [0, -1, -0.26] },
  head: { up: [-0.4, -0.45, 1], fwd: [0, -1, -0.45] },
  armL: { wrist: { under: "shoulderL", offset: [-0.24, 0.46] }, bend: [0.6, 0.3, 0] },
  armR: { wrist: { under: "shoulderR", offset: [-0.24, 0.46] }, bend: [-0.6, 0.3, 0] },
});

// --- quadruped tail wag: s = +1 left, -1 right ---
const wag = (s: number): Pose =>
  withPose(BASES.quadruped, {
    pelvis: { up: [-0.12 * s, 0.2, 1], fwd: [0, -1, 0.2] },
    chest: { up: [0.32 * s, 0.2, 1], fwd: [0, -1, 0.2] },
    head: { up: [0.75 * s, 0.2, 1], fwd: [0, -1, 0.2] },
  });

// --- standing side bend (feet together) ---
const sideStandStart: Pose = withPose(BASES.stand, { armL: { upper: lat(32), fore: lat(32) }, anchor: "ankleR" });
const sideStandEnd: Pose = {
  pelvis: { up: [0.07, 1, 0], fwd: [0, 0, 1] },
  chest: { up: [-0.47, 0.88, 0], fwd: [0, 0, 1] },
  head: { up: [-0.47, 0.88, 0], fwd: [0, 0, 1] },
  legL: BASES.stand.legL,
  legR: BASES.stand.legR,
  armL: { upper: [-0.55, 0.84, 0], fore: [-0.55, 0.84, 0] },
  armR: { upper: [-0.1, -1, 0], fore: [-0.08, -1, 0.04] },
  anchor: "ankleR",
};

// --- paddle overhead, bending s = +1 right, -1 left ---
const paddelBend = (s: number): Pose => ({
  pelvis: { up: [0.08 * s, 1, 0], fwd: [0, 0, 1] },
  chest: { up: [-0.43 * s, 0.9, 0], fwd: [0, 0, 1] },
  legL: BASES.stand.legL,
  legR: BASES.stand.legR,
  armL: { upper: lat(165 + 25 * s), fore: lat(165 + 25 * s) },
  armR: { upper: lat(-165 + 25 * s), fore: lat(-165 + 25 * s) },
  anchor: "ankleR",
});

// --- seated side bends: tilt right, left arm over the head, right hand down ---
const bendTorso = (tilt: number, twistUp = 0): Pick<Pose, "chest" | "head"> => ({
  chest: { up: [-tilt, 1 - tilt * 0.4, 0], fwd: [0, twistUp, 1] },
  head: { up: [-tilt * 0.9, 1, 0], fwd: [0, twistUp, 1] },
});
const overheadL = (x: number, y: number, z = 0) => ({ upper: [x, y, z] as [number, number, number], fore: [x, y, z] as [number, number, number] });

const crossEnd: Pose = withPose(BASES.crossSit, {
  ...bendTorso(0.57),
  head: { up: [-0.3, 1, 0], fwd: [0, 0, 1] },
  armL: overheadL(-0.62, 0.78),
  armR: { wrist: { floor: [-0.45, 0.0] }, bend: [-0.6, 0, -0.5] },
});
const heelEnd: Pose = withPose(BASES.heelSit, {
  ...bendTorso(0.5),
  head: { up: [-0.25, 1, 0], fwd: [0, 0, 1] },
  armL: overheadL(-0.62, 0.78),
  armR: { wrist: { floor: [-0.32, 0.3] }, bend: [-0.7, 0.2, -0.3] },
});

// --- straddle family: right leg direction d, torso bends over it ---
const handsOnThighsL = { wrist: { at: "hipL" as const, offset: [0.17, 0.1, 0.12] as [number, number, number] }, bend: [0.5, 0.3, -0.6] as [number, number, number] };
const handsOnThighsR = { wrist: { at: "hipR" as const, offset: [-0.17, 0.1, 0.12] as [number, number, number] }, bend: [-0.5, 0.3, -0.6] as [number, number, number] };
const heelStart: Pose = withPose(BASES.heelSit, {
  armL: { wrist: { at: "kneeL", offset: [0.02, 0.14, -0.2] }, bend: [0.5, 0.1, -0.8] },
  armR: { wrist: { at: "kneeR", offset: [-0.02, 0.14, -0.2] }, bend: [-0.5, 0.1, -0.8] },
});
const straddleStart: Pose = withPose(BASES.straddle, { armL: handsOnThighsL, armR: handsOnThighsR });
const straddleEnd: Pose = withPose(BASES.straddle, {
  pelvis: UPRIGHT,
  chest: { up: [-0.64, 0.72, 0.1], fwd: [-0.1, 0.25, 1] },
  head: { up: [-0.6, 0.78, 0.1], fwd: [-0.1, 0.25, 1] },
  armL: overheadL(-0.75, 0.5, 0.4),
  armR: { wrist: { floor: [-0.36, 0.4] }, bend: [-0.3, 0.3, -0.8] },
});

const halfLegs = {
  legR: { thigh: [-0.71, -0.04, 0.71], shank: [-0.71, -0.02, 0.71] },
  legL: { thigh: [0.85, -0.08, 0.5], shank: [-0.99, -0.03, 0.08], foot: [-0.5, 0, 0.85] },
} as const;
const halfStart: Pose = withPose(BASES.straddle, { ...halfLegs, armL: handsOnThighsL, armR: { wrist: { at: "hipR", offset: [-0.2, 0.1, 0.2] }, bend: [-0.5, 0.3, -0.6] } });
const halfEnd: Pose = withPose(halfStart, {
  chest: { up: [-0.6, 0.75, 0.1], fwd: [-0.1, 0.25, 1] },
  head: { up: [-0.55, 0.8, 0.1], fwd: [-0.1, 0.25, 1] },
  armL: overheadL(-0.75, 0.5, 0.4),
  armR: { wrist: { floor: [-0.16, 0.42] }, bend: [-0.3, 0.3, -0.8] },
});

// --- supine twists ---
const T = { armL: { upper: [1, -0.02, -0.05], fore: [1, -0.02, -0.05] }, armR: { upper: [-1, -0.02, -0.05], fore: [-1, -0.02, -0.05] } } as const;
const tabletop: Pose = {
  pelvis: ON_BACK,
  legL: { thigh: [0.05, 1, 0], shank: [0, 0, 1] },
  legR: { thigh: [-0.05, 1, 0], shank: [0, 0, 1] },
  ...T,
};
const croc: Pose = {
  pelvis: { up: [0, 0, -1], fwd: [-0.87, 0.5, 0] },
  chest: ON_BACK,
  head: { up: [0, 0, -1], fwd: [0.8, 0.6, 0] },
  y: 0.15,
  legR: { thigh: [-1, 0.0, 0.2], shank: [-0.3, 0, 1] },
  legL: { thigh: [-1, 0.2, 0.2], shank: [-0.3, 0.2, 1] },
  ...T,
};
const crocStraight: Pose = withPose(croc, {
  legL: { thigh: [-0.9, 0.3, 0.3], shank: [-0.9, 0.32, 0.3] },
  armR: { wrist: { at: "hipL", offset: [-0.2, 0.1, -0.02] }, bend: [-0.3, 0.5, -0.5] },
});

// --- knee pendulum: s = +1 knees to the right, -1 to the left ---
const sway = (s: number): Pose => {
  const a = Math.abs(s);
  const t = (side: number): [number, number, number] => [-0.62 * s + 0.05 * side * (1 - a), 0.72 - 0.2 * a, 0.7 - 0.2 * a];
  const sh = (): [number, number, number] => [0.4 * s, -0.8, 0.6];
  return {
    pelvis: { up: [0, 0, -1], fwd: [-0.15 * s, 0.99, 0] },
    chest: ON_BACK,
    y: 0.145,
    legL: { thigh: t(1), shank: sh(), foot: [0, 0, 1] },
    legR: { thigh: t(-1), shank: sh(), foot: [0, 0, 1] },
    armL: { upper: [0.7, -0.1, 1], fore: [0.7, -0.1, 1] },
    armR: { upper: [-0.7, -0.1, 1], fore: [-0.7, -0.1, 1] },
  };
};

export const anims: AnimSet = {
  "rq-kindhaltung": { ...hold(heelStart, BASES.childPose), camera: { az: 70, el: 14 }, spots: ["lowBack", "midBack"] },
  "rq-kindhaltung-seitgriff": { ...hold(BASES.childPose, childSideReach), camera: { az: 25, el: 35 }, spots: ["flankL", "latL"] },
  "rq-schwanzwedeln": { ...flow(6, [wag(1), BASES.quadruped, wag(-1), BASES.quadruped], 0), camera: { az: 25, el: 55 }, spots: ["flankL", "flankR"] },
  "rq-seitbeuge-stand": { ...hold(sideStandStart, sideStandEnd), camera: { az: 8, el: 8 }, spots: ["flankL", "latL"] },
  "rq-seitbeuge-stand-paddel": {
    ...flow(8, [paddelBend(1), paddelBend(0), paddelBend(-1), paddelBend(0)], 0),
    camera: { az: 8, el: 8 },
    spots: ["flankL", "flankR"],
    props: [{ type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.3, paddle: true }],
  },
  "rq-seitbeuge-schneidersitz": { ...hold(BASES.crossSit, crossEnd), camera: { az: 8, el: 12 }, spots: ["flankL", "lowBack"] },
  "rq-seitbeuge-fersensitz": { ...hold(heelStart, heelEnd), camera: { az: 8, el: 12 }, spots: ["flankL", "latL"] },
  "rq-seitbeuge-graetschsitz": { ...hold(straddleStart, straddleEnd), camera: { az: 5, el: 28 }, spots: ["flankL", "lowBack", "hamstringR"] },
  "rq-seitbeuge-graetschsitz-leichter": { ...hold(halfStart, halfEnd), camera: { az: 5, el: 28 }, spots: ["flankL", "lowBack"] },
  "rq-drehlage": { ...hold(tabletop, croc), camera: { az: 20, el: 40 }, spots: ["lowBack", "hipSideL", "chestL"] },
  "rq-drehlage-bein-gestreckt": { ...hold(croc, crocStraight), camera: { az: 20, el: 40 }, spots: ["hipSideL", "outerThighL", "lowBack"] },
  "rq-kniependel": { ...flow(8, [sway(1), sway(0), sway(-1), sway(0)], 0), camera: { az: 30, el: 45 }, spots: ["lowBack", "hipSideL"] },
};
