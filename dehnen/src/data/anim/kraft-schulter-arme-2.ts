// Strength / activation exercises for shoulder and arms, part 2.
import { BASES, flow, hold, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose, Prop } from "../../figure/pose.ts";

// --- external rotation in side lying: only the left forearm turns, upper arm rests at the side ---
const rotation = (up: boolean): Pose =>
  withPose(BASES.sideLying, {
    armL: up ? { upper: [0.1, -0.15, 1], fore: [-0.7, 0.7, 0.1] } : { upper: [0.1, -0.15, 1], fore: [-0.8, -0.6, 0.1] },
  });
const paddleInHand: Prop = { type: "stick", a: { at: "handL", offset: [0, 0, -0.4] }, b: { at: "handL", offset: [0, 0, 0.4] }, extend: 0.22, paddle: true };

// --- serratus glide at the wall: forearms on the wall, slide up ---
const WALL: Prop = { type: "wall", axis: "z", at: 0.335, faces: -1 };
const wallPose = (up: boolean): Pose => ({
  pelvis: UPRIGHT,
  chest: up ? { up: [0, 1, 0.1], fwd: [0, -0.1, 1] } : UPRIGHT,
  legL: { thigh: [0.04, -1, 0], shank: [0, -1, 0] },
  legR: { thigh: [-0.04, -1, 0.05], shank: [0, -1, 0] },
  armL: up ? { upper: [0.05, 0.86, 0.55], fore: [0, 0.92, 0.45] } : { upper: [0.04, 0, 1], fore: [0, 1, 0.02] },
  armR: up ? { upper: [-0.05, 0.86, 0.55], fore: [0, 0.92, 0.45] } : { upper: [-0.04, 0, 1], fore: [0, 1, 0.02] },
});

// --- knee push-up plus: hands and knees fixed, the body is lowered and the thorax pushes up ---
const pushup = (low: number, chestUp: number): Pose => ({
  pelvis: { up: [0, low, 1], fwd: [0, -1, low] },
  chest: { up: [0, chestUp, 1], fwd: [0, -1, chestUp] },
  head: { up: [0, chestUp + 0.1, 1], fwd: [0, -1, chestUp + 0.1] },
  legL: { thigh: [0.03, -low, -1], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.03, -low, -1], shank: [0, -0.03, -1], point: 68 },
  armL: { wrist: { floor: [0.08, 0.8] }, bend: [0.6, 0.2, -0.5] },
  armR: { wrist: { floor: [-0.30, 0.8] }, bend: [-0.6, 0.2, -0.5] },
  anchor: "kneeL",
});

// --- dips on a box behind the body ---
const BOX: Prop = { type: "box", at: [0, -0.44], size: [0.5, 0.43, 0.44] };
const dips = (y: number, armBend: number): Pose => ({
  pelvis: UPRIGHT,
  y,
  legL: { ankle: { floor: [0.1, 0.4] }, bend: [0, 1, 0.3] },
  legR: { ankle: { floor: [-0.1, 0.4] }, bend: [0, 1, 0.3] },
  armL: { wrist: [0.2, 0.46, -0.27], bend: [0.3, armBend, -1], hand: [0.1, 0, 1] },
  armR: { wrist: [-0.2, 0.46, -0.27], bend: [-0.3, armBend, -1], hand: [-0.1, 0, 1] },
});

// --- paddle held in front with both hands ---
const PADDLE: Prop = { type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.35, paddle: true };
const paddleArms = (spread: number, drop: number, chest = UPRIGHT): Pose => ({
  pelvis: UPRIGHT,
  chest,
  legL: { thigh: [0.12, -1, 0], shank: [0.1, -1, 0] },
  legR: { thigh: [-0.12, -1, 0], shank: [-0.1, -1, 0] },
  armL: { upper: [spread, drop, 1], fore: [spread * 0.5, drop, 1], hand: [0, -0.3, 1] },
  armR: { upper: [-spread, drop, 1], fore: [-spread * 0.5, drop, 1], hand: [0, -0.3, 1] },
});

export const anims: AnimSet = {
  "ks-aussenrotation-seitlage": {
    ...flow(4, [rotation(false), rotation(true)], 1, 0.4),
    camera: { az: -60, el: 22 },
    spots: ["shoulderBackL"],
  },
  "ks-aussenrotation-paddel": {
    ...flow(4, [rotation(false), rotation(true)], 1, 0.4),
    camera: { az: -60, el: 22 },
    spots: ["shoulderBackL"],
    props: [paddleInHand],
  },
  "ks-serratus-wand": {
    ...flow(5, [wallPose(false), wallPose(true)], 1, 0.3),
    camera: { az: 80, el: 10 },
    spots: ["flankL", "flankR"],
    props: [WALL],
  },
  "ks-liegestuetz-plus": {
    ...flow(5, [pushup(0.65, 0.62), pushup(0.28, 0.2), pushup(0.65, 0.62), pushup(0.65, 0.8)], 3, 0.2),
    camera: { az: 70, el: 12 },
    spots: ["flankL", "chestL", "tricepsL"],
  },
  "ks-dips-stuhl": {
    ...flow(4, [dips(0.46, 0.3), dips(0.23, -0.2)], 1, 0.3),
    camera: { az: 70, el: 14 },
    spots: ["tricepsL", "tricepsR"],
    props: [BOX],
  },
  "ks-paddel-auseinander": {
    ...flow(6, [paddleArms(0.12, 0), paddleArms(0.3, 0, { up: [0, 1, -0.06], fwd: [0, 0.06, 1] })], 1, 0.5),
    camera: { az: 25, el: 12 },
    spots: ["shoulderBackL", "shoulderBackR", "upperBack"],
    props: [PADDLE],
  },
  "ks-paddel-zusammendruecken": {
    ...flow(6, [paddleArms(0.05, -0.3), paddleArms(0.05, -0.3, { up: [0, 1, 0.12], fwd: [0, -0.12, 1] })], 1, 0.5),
    camera: { az: 30, el: 12 },
    spots: ["chestL", "chestR", "shoulderL"],
    props: [PADDLE],
  },
};
