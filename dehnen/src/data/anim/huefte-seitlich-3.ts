// Side of the hip, part 3: leg raises (side lying, on all fours, at the wall), lateral lunges, foam roller on the outer thigh, pelvic circles.
import { armHipL, armHipR, BASES, flow, lat, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Arm, Frame, Pose, Prop } from "../../figure/pose.ts";

const rad = (d: number) => (d * Math.PI) / 180;
/** A frame that leans forward by `deg` degrees (0 = upright). */
const leanFwd = (deg: number): Frame => ({ up: sag(180 - deg), fwd: sag(90 - deg) });

// ---------- leg raises ----------

/** Lying on the right side, bottom leg bent for support. The straight top (left) leg is lifted by `abd` degrees; `back` = how far it points behind the body. */
const sideLift = (abd: number, back: number): Pose => {
  const leg: [number, number, number] = [back, Math.sin(rad(abd)), Math.cos(rad(abd))];
  return withPose(BASES.sideLying, {
    legL: { thigh: leg, shank: leg, foot: [-1, 0, 0] }, // toes point forward: the leg is not turned out
    legR: { thigh: [-0.87, -0.08, 0.5], shank: [0.05, -0.03, 1], foot: [-1, 0, 0.1] },
  });
};

/** On hands and right knee, the straight left leg out to the side, sloping `slope` degrees below the horizon. */
const sideLiftoff = (slope: number): Pose =>
  withPose(BASES.quadruped, {
    legL: { thigh: lat(90 - slope), shank: lat(90 - slope), foot: [0, 0, 1] },
  });

const WALL_BEHIND: Prop = { type: "wall", axis: "x", at: 0.13, faces: -1 };

// ---------- lateral lunges: both feet stay planted, the pelvis travels ----------

const FOOT_X = 0.52;

/** The legs of the wide stance. `side` 1 = weight on the left leg (left knee bent), -1 = on the right, 0 = in the middle. */
const wideLegs = (side: number): Pick<Pose, "legL" | "legR"> => ({
  legL: { ankle: { floor: [FOOT_X, 0] }, bend: side > 0 ? [0.6, 0, 1] : [0.3, 0, 1] },
  legR: { ankle: { floor: [-FOOT_X, 0] }, bend: side < 0 ? [-0.6, 0, 1] : [-0.3, 0, 1] },
});

const claspL: Arm = { space: "body", upper: [0.21, -0.9, 0.37], fore: [-0.84, 0.42, 0.35], hand: [-0.15, 0.6, 0.75] };
const claspR: Arm = { space: "body", upper: [-0.21, -0.9, 0.37], fore: [0.84, 0.42, 0.35], hand: [0.15, 0.6, 0.75] };

const wideStand = (armL: Arm, armR: Arm): Pose => ({ pelvis: UPRIGHT, ...wideLegs(0), armL, armR, at: [0, 0], y: 0.82 });

/** Lateral lunge to `side`, hips back, straight back leaning forward, hands clasped in front of the chest. */
const sideLunge = (side: 1 | -1): Pose => ({
  pelvis: leanFwd(30),
  head: leanFwd(12),
  ...wideLegs(side),
  armL: claspL,
  armR: claspR,
  at: [side * 0.175, -0.18],
  y: 0.66,
});

/** Lateral lunge to `side` with less forward lean: the hand of that side on the thigh, the other arm overhead, reaching across. */
const sideLungeReach = (side: 1 | -1): Pose => {
  const onThigh = (s: 1 | -1): Arm => ({ wrist: { at: s > 0 ? "kneeL" : "kneeR", offset: [-0.12 * s, 0.22, -0.13] }, bend: [s, 0.2, -0.6] });
  const overhead = (s: 1 | -1): Arm => ({ space: "body", upper: [0.05 * s, 1, 0.1], fore: [0.3 * s, 1, 0.1] });
  return {
    pelvis: { up: [0.2 * side, 0.95, 0.26], fwd: [0, -0.26, 0.96] },
    chest: { up: [0.62 * side, 0.76, 0.2], fwd: [0, -0.2, 1] },
    head: { up: [0.4 * side, 0.9, 0.12], fwd: [0, -0.1, 1] },
    ...wideLegs(side),
    armL: side > 0 ? onThigh(1) : overhead(-1),
    armR: side > 0 ? overhead(1) : onThigh(-1),
    at: [side * 0.138, -0.1],
    y: 0.716,
  };
};

