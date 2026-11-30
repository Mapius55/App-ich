// Shoulder / lat / chest, batch 2. See scripts/dehnen/POSEN.md.
import { armDownL, armDownR, BASES, flat, hold, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// ---------- kneeling at the bench (lat) ----------
const BOX = { type: "box" as const, at: [0, 1.0] as [number, number], size: [0.5, 0.45, 0.4] as [number, number, number] };

const kneelLegs = {
  legL: { thigh: [0.03, -1, 0.22], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.03, -1, 0.22], shank: [0, -0.03, -1], point: 68 },
} satisfies Partial<Pose>;

// start: upright kneeling, hands on the box
const benchStart: Pose = {
  pelvis: { up: [0, 0.7, 0.7], fwd: [0, -0.7, 0.7] },
  chest: { up: [0, 0.5, 0.86], fwd: [0, -0.86, 0.5] },
  head: { up: [0, 0.4, 0.9], fwd: [0, -0.9, 0.4] },
  ...kneelLegs,
  legL: { thigh: [0.03, -1, 0.05], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.03, -1, 0.05], shank: [0, -0.03, -1], point: 68 },
  armL: { wrist: [0.14, 0.48, 0.95], hand: [0, 0, 1] },
  armR: { wrist: [-0.14, 0.48, 0.95], hand: [0, 0, 1] },
  anchor: "kneeL",
};
const benchLat: Pose = {
  pelvis: { up: [0, 0.45, 1], fwd: [0, -1, 0.45] },
  chest: { up: [0, -0.12, 1], fwd: [0, -1, -0.12] },
  head: { up: [0, -0.7, 1], fwd: [0, -1, -0.7] },
  ...kneelLegs,
  armL: { wrist: [0.14, 0.48, 0.95], hand: [0, 0, 1] },
  armR: { wrist: [-0.14, 0.48, 0.95], hand: [0, 0, 1] },
  anchor: "kneeL",
};
// with the stick: elbows on the box, forearms up and back, hands on the stick behind the head
const withStick = (p: Pose): Pose => ({
  ...p,
  armL: { wrist: [0.17, 0.78, 0.72], bend: [0.3, -0.3, 1] },
  armR: { wrist: [-0.17, 0.78, 0.72], bend: [-0.3, -0.3, 1] },
});
const benchPaddleStart: Pose = {
  ...benchStart,
  armL: { wrist: [0.17, 0.78, 0.8], bend: [0.3, -0.3, 1] },
  armR: { wrist: [-0.17, 0.78, 0.8], bend: [-0.3, -0.3, 1] },
};

// ---------- side lat stretch at the wall (wall on the right at x = -0.42) ----------
const WALL_R = { type: "wall" as const, axis: "x" as const, at: -0.3, faces: 1 as const };
const wallStart: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: [-0.02, -1, 0], shank: [-0.02, -1, 0] },
  legR: { thigh: [-0.02, -1, 0], shank: [-0.02, -1, 0] },
  armL: { wrist: [-0.3, 1.55, 0.05], bend: [0.3, 1, 0] },
  armR: { wrist: [-0.3, 1.25, 0.05], bend: [-0.3, -1, -0.5] },
  anchor: "ankleR",
};
const wallBend: Pose = {
  pelvis: { up: [0.2, 0.98, 0], fwd: [0, 0, 1] },
  chest: { up: [-0.75, 0.66, 0], fwd: [0, 0, 1] },
  head: { up: [-0.65, 0.76, 0], fwd: [0, 0, 1] },
  legL: { thigh: [-0.18, -1, 0], shank: [-0.18, -1, 0] },
  legR: { thigh: [-0.18, -1, 0], shank: [-0.18, -1, 0] },
  armL: { wrist: [-0.3, 1.7, 0.05], bend: [1, 0.4, 0] },
  armR: { wrist: [-0.3, 1.25, 0.05], bend: [-0.3, -1, -0.5] },
  anchor: "ankleR",
};
const wallCrossed: Pose = {
  ...wallBend,
  legL: { thigh: [-0.2, -1, -0.04], shank: [-0.3, -1, -0.1] },
  legR: { thigh: [-0.15, -1, 0], shank: [-0.15, -1, 0] },
};

