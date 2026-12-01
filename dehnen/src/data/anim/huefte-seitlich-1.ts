// Side of the hip, part 1: standing with crossed legs, half kneeling (TFL), gate pose, mermaid, crescent on the back.
// See scripts/dehnen/POSEN.md. The LEFT side is the target side.
import { armDownR, armHipL, armHipR, BASES, flat, flow, hold, hold3, lat, ON_BACK, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Arm, Frame, Pose, Prop } from "../../figure/pose.ts";

// ---------- shared pieces ----------

/** Upright and facing forward, leaning `deg` to the figure's right (negative: to its left). */
const tilt = (deg: number): Frame => ({ up: lat(180 + deg), fwd: [0, 0, 1] });

/** A straight arm held away from the body: 0 = hanging, 90 = out to the side. (An arm that will go overhead starts a little
 *  away from the body, so it travels out to the side and up instead of through the chest.) */
const armOut = (side: 1 | -1, deg: number): Arm => {
  const [x, y] = lat(side * deg);
  return { upper: [x, y, 0.04], fore: [x, y, 0.06] };
};
const armOutL = (deg: number): Arm => armOut(1, deg);
const armOutR = (deg: number): Arm => armOut(-1, deg);
/** A long arm overhead beside the ear; "body" = it leans with the chest. */
const armOverL: Arm = { space: "body", upper: [-0.03, 1, 0.04], fore: [-0.08, 1, 0.04] };
const armOverR: Arm = { space: "body", upper: [0.03, 1, 0.04], fore: [0.08, 1, 0.04] };

// ---------- standing, left leg crossed behind the right ----------

const standing = (armL: Arm, armR: Arm): Pose => withPose(BASES.stand, { armL, armR, anchor: "ankleR" });

/** The left foot stands behind and to the right of the right foot, the left hip pushes out, the torso bends `lean` degrees to the right. */
const crossed = (lean: number, armL: Arm, armR: Arm): Pose => ({
  pelvis: tilt(-20), // the left side of the pelvis drops: the hip pushes out to the left
  chest: tilt(lean),
  head: tilt(lean * 0.6),
  legL: { ankle: { floor: [-0.165, -0.21] }, bend: [0.3, 0, 1] }, // planted behind and to the right of the right foot
  legR: { thigh: [0.04, -1, 0.07], shank: [0.04, -1, 0.07] },
  armL,
  armR,
  anchor: "ankleR", // the right foot never moves
});

// wall on the figure's right; the right hand stays flat on it
const WALL_X = -0.62;
const handOnWall: Arm = { wrist: [WALL_X + 0.04, 1.38, 0.03], bend: [0, -1, -0.25], hand: [0, 1, 0] };

// the paddle overhead: straight arms a little wider than the shoulders, they lean with the chest
const stickUpL: Arm = { space: "body", upper: [0.24, 1, 0.03], fore: [0.24, 1, 0.03] };
const stickUpR: Arm = { space: "body", upper: [-0.24, 1, 0.03], fore: [-0.24, 1, 0.03] };

// ---------- half kneeling: the left hip glides forward and out to the left ----------

const handOnThighR: Arm = { wrist: { at: "kneeR", offset: [0.01, 0.09, -0.17] }, bend: [-0.6, -0.2, -0.7] };

const kneeling = (armL: Arm, armR: Arm, lean = 0): Pose => withPose(BASES.halfKneel, { chest: tilt(lean), head: tilt(lean * 0.6), armL, armR });

/** Pelvis tucked under, `left` metres to the left and 8 cm forward of the knee; the torso bends `lean` degrees to the right. */
const kneelingOut = (lean: number, armL: Arm, armR: Arm, left = 0.08): Pose =>
  withPose(BASES.halfKneel, {
    pelvis: { up: [0.04, 1, -0.12], fwd: [0, 0.12, 1] },
    chest: tilt(lean),
    head: tilt(lean * 0.6),
    legL: { thigh: [0.01 - left, -0.425, -0.08], shank: [0, -0.03, -1], point: 68 },
    armL,
    armR,
  });