/** Arms hanging loosely, a little away from the body (the way through the middle between two reaches). */
const looseL: Arm = { upper: [0.3, -0.95, 0.05], fore: [0.2, -0.95, 0.2] };
const looseR: Arm = { upper: [-0.3, -0.95, 0.05], fore: [-0.2, -0.95, 0.2] };

// ---------- foam roller ----------

const ROLLER_THIGH: Prop = { type: "roller", at: [0, 0.09], axis: "x" };

/** Lying on the LEFT side (belly toward +X), propped on the planted left forearm, the left thigh on the roller. `slide` = how far the body has moved headward. */
const thighRoll = (slide: number, y: number, legSlope: number): Pose => ({
  pelvis: { up: [0, 0.27, -1], fwd: [1, 0, 0] },
  chest: { up: [0, 0.36, -1], fwd: [1, -0.3, 0] },
  head: { up: [0, 0.55, -1], fwd: [1, -0.15, 0] },
  legL: { thigh: [0, -legSlope, 1], shank: [0, -legSlope, 1], foot: [1, 0, 0.15] },
  legR: { ankle: { floor: [0.32, 0.32] }, bend: [0.4, 1, 0.1] }, // top leg crossed in front, foot flat on the floor
  armL: { wrist: { floor: [0.21, -0.63] }, bend: [0, -1, 0], hand: [1, 0, -0.3] },
  armR: { wrist: [0.22, 0.185, -0.5], bend: [0.3, 0.3, -1], hand: [0, -1, 0] }, // fingertips on the floor in front of the chest
  at: [0, -slide],
  y,
});

const ROLLER_HIP: Prop = { type: "roller", at: [-0.1, -0.04], axis: "x" };

/** Half prone on the left front of the hip, on both planted forearms, the right knee pulled out to the side. */
const hipRoll = (slide: number, y: number): Pose => ({
  pelvis: { up: [0, 0.03, -1], fwd: [0.7, -0.7, 0] },
  chest: { up: [0, 0.03, -1], fwd: [0, -1, 0] },
  head: { up: [0, 0.4, -1], fwd: [0, -1, -0.4] },
  legL: { thigh: [0, -0.2, 1], shank: [0, -0.2, 1], point: 60 },
  legR: { thigh: [0.66, -0.72, -0.1], shank: [-0.2, -0.03, 1], foot: [0.8, -0.1, 0.6] },
  armL: { wrist: { floor: [-0.15, -0.77] }, bend: [0, -1, 0] },
  armR: { wrist: { floor: [0.15, -0.77] }, bend: [0, -1, 0] },
  at: [0, -slide],
  y,
});

// ---------- pelvic circles ----------

/** The spine above a pelvis that has moved by [ox, oz]: it leans back toward the middle, so the head stays where it was. */
const overCentre = (ox: number, oz: number): Pick<Pose, "pelvis" | "chest" | "head"> => ({
  pelvis: { up: [-0.5 * ox, 1, -1.3 * oz], fwd: [0, 0, 1] },
  chest: { up: [-1.9 * ox, 1, -1.8 * oz], fwd: [0, 0, 1] },
  head: UPRIGHT,
});

