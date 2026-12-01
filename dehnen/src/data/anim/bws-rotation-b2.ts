// Rotation and thoracic mobility: book opening, arm circles, thread the needle, quadruped / heel-sit rotation, paddle rotation.
import { BASES, flow, hold, UP, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { Anim, AnimSet, Arm, Frame, Pose } from "../../figure/pose.ts";
import { add, cross, mul, norm, rot, type Vec } from "../../figure/vec.ts";

/** Turn a spine frame about its own up axis: positive = to the figure's left. */
const twist = (up: Vec, fwd0: Vec, deg: number): Frame => ({ up, fwd: rot(fwd0, up, deg) });
/** The figure's left axis of a frame. */
const leftOf = (f: Frame): Vec => norm(cross(f.up, f.fwd));

// ---------------- side lying (lying on the right side, head toward -Z, belly toward -X) ----------------
const SL_UP: Vec = [0, 0.16, -1];
const SL_FWD: Vec = [-1, 0, 0];
const sideLying = (open: number, armL: Arm, armR: Arm): Pose => {
  const chest = twist(SL_UP, SL_FWD, open);
  return {
    pelvis: { up: [0, 0.1, -1], fwd: SL_FWD },
    chest,
    head: { up: [0, 0, -1], fwd: rot(SL_FWD, [0, 0, -1], open * 1.05) },
    // hips and knees bent 90 degrees, knees and feet stacked
    legL: { thigh: [-1, -0.03, 0.04], shank: [0, 0, 1], foot: [-1, 0, 0] },
    legR: { thigh: [-1, 0, 0.04], shank: [0, 0, 1], foot: [-1, 0, 0] },
    armL,
    armR,
  };
};
const armsForwardR: Arm = { upper: [-1, 0, 0], fore: [-1, 0, 0] };
const armsForwardL: Arm = { upper: [-1, -0.45, 0.05], fore: [-1, -0.1, 0.05] };
const armOnKnee: Arm = { upper: [-0.55, 0.1, 0.8], fore: [-0.65, 0.25, 0.7], hand: [-0.6, 0, 0.8] }; // right hand rests on the left thigh by the knee
const armTee: Arm = { upper: [1, -0.12, 0], fore: [1, -0.1, 0], hand: [1, 0.3, 0] };
const armUpL: Arm = { upper: [-0.05, 1, 0], fore: [-0.05, 1, 0] };

const bookStart = sideLying(0, armsForwardL, armsForwardR);
const bookMid = sideLying(30, armUpL, armsForwardR);
const bookEnd = sideLying(68, armTee, armsForwardR);
const bookHeld = sideLying(70, armTee, armOnKnee);

// the loop: 2.5 s open, 0.5 s pause, 2.5 s back, 0.5 s pause
const bookFrames: Pick<Anim, "frames" | "main"> = {
  frames: [
    { pose: bookStart, move: 1.25, hold: 0.5 },
    { pose: bookMid, move: 1.25, hold: 0 },
    { pose: bookEnd, move: 1.25, hold: 0.5 },
    { pose: bookMid, move: 1.25, hold: 0 },
  ],
  main: 2,
};

// arm circle: the left arm flat around the shoulder, seen from above: forward -> overhead -> behind -> hip -> forward
const circle = (d: Vec, open: number): Pose => sideLying(open, { upper: d, fore: d, hand: d }, armOnKnee);
const circlePoses: Pose[] = [
  circle([-1, -0.3, 0], 0),
  circle([-0.7, -0.35, -0.7], 12),
  circle([0, -0.3, -1], 22),
  circle([0.7, -0.15, -0.7], 45),
  circle([1, -0.1, 0], 62),
  circle([0.8, 0.1, 0.55], 45),
  circle([0.35, 0.2, 1], 22),
  circle([-0.45, 0.05, 0.9], 8),
];

// ---------------- quadruped ----------------
const Q_UP: Vec = [0, 0.2, 1];
void Q_UP;
const Q_FWD: Vec = [0, -1, 0.2];
const quadArmR: Arm = { upper: [-0.04, -1, 0], fore: [-0.01, -1, 0], hand: [0, 0, 1] };
const quadArmLDown: Arm = { upper: [0.05, -1, 0], fore: [0.02, -1, 0], hand: [0, 0, 1] };

// thread the needle: the left arm lies under the chest to the right, the left shoulder lowers
const needle: Pose = (() => {
  const chest = twist([0, -0.6, 1], [0, -1, 0.1], -42);
  return {
    ...BASES.quadruped,
    chest,
    head: { up: [0, -0.5, 1], fwd: rot([0, -1, 0.1], [0, -0.5, 1], -50) },
    armL: { upper: [-1, -0.1, 0.05], fore: [-1, 0, 0.05], hand: [-1, 0, 0] },
    armR: { wrist: { floor: [-0.26, 0.5] }, bend: [-0.3, 1, -0.3] },
  };
})();
const needleStart: Pose = withPose(BASES.quadruped, { armL: quadArmLDown });
const needleReach: Pose = (() => {
  const chest = twist([0, 0.25, 1], [0, -1, 0.25], 55);
  return {
    ...BASES.quadruped,
    chest,
    head: { up: [0, 0.3, 1], fwd: norm([0.85, 0.35, 0.2]) },
    armL: { upper: [0.08, 1, 0], fore: [0.08, 1, 0], hand: [0, 1, 0] },
    armR: quadArmR,
  };
})();

// rotation with the hand behind the head: down = chest turned right, up = chest turned left
const handBehindHead = (chest: Frame, headFwd: Vec): Arm => ({
  wrist: { at: "head", offset: add(mul(headFwd, -0.1), [0, 0.03, 0]) },
  bend: leftOf(chest),
});
const quadRot = (deg: number): Pose => {
  const up: Vec = [0, 0.2, 1];
  const chest = twist(up, Q_FWD, deg);
  const headFwd = rot(norm([0, -1, 0.35]), up, deg);
  return {
    ...BASES.quadruped,
    chest,
    head: { up: up, fwd: headFwd },
    armL: handBehindHead(chest, headFwd),
    armR: quadArmR,
  };
};

// heel sit with the chest leaned forward, right forearm on the floor
const heelRot = (deg: number): Pose => {
  const up: Vec = norm([0, 0.5, 0.87]);
  const fwd0: Vec = norm([0, -0.87, 0.5]);
  const chest = twist(up, fwd0, deg);
  const headFwd = rot(norm([0, -0.8, 0.6]), up, deg);
  return {
    ...BASES.heelSit,
    pelvis: { up: norm([0, 0.8, 0.6]), fwd: norm([0, -0.6, 0.8]) },
    chest,
    head: { up, fwd: headFwd },
    armL: handBehindHead(chest, headFwd),
    armR: { wrist: { floor: [-0.27, 0.62] }, bend: [-0.2, -1, -0.3] },
  };
};

// ---------------- paddle rotation, kneeling ----------------
const paddleArms = { armL: { space: "body", upper: [0.75, -0.6, -0.25], fore: [0.45, 0.85, 0.15], hand: [1, 0, 0] }, armR: { space: "body", upper: [-0.75, -0.6, -0.25], fore: [-0.45, 0.85, 0.15], hand: [-1, 0, 0] } } satisfies Partial<Pose>;
const paddle = { type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.3, paddle: true } as const;

// half kneeling mirrored: right knee down, left foot forward (the left side is the front leg)
const halfKneelPaddle = (deg: number): Pose => ({
  pelvis: UPRIGHT,
  chest: { up: UP, fwd: rot([0, 0, 1], UP, deg) },
  legR: { thigh: [-0.02, -1, 0], shank: [0, -0.03, -1], point: 68 },
  legL: { ankle: { floor: [0.2, 0.46] } },
  ...paddleArms,
  anchor: "kneeR",
});
const tallKneelPaddle = (deg: number): Pose => ({
  pelvis: UPRIGHT,
  chest: { up: UP, fwd: rot([0, 0, 1], UP, deg) },
  legL: { thigh: [0.1, -1, 0], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.1, -1, 0], shank: [0, -0.03, -1], point: 68 },
  ...paddleArms,
});