// the paddle stands upright on the figure's right; both hands keep their grip
const STICK: readonly [number, number] = [-0.4, 0.25];
const gripLow: Arm = { wrist: [STICK[0] + 0.08, 0.8, STICK[1]], bend: [-0.5, -1, -0.5], hand: [-1, 0, 0] };
const gripHigh: Arm = { wrist: [STICK[0] + 0.08, 1.38, STICK[1]], bend: [0.6, 1, -0.2], hand: [-1, 0, 0] }; // over the head
const standingPaddle: Prop = { type: "stick", a: [STICK[0], 0.45, STICK[1]], b: [STICK[0], 1.55, STICK[1]], extend: 0, paddle: true };

// ---------- gate pose: kneeling on the left knee, the right leg long out to the side ----------

const handOnThighSide: Arm = { wrist: { at: "hipR", offset: [-0.16, 0.045, 0.02] }, bend: [-0.5, 0, -0.85], hand: [-0.87, -0.48, 0] };
const handOnShin: Arm = { wrist: { at: "kneeR", offset: [-0.05, 0.08, 0.02] }, bend: [-0.4, -0.3, -0.85] };
const armHanging: Arm = { upper: [0.1, -1, 0.06], fore: [0.03, -1, 0.06] };

const gate = (lean: number, armL: Arm, armR: Arm): Pose => ({
  pelvis: tilt(lean * 0.15),
  chest: tilt(lean),
  head: tilt(lean * 0.7),
  legL: { thigh: [0.02, -1, 0], shank: [0, -0.03, -1], point: 68 }, // the left hip stays over the left knee
  legR: { ankle: { floor: [-0.95, 0] }, bend: [0, 0.4, 1] }, // straight out to the right, foot flat, toes forward
  armL,
  armR,
  anchor: "kneeL",
});

// ---------- mermaid: side sit, both lower legs to the left ----------

const zSit = (lean: number, armL: Arm, armR: Arm): Pose => ({
  pelvis: UPRIGHT,
  chest: tilt(lean),
  head: tilt(lean * 0.7),
  legL: { thigh: [0.9, -0.08, 0.45], shank: [-0.1, -0.02, -1], point: 60 }, // folded back, foot beside and behind the hip
  legR: { thigh: [-0.5, -0.08, 0.87], shank: [1, -0.02, -0.05], point: 45 }, // shin across in front
  armL,
  armR,
});
const handFloor = (x: number, z: number, out: number): Arm => ({ wrist: { floor: [x, z] }, bend: [out, 0, -0.5] });

// ---------- crescent on the back: feet and upper body to the right, the pelvis stays ----------

/** Lying on the back, the spine swung `deg` to the figure's right on the floor. */
const lying = (deg: number): Frame => ({ up: flat(180 + deg), fwd: [0, 1, 0] });
/** An arm long on the floor overhead, swung `deg` to the right. */
const armFloor = (side: "L" | "R", deg: number): Arm => {
  const v = flat(180 + deg);
  return { wrist: { under: `shoulder${side}`, offset: [v[0] * 0.53, v[2] * 0.53] }, bend: [side === "L" ? 1 : -1, 0.3, 0] };
};
const crescent = (legs: number, body: number, patch: Partial<Pose> = {}): Pose => ({
  pelvis: ON_BACK,
  chest: lying(body),
  legL: { thigh: flat(-legs - 3, -2), shank: flat(-legs - 3, -2.3) },
  legR: { thigh: flat(-legs + 3, -2), shank: flat(-legs + 3, -2.3) },
  armL: armFloor("L", body + 3),
  armR: armFloor("R", body - 3),
  ...patch,
});
const LEGS = 20;
const BODY = 35;
const PULL = flat(180 + BODY + 16); // the left arm is pulled further to the right …
const crescentCrossed: Pose = crescent(LEGS, BODY, {
  legL: { ankle: { at: "ankleR", offset: [-0.005, 0.085, -0.1] }, bend: [0, 1, 0] }, // the left ankle lies over the right one
  armL: armFloor("L", BODY + 16),
  // … by the right hand, which lies on the left wrist (placed from the left shoulder, so it also works mirrored)
  armR: { wrist: { at: "shoulderL", offset: [PULL[0] * 0.53 + 0.015, -0.06, PULL[2] * 0.53 + 0.08] }, bend: [-1, 0.15, 0.3], hand: [-0.2, -0.15, -1] },
});