/** Standing, feet planted hip-width, hands on the hips: the pelvis is `r` metres away from the middle, toward `deg` (0 = forward, 90 = left). */
const standCircle = (deg: number, r = 0.11): Pose => {
  const ox = r * Math.sin(rad(deg));
  const oz = r * Math.cos(rad(deg));
  return {
    ...overCentre(ox, oz),
    legL: { ankle: { floor: [0.1, 0] } },
    legR: { ankle: { floor: [-0.1, 0] } },
    armL: armHipL,
    armR: armHipR,
    at: [ox, oz],
    y: 0.928,
  };
};

/** Tall kneeling, knees planted hip-width: the thighs lean so that the pelvis is `r` metres away from above the knees. */
const kneelCircle = (deg: number, r = 0.1): Pose => {
  const ox = r * Math.sin(rad(deg));
  const oz = r * Math.cos(rad(deg));
  const thigh: [number, number, number] = [-ox, -Math.sqrt(0.44 * 0.44 - r * r), -oz];
  return {
    ...overCentre(ox, oz),
    legL: { thigh, shank: [0, -0.03, -1], point: 68 },
    legR: { thigh, shank: [0, -0.03, -1], point: 68 },
    armL: armHipL,
    armR: armHipR,
    anchor: "kneeL",
    at: [0.095, 0],
  };
};

export const anims: AnimSet = {
  "hs-beinheben-seitlage": { ...flow(5, [sideLift(0, 0.17), sideLift(35, 0.17)], 1, 0.5), camera: { az: -70, el: 12 }, spots: ["hipSideL", "gluteL"] },
  "hs-beinheben-seitlage-liftoff": {
    ...flow(6, [sideLiftoff(30), sideLiftoff(21), sideLiftoff(21), sideLiftoff(21)]), // lift, hold (two beats), lower
    camera: { az: 165, el: 14 },
    spots: ["hipSideL", "gluteL"],
  },
  "hs-beinheben-seitlage-wand": {
    ...flow(6, [sideLift(0, 0.07), sideLift(35, 0.07)], 1, 0.5),
    camera: { az: -70, el: 14 },
    spots: ["hipSideL", "gluteL"],
    props: [WALL_BEHIND],
  },
  "hs-ausfallschritt-seitlich": {
    ...flow(6, [wideStand(claspL, claspR), sideLunge(1), wideStand(claspL, claspR), sideLunge(-1)]),
    camera: { az: 22, el: 12 },
    spots: ["hipSideL", "gluteL", "innerThighR"],
  },
  "hs-ausfallschritt-seitlich-arm": {
    ...flow(6, [wideStand(looseL, looseR), sideLungeReach(1), wideStand(looseL, looseR), sideLungeReach(-1)]),
    camera: { az: 15, el: 12 },
    spots: ["flankR", "innerThighR", "hipSideL"],
  },
  "hs-rolle-oberschenkel-aussen": {
    ...flow(8, [thighRoll(0, 0.35, 0.2), thighRoll(0.25, 0.353, 0.14)], 0),
    camera: { az: 95, el: 14 },
    spots: ["outerThighL"],
    props: [ROLLER_THIGH],
  },
  "hs-rolle-oberschenkel-aussen-tfl": {
    ...flow(6, [hipRoll(0, 0.303), hipRoll(0.08, 0.31)], 0),
    camera: { az: -75, el: 16 },
    spots: ["hipSideL"],
    props: [ROLLER_HIP],
  },
  "hs-hueftkreis-stand": {
    ...flow(4, [standCircle(90), standCircle(0), standCircle(-90), standCircle(180)], 0),
    camera: { az: 25, el: 20 },
    spots: ["hipSideL", "hipSideR", "lowBack"],
  },
  "hs-hueftkreis-stand-kniend": {
    ...flow(4, [kneelCircle(90), kneelCircle(0), kneelCircle(-90), kneelCircle(180, 0.12)], 0),
    camera: { az: 25, el: 20 },
    spots: ["hipSideL", "hipSideR", "flankL"],
  },
};