// ---------- heart opener ----------
const heartStart: Pose = BASES.quadruped;
const heart: Pose = {
  pelvis: { up: [0, -0.3, 1], fwd: [0, -1, -0.3] },
  chest: { up: [0, -0.6, 1], fwd: [0, -1, -0.6] },
  head: { up: [0, -1, 0.45], fwd: [0, -0.45, -1] },
  legL: { thigh: [0.02, -1, 0], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.02, -1, 0], shank: [0, -0.03, -1], point: 68 },
  armL: { wrist: { floor: [0.185, 0.95] }, bend: [0.5, 0.6, 0] },
  armR: { wrist: { floor: [-0.185, 0.95] }, bend: [-0.5, 0.6, 0] },
};

const WALL_F = { type: "wall" as const, axis: "z" as const, at: 0.95, faces: -1 as const };
const heartWallStart: Pose = {
  pelvis: { up: [0, 0.6, 0.8], fwd: [0, -0.8, 0.6] },
  chest: { up: [0, 0.35, 0.94], fwd: [0, -0.94, 0.35] },
  legL: { thigh: [0.03, -1, 0.03], shank: [0.03, -1, -0.03] },
  legR: { thigh: [-0.03, -1, 0.03], shank: [-0.03, -1, -0.03] },
  armL: { wrist: [0.18, 0.95, 0.95], hand: [0, 0, 1] },
  armR: { wrist: [-0.18, 0.95, 0.95], hand: [0, 0, 1] },
};
const heartWall: Pose = {
  pelvis: { up: [0, 0, 1], fwd: [0, -1, 0] },
  chest: { up: [0, -0.12, 1], fwd: [0, -1, -0.12] },
  head: { up: [0, -0.9, 1], fwd: [0, -1, -0.9] },
  legL: { thigh: [0.03, -1, 0.1], shank: [0.03, -1, -0.1] },
  legR: { thigh: [-0.03, -1, 0.1], shank: [-0.03, -1, -0.1] },
  armL: { wrist: [0.18, 0.95, 0.95], hand: [0, 0, 1] },
  armR: { wrist: [-0.18, 0.95, 0.95], hand: [0, 0, 1] },
};

// ---------- chest at the wall (wall in front at z = 0.15, left arm on it) ----------
const WALL_C = { type: "wall" as const, axis: "z" as const, at: 0.15, faces: -1 as const };
const chestWall = (high: boolean, rot: number): Pose => ({
  pelvis: { up: [0, 1, 0], fwd: flat(-rot) },
  chest: { up: [0, 1, 0], fwd: flat(-rot) },
  head: { up: [0, 1, 0], fwd: flat(-rot) },
  legL: { thigh: [0.03, -1, rot ? 0.12 : 0], shank: [0.03, -1, 0] },
  legR: rot ? { ankle: { floor: [-0.1, -0.3] } } : { ankle: { floor: [-0.1, 0] } },
  armL: high
    ? { wrist: [0.55, 1.78, 0.12], bend: [0, 0, -1] }
    : { wrist: [0.5, 1.68, 0.12], bend: [0.6, 0, -1], hand: [0, 1, 0] },
  armR: armDownR,
  anchor: "ankleL",
  at: [0.1, 0],
});