export const anims: AnimSet = {
  "bw-buch-oeffnen": { ...bookFrames, camera: { az: 160, el: 35 }, spots: ["chestL", "upperBack"] },
  "bw-buch-oeffnen-gehalten": { ...hold(bookStart, bookHeld), camera: { az: 160, el: 35 }, spots: ["chestL", "midBack"] },
  "bw-armkreisen-seitlage": { ...flow(8, circlePoses, 4), camera: { az: 160, el: 35 }, spots: ["shoulderBackL", "chestL"] },
  "bw-nadeloehr": { ...hold(needleStart, needle), camera: { az: 35, el: 20 }, spots: ["shoulderBackL", "upperBack"] },
  "bw-nadeloehr-dynamisch": { ...flow(6, [needle, needleStart, needleReach, needleStart], 2), camera: { az: 35, el: 20 }, spots: ["upperBack", "shoulderBackL", "chestL"] },
  "bw-rotation-vierfuessler": {
    frames: [{ pose: quadRot(-15), move: 2, hold: 0 }, { pose: quadRot(48), move: 2, hold: 1 }],
    main: 1,
    camera: { az: 30, el: 25 },
    spots: ["midBack"],
  },
  "bw-rotation-fersensitz": {
    frames: [{ pose: heelRot(-15), move: 2, hold: 0 }, { pose: heelRot(45), move: 2, hold: 1 }],
    main: 1,
    camera: { az: 30, el: 25 },
    spots: ["midBack", "flankL"],
  },
  "bw-paddel-rotation-halbkniestand": {
    ...flow(5, [halfKneelPaddle(0), halfKneelPaddle(50)], 1, 0.5),
    camera: { az: 25, el: 20 },
    spots: ["midBack", "flankL", "gluteR"],
    props: [paddle],
  },
  "bw-paddel-rotation-kniestand": {
    ...flow(6, [tallKneelPaddle(0), tallKneelPaddle(45), tallKneelPaddle(0), tallKneelPaddle(-45)]),
    camera: { az: 25, el: 20 },
    spots: ["midBack", "flankL", "flankR"],
    props: [paddle],
  },
};
