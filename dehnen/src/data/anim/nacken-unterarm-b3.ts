// Nacken & Unterarm, part 3: quadruped wrist work, prayer pose, hand/finger and paddle exercises.
import { armDownL, armDownR, BASES, flow, hold, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { Anim, AnimSet, Arm, Pose } from "../../figure/pose.ts";

// ---------- quadruped family: knees fixed (anchor), hands planted, the hips move over the knees ----------
// hipBack > 0: hips travel back toward the heels (thighs slope forward); < 0: hips forward past the knees.
const quad = (hipBack: number, handsTurned: boolean, back = false): Pose => {
  const t = hipBack; // thigh slope
  const lean = -hipBack * 0.5;
  const hand: [number, number, number] = handsTurned ? [0, 0, -1] : [0, -0.5, 1];
  return withPose(BASES.quadruped, {
    pelvis: { up: [0, 0.2 + lean, 1], fwd: [0, -1, 0.2 + lean] },
    legL: { thigh: [0.02, -1, t], shank: [0, -0.03, -1], point: 68 },
    legR: { thigh: [-0.02, -1, t], shank: [0, -0.03, -1], point: 68 },
    armL: back
      ? { wrist: { floor: [0.185, 0.46] }, bend: [0.5, 0.3, 0], hand: [0, 0, -1] }
      : { wrist: { floor: [0.185, 0.46] }, hand },
    armR: back
      ? { wrist: { floor: [-0.185, 0.46] }, bend: [-0.5, 0.3, 0], hand: [0, 0, -1] }
      : { wrist: { floor: [-0.185, 0.46] }, hand: [hand[0], hand[1], hand[2]] },
    anchor: "kneeL",
  });
};

// ---------- prayer pose ----------
const prayer = (low: number, elbowsOut: number): Pose => ({
  ...BASES.stand,
  armL: { wrist: { at: "chest", offset: [0.02, -0.02 - low, 0.2] }, bend: [0.2 + elbowsOut, -1 + elbowsOut * 0.8, -0.1], hand: [0, 1, 0.35] },
  armR: { wrist: { at: "chest", offset: [-0.02, -0.02 - low, 0.2] }, bend: [-0.2 - elbowsOut, -1 + elbowsOut * 0.8, -0.1], hand: [0, 1, 0.35] },
});

// ---------- clasped hands circle at the sternum ----------
const clasp = (dx: number, dy: number): Pose => ({
  ...BASES.stand,
  armL: { wrist: { at: "chest", offset: [0.03 + dx, -0.06 + dy, 0.24] }, bend: [0.4, -1, -0.2], hand: [-0.8, 0, 1] },
  armR: { wrist: { at: "chest", offset: [-0.03 + dx, -0.06 + dy, 0.24] }, bend: [-0.4, -1, -0.2], hand: [0.8, 0, 1] },
});
const R = 0.06;
const circle: Pose[] = [clasp(0, R), clasp(R, 0), clasp(0, -R), clasp(-R, 0)];
const circleBack: Pose[] = [clasp(0, R), clasp(-R, 0), clasp(0, -R), clasp(R, 0)];

// ---------- hands open / closed ----------
const handsFront = (open: boolean): Pose => {
  const h: [number, number, number] = open ? [0, 0.27, 1] : [0, -0.18, 1];
  return {
    ...BASES.stand,
    armL: { upper: [0.1, -1, 0.05], fore: [0.02, 0, 1], hand: h },
    armR: { upper: [-0.1, -1, 0.05], fore: [-0.02, 0, 1], hand: h },
  };
};
const handsUp = (open: boolean): Pose => {
  const h: [number, number, number] = open ? [0.2, 0.95, -0.27] : [0.2, 0.95, 0.2];
  return {
    ...BASES.stand,
    armL: { upper: [0.36, 0.93, 0], fore: [0.34, 0.94, 0], hand: h },
    armR: { upper: [-0.36, 0.93, 0], fore: [-0.34, 0.94, 0], hand: [-h[0], h[1], h[2]] },
  };
};

// ---------- thumb stretches (left side is the target) ----------
const leftFore = (hand: [number, number, number], x = 0.05): Arm => ({ upper: [x, -1, 0.05], fore: [x - 0.2, 0, 1], hand });
const thumbStart: Pose = { ...BASES.stand, armL: leftFore([0, 0, 1]), armR: armDownR };
const thumbEnd: Pose = {
  ...BASES.stand,
  armL: leftFore([0.3, -0.5, 1], 0),
  armR: { wrist: { at: "wristL", offset: [0.06, 0.0, 0.07] }, bend: [-0.4, -1, 0.3] },
};
const fistStart: Pose = {
  ...BASES.stand,
  armL: { upper: [0.1, -0.25, 1], fore: [0.1, -0.2, 1], hand: [0, 0.1, 1] },
  armR: armDownR,
};
const fistEnd: Pose = {
  ...BASES.stand,
  armL: { upper: [0.0, -0.25, 1], fore: [-0.2, -0.2, 1], hand: [0.5, -0.55, 1] },
  armR: { wrist: { at: "wristL", offset: [-0.05, -0.08, -0.06] }, bend: [-0.4, -1, 0.2] },
};

// ---------- paddle ----------
// The stick follows the left hand: hand direction = stick direction (wrist stays visually the pivot).
const paddleStick = { type: "stick", a: { at: "wristL" }, b: { at: "handL" }, extend: 0.45, paddle: true } as const;
const forearmTwist = (deg: number): Pose => {
  // deg 0 = stick vertical, +90 = stick horizontal pointing left (supination), -80 = horizontal to the right
  const r = (deg * Math.PI) / 180;
  return {
    ...BASES.stand,
    armL: { upper: [0.02, -1, 0], fore: [0, 0, 1], hand: [Math.sin(r), Math.cos(r), 0.15] },
    armR: armDownR,
  };
};
const gripRoll = (deg: number): Pose => {
  const r = (deg * Math.PI) / 180;
  const h: [number, number, number] = [0, Math.sin(r), Math.cos(r)];
  return {
    ...BASES.stand,
    armL: { upper: [0.06, -1, 0.02], fore: [0.3, 0, 1], hand: h },
    armR: { upper: [-0.06, -1, 0.02], fore: [-0.3, 0, 1], hand: h },
  };
};

const camFront = { az: 25, el: 12 };

export const anims: AnimSet = {
  "nu-vierfuessler-finger-zu-knien": {
    ...hold(quad(0, true), quad(0.3, true)),
    camera: { az: 60, el: 22 },
    spots: ["forearmL", "forearmR", "wristL"],
  },
  "nu-vierfuessler-handruecken": {
    ...hold(quad(0.35, true, true), quad(0.45, true)),
    camera: { az: 60, el: 22 },
    spots: ["forearmL", "forearmR", "wristL"],
  },
  "nu-vierfuessler-wippen": {
    ...flow(4, [quad(-0.04, false), quad(0.15, false)], 0, 0),
    camera: { az: 65, el: 18 },
    spots: ["wristL", "wristR", "forearmL"],
  },
  "nu-gebetshaltung": {
    ...hold(prayer(0, 0), prayer(0.2, 0.9)),
    camera: { az: 20, el: 10 },
    spots: ["forearmL", "forearmR", "wristL"],
  },
  "nu-gebetshaltung-auf-ab": {
    ...flow(6, [prayer(-0.08, 0), prayer(0.2, 0.9)], 1, 0.5),
    camera: { az: 20, el: 10 },
    spots: ["wristL", "wristR"],
  },
  "nu-handgelenkkreisen": {
    ...flow(8, [...circle, ...circleBack], 0, 0),
    camera: camFront,
    spots: ["wristL", "wristR"],
  },
  "nu-finger-spreizen": {
    ...flow(3, [handsFront(true), handsFront(true), handsFront(false), handsFront(false)], 0, 0),
    camera: { az: 50, el: 12 },
    spots: ["forearmL", "forearmR"],
  },
  "nu-finger-spreizen-ueber-kopf": {
    ...flow(3, [handsUp(true), handsUp(true), handsUp(false), handsUp(false)], 0, 0),
    camera: { az: 35, el: 8 },
    spots: ["forearmL", "forearmR"],
  },
  "nu-daumen-dehnen": {
    ...hold(thumbStart, thumbEnd),
    camera: { az: 45, el: 15 },
    spots: ["wristL", "forearmL"],
  },
  "nu-daumen-faust": {
    ...hold(fistStart, fistEnd),
    camera: { az: 55, el: 12 },
    spots: ["wristL", "forearmL"],
  },
  "nu-unterarm-drehung-paddel": {
    ...flow(6, [forearmTwist(0), forearmTwist(88), forearmTwist(0), forearmTwist(-80)], 1, 0),
    camera: { az: 15, el: 12 },
    spots: ["forearmL"],
    props: [paddleStick],
  },
  "nu-paddel-handgelenk-rollen": {
    ...flow(4, [gripRoll(50), gripRoll(-50)], 0, 0),
    camera: { az: 40, el: 14 },
    spots: ["forearmL", "forearmR"],
    props: [{ type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.3, paddle: true }],
  },
};
void sag; void UPRIGHT; void armDownL;
export type _A = Anim;