// ---------- chest stretch in prone ----------
const proneStart: Pose = {
  ...BASES.prone,
  head: { up: [0, 0.12, 1], fwd: [-0.9, -0.4, 0.1] },
  armL: { wrist: { floor: [0.72, 0.5] } },
  armR: { wrist: { floor: [-0.4, 0.62] }, bend: [-0.3, 1, -0.5] },
};
const proneRoll: Pose = {
  pelvis: { up: [0, 0, 1], fwd: [-0.77, -0.64, 0] },
  chest: { up: [0, 0, 1], fwd: [-0.77, -0.64, 0] },
  head: { up: [0, 0.05, 1], fwd: [-0.7, -0.64, 0.2] },
  legL: { thigh: [0.05, -0.03, -1], shank: [0, -0.05, -1], point: 72 },
  legR: { ankle: { floor: [-0.3, -0.4] }, bend: [-1, 0.3, 0.6] },
  armL: { wrist: { floor: [0.72, 0.5] } },
  armR: { wrist: { floor: [-0.4, 0.62] }, bend: [-0.3, 1, -0.5] },
};

// ---------- shoulder across the chest ----------
const crossStart: Pose = withPose(BASES.stand, {
  armL: { upper: [0.5, -0.85, 0], fore: [0.3, -0.9, 0.2] },
  armR: { upper: [-0.5, -0.85, 0], fore: [-0.3, -0.9, 0.2] },
});
const crossArm: Pose = withPose(BASES.stand, {
  armL: { upper: [-1, -0.05, 0.25], fore: [-1, -0.03, 0.2] },
  armR: { wrist: { at: "elbowL", offset: [-0.01, 0.08, 0.1] }, bend: [0, -1, 0.3] },
});

// ---------- triceps overhead ----------
const triStart: Pose = withPose(BASES.stand, {
  armL: { upper: [0.6, -0.8, 0], fore: [0.4, -0.9, 0.1] },
  armR: { upper: [-0.6, -0.8, 0], fore: [-0.4, -0.9, 0.1] },
});
const tri: Pose = withPose(BASES.stand, {
  armL: { upper: [0.12, 1, -0.02], fore: [-0.2, -0.9, -0.4] },
  armR: { wrist: { at: "elbowL", offset: [-0.08, -0.03, 0.0] }, bend: [-1, 0.2, 0.1] },
});

export const anims: AnimSet = {
  "sl-lat-bank": { ...hold(benchStart, benchLat), camera: { az: 70, el: 12 }, spots: ["latL", "latR", "upperBack"], props: [BOX] },
  "sl-lat-bank-paddel": {
    ...hold(benchPaddleStart, withStick(benchLat)),
    camera: { az: 70, el: 12 },
    spots: ["tricepsL", "tricepsR", "latL"],
    props: [BOX, { type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.3, paddle: true }],
  },
  "sl-lat-wand-seitlich": { ...hold(wallStart, wallBend), camera: { az: 15, el: 10 }, spots: ["latL", "flankL"], props: [WALL_R] },
  "sl-lat-wand-gekreuzt": { ...hold(wallStart, wallCrossed), camera: { az: 15, el: 10 }, spots: ["latL", "flankL", "hipSideL"], props: [WALL_R] },
  "sl-herzoeffner": { ...hold(heartStart, heart), camera: { az: 70, el: 12 }, spots: ["upperBack", "shoulderL", "shoulderR"] },
  "sl-herzoeffner-wand": { ...hold(heartWallStart, heartWall), camera: { az: 75, el: 12 }, spots: ["upperBack", "latL", "hamstringL"], props: [WALL_F] },
  "sl-brust-wand": { ...hold(chestWall(false, 0), chestWall(false, 40)), camera: { az: 140, el: 10 }, spots: ["chestL", "shoulderL"], props: [WALL_C] },
  "sl-brust-wand-hoch": { ...hold(chestWall(true, 0), chestWall(true, 35)), camera: { az: 140, el: 10 }, spots: ["chestL", "shoulderL"], props: [WALL_C] },
  "sl-brust-bauchlage": { ...hold(proneStart, proneRoll), camera: { az: 30, el: 25 }, spots: ["chestL", "shoulderL"] },
  "sl-schulter-quer": { ...hold(crossStart, crossArm), camera: { az: 20, el: 10 }, spots: ["shoulderBackL"] },
  "sl-trizeps-ueber-kopf": { ...hold(triStart, tri), camera: { az: 160, el: 8 }, spots: ["tricepsL"] },
};

void armDownL;