export const anims: AnimSet = {
  "hs-stand-ueberkreuzt-wand": {
    ...hold(standing(armHipL, handOnWall), crossed(18, armHipL, handOnWall)),
    camera: { az: 14, el: 10 },
    spots: ["hipSideL", "outerThighL"],
    props: [{ type: "wall", axis: "x", at: WALL_X, faces: 1 }],
  },
  "hs-stand-ueberkreuzt-arm": {
    ...hold(standing(armOutL(34), armDownR), crossed(25, armOverL, armHipR)),
    camera: { az: 12, el: 10 },
    spots: ["hipSideL", "flankL", "latL"],
  },
  "hs-stand-ueberkreuzt-paddel": {
    ...hold(standing(stickUpL, stickUpR), crossed(25, stickUpL, stickUpR)),
    camera: { az: 12, el: 10 },
    spots: ["hipSideL", "flankL", "latL"],
    props: [{ type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.3, paddle: true }],
  },
  "hs-halbknie-tfl": {
    ...hold(kneeling(armOutL(27), armHipR), kneelingOut(18, armOverL, handOnThighR)),
    camera: { az: 32, el: 12 },
    spots: ["hipSideL", "hipFrontL"],
  },
  "hs-halbknie-tfl-dynamisch": {
    ...flow(6, [kneeling(armOutL(24), armDownR), kneelingOut(15, armOverL, handOnThighR)], 1),
    camera: { az: 32, el: 12 },
    spots: ["hipSideL", "hipFrontL"],
  },
  "hs-halbknie-tfl-paddel": {
    ...hold(kneeling(gripHigh, gripLow, 22), kneelingOut(32, gripHigh, gripLow, 0.1)),
    camera: { az: 26, el: 12 },
    spots: ["hipSideL", "flankL", "latL"],
    props: [standingPaddle],
  },
  "hs-torhaltung": {
    ...hold(gate(0, armOutL(44), handOnThighSide), gate(35, armOverL, handOnShin)),
    camera: { az: 12, el: 10 },
    spots: ["flankL", "hipSideL", "innerThighR"],
  },
  "hs-torhaltung-dynamisch": {
    ...flow(8, [gate(0, armOutL(78), armOutR(78)), gate(30, armOverL, handOnShin), gate(0, armOutL(78), armOutR(78)), gate(-20, armHanging, armOverR)], 1),
    camera: { az: 12, el: 10 },
    spots: ["flankL", "hipSideL", "flankR"],
  },
  "hs-meerjungfrau": {
    ...hold(zSit(0, armOutL(42), handFloor(-0.3, -0.04, -1)), zSit(30, armOverL, handFloor(-0.42, 0.02, -1))),
    camera: { az: 18, el: 14 },
    spots: ["flankL", "hipSideL"],
  },
  "hs-meerjungfrau-dynamisch": {
    ...flow(8, [zSit(0, armOutL(75), armOutR(75)), zSit(30, armOverL, handFloor(-0.42, 0.02, -1)), zSit(0, armOutL(75), armOutR(75)), zSit(-25, handFloor(0.6, 0.02, 1), armOverR)], 1),
    camera: { az: 18, el: 14 },
    spots: ["flankL", "flankR", "hipSideL"],
  },
  "hs-halbmond-rueckenlage": {
    ...hold3(crescent(0, 0), crescent(LEGS, 0), crescent(LEGS, BODY)),
    camera: { az: 12, el: 70 },
    spots: ["hipSideL", "flankL", "latL"],
  },
  "hs-halbmond-rueckenlage-gekreuzt": {
    ...hold(crescent(LEGS, BODY), crescentCrossed),
    camera: { az: 12, el: 70 },
    spots: ["hipSideL", "outerThighL", "flankL"],
  },
};
