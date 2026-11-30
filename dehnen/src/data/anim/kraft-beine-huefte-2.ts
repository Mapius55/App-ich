// Strength: legs and hips, part 2 (split squats, step-up, single-leg hinge, balance, wall sit, calves, shins).
import { armDownL, armDownR, armHipL, armHipR, BASES, flow, hold, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Frame, Pose } from "../../figure/pose.ts";

const FLAT: [number, number, number] = [0, 0, 1];

// --- split stance: LEFT foot flat in front (anchor, [0,0]), right foot 90 cm behind on the ball of the foot ---
const splitRightBack = { ankle: [-0.18, 0.17, -0.9] as [number, number, number], bend: [0, -1, -0.15] as [number, number, number], point: 60 };
const splitTop: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: sag(33), shank: sag(25), foot: FLAT },
  legR: splitRightBack,
  armL: armHipL,
  armR: armHipR,
  anchor: "ankleL",
  at: [0, 0],
};
const splitBottom: Pose = withPose(splitTop, {
  legL: { thigh: [0, -0.04, 1], shank: [0, -1, -0.05], foot: FLAT },
});

// --- backward lunge: the right foot starts beside the left, steps back ---
const lungeStart: Pose = withPose(splitTop, {
  legL: { thigh: [0.04, -1, 0], shank: [0, -1, 0], foot: FLAT },
  legR: { ankle: { floor: [-0.2, 0] } },
});

// --- Bulgarian split squat: right instep on the chair behind ---
const CHAIR_BACK = { type: "box", at: [-0.12, -0.92], size: [0.46, 0.43, 0.44] } as const;
const bulgRight = { ankle: [-0.12, 0.47, -0.85] as [number, number, number], bend: [0, -1, -0.2] as [number, number, number], foot: [0, -0.15, -1] as [number, number, number] };
const bulgTop: Pose = withPose(splitTop, { legR: bulgRight });
const bulgBottom: Pose = withPose(splitBottom, {
  legR: bulgRight,
  pelvis: { up: [0, 0.97, 0.26], fwd: [0, -0.26, 0.97] },
  chest: { up: [0, 0.97, 0.26], fwd: [0, -0.26, 0.97] },
  head: UPRIGHT,
});

// --- step-up onto a 40 cm step ---
const STEP = { type: "box", at: [-0.09, 0.1], size: [0.5, 0.4, 0.4] } as const;
const stepStart: Pose = {
  pelvis: { up: [0, 0.98, 0.18], fwd: [0, -0.18, 0.98] },
  chest: { up: [0, 0.96, 0.27], fwd: [0, -0.27, 0.96] },
  head: UPRIGHT,
  legL: { thigh: [0, 0.04, 1], shank: [0, -1, 0], foot: FLAT },
  legR: { ankle: [-0.18, 0.08, -0.36], bend: [0, 0, 1], foot: FLAT },
  armL: armHipL,
  armR: armHipR,
  anchor: "ankleL",
  at: [0, 0],
};
const stepTop: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: [0.02, -1, 0], shank: [0, -1, 0], foot: FLAT },
  legR: { ankle: [-0.2, 0.49, 0.03], bend: [0, 0, 1], foot: FLAT },
  armL: armHipL,
  armR: armHipR,
  anchor: "ankleL",
  at: [0, 0],
};

const stepMid: Pose = withPose(stepStart, {
  pelvis: { up: [0, 0.99, 0.1], fwd: [0, -0.1, 0.99] },
  chest: UPRIGHT,
  legL: { thigh: [0, -0.5, 0.87], shank: [0, -1, 0.12], foot: FLAT },
  legR: { ankle: [-0.2, 0.6, -0.26], bend: [0, 0, 1], foot: FLAT },
});

// --- single-leg hinge (Romanian deadlift): left leg stands, right leg lifts back, torso tips forward ---
const hingeUp = (wall: boolean): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: sag(12), shank: sag(-3), foot: FLAT },
  legR: { thigh: [-0.04, -1, -0.02], shank: [-0.03, -1, -0.12], foot: [0, 0, 1] },
  armL: wall ? armHipL : armDownL,
  armR: wall ? { wrist: [-0.5, 1.0, 0.12], bend: [-0.4, -0.5, -0.8] } : armDownR,
  anchor: "ankleL",
  at: [0, 0],
});
const hingeDown = (wall: boolean): Pose => ({
  pelvis: { up: [0, 0.12, 1], fwd: [0, -1, 0.12] },
  chest: { up: [0, 0.12, 1], fwd: [0, -1, 0.12] },
  head: { up: [0, 0.5, 1], fwd: [0, -1, 0.5] },
  legL: { thigh: sag(12), shank: sag(-3), foot: FLAT },
  legR: { thigh: [-0.04, 0.02, -1], shank: [-0.04, 0.02, -1], point: 30 },
  armL: wall ? armHipL : { upper: [0.03, -1, 0.05], fore: [0.03, -1, 0.05] },
  armR: wall ? { wrist: [-0.5, 0.88, 0.62], bend: [-0.4, -0.6, -0.3] } : { upper: [-0.03, -1, 0.05], fore: [-0.03, -1, 0.05] },
  anchor: "ankleL",
  at: [0, 0],
});
const WALL_RIGHT = { type: "wall", axis: "x", at: -0.55, faces: 1 } as const;

// --- single-leg stand: right knee lifts to hip height ---
const oneLegStand: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: sag(9), shank: sag(-5), foot: FLAT },
  legR: { thigh: [-0.04, 0, 1], shank: [-0.02, -1, 0.05], foot: [0, 0, 1] },
  armL: armHipL,
  armR: armHipR,
  anchor: "ankleL",
  at: [0, 0],
};
const oneLegStart: Pose = withPose(BASES.stand, { armL: armHipL, armR: armHipR, anchor: "ankleL", at: [0, 0] });

// --- wall sit: back on the wall behind (z = -0.55), feet 55 cm in front of it ---
const wallBehind = { type: "wall", axis: "z", at: -0.55, faces: 1 } as const;
const wallSitStart: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: sag(28), shank: sag(28), foot: FLAT },
  legR: { thigh: [-0.04, -0.88, 0.47], shank: sag(28), foot: FLAT },
  armL: armDownL,
  armR: armDownR,
  anchor: "ankleL",
  at: [0, 0],
};
const wallSitEnd: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: [0.06, -0.03, 1], shank: [0, -1, 0], foot: FLAT },
  legR: { thigh: [-0.06, -0.03, 1], shank: [0, -1, 0], foot: FLAT },
  armL: { wrist: { at: "kneeL", offset: [0, 0.09, -0.14] }, bend: [0.5, -0.2, -0.8] },
  armR: { wrist: { at: "kneeR", offset: [0, 0.09, -0.14] }, bend: [-0.5, -0.2, -0.8] },
  anchor: "ankleL",
  at: [0, 0],
};

// --- calf raises: the toes (ball of the foot) stay, the heels rise ---
const WALL_FRONT = { type: "wall", axis: "z", at: 0.36, faces: -1 } as const;
const calfRaise = (up: boolean): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: [0.04, -1, 0], shank: [0, -1, 0], point: up ? 55 : 0 },
  legR: { thigh: [-0.04, -1, 0], shank: [0, -1, 0], point: up ? 55 : 0 },
  armL: { wrist: [0.2, 1.2, 0.33], bend: [0.5, -0.5, -0.4] },
  armR: { wrist: [-0.2, 1.2, 0.33], bend: [-0.5, -0.5, -0.4] },
  anchor: "toeL",
  at: [0, 0],
});

// --- single-leg calf raise on the edge of a step, wall on the right ---
const STEP_CALF = { type: "box", at: [0.05, 0.1], size: [0.5, 0.15, 0.5] } as const;
const calfOne = (point: number): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: [0.04, -1, 0], shank: [0, -1, 0], point },
  legR: { thigh: [-0.04, -1, -0.05], shank: [0, 0.3, -1], point: 40 },
  armL: armDownL,
  armR: { wrist: [-0.5, 1.5, 0.1], bend: [-0.4, -0.5, -0.8] },
  anchor: "toeL",
  at: [0, 0],
});

// --- shin raises leaning on a wall behind ---
const wallLean = { type: "wall", axis: "z", at: -0.4, faces: 1 } as const;
const shinPose = (up: boolean): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: sag(20), shank: sag(20), foot: up ? [0, 0.36, 0.93] : FLAT },
  legR: { thigh: sag(20), shank: sag(20), foot: up ? [0, 0.36, 0.93] : FLAT },
  armL: armDownL,
  armR: armDownR,
  anchor: "heelL",
  at: [0, 0],
});

export const anims: AnimSet = {
  "kb-split-squat": { ...flow(4, [splitTop, splitBottom], 1, 0.3), camera: { az: 80, el: 10 }, spots: ["quadL", "gluteL", "hipFrontR"] },
  "kb-ausfallschritt-rueck": {
    ...flow(5, [lungeStart, splitTop, splitBottom, splitTop], 2),
    camera: { az: 80, el: 10 },
    spots: ["quadL", "gluteL", "hipSideL"],
  },
  "kb-split-squat-bulgarisch": {
    ...flow(5, [bulgTop, bulgBottom], 1, 0.2),
    camera: { az: 75, el: 10 },
    spots: ["quadL", "gluteL", "hipFrontR"],
    props: [CHAIR_BACK],
  },
  "kb-step-up": { ...flow(5, [stepStart, stepMid, stepTop, stepMid], 2, 0.1), camera: { az: 80, el: 10 }, spots: ["gluteL", "quadL", "hipSideL"], props: [STEP] },
  "kb-kreuzheben-einbeinig-wand": {
    ...flow(5, [hingeUp(true), hingeDown(true)], 1, 0.2),
    camera: { az: 35, el: 12 },
    spots: ["hamstringL", "gluteL", "hipSideL"],
    props: [WALL_RIGHT],
  },
  "kb-kreuzheben-einbeinig": {
    ...flow(5, [hingeUp(false), hingeDown(false)], 1, 0.2),
    camera: { az: 80, el: 12 },
    spots: ["hamstringL", "gluteL", "hipSideL"],
  },
  "kb-einbeinstand": { ...flow(6, [oneLegStart, oneLegStand, oneLegStand]), camera: { az: 20, el: 10 }, spots: ["hipSideL", "gluteL", "footL"] },
  "kb-wandsitz": { ...hold(wallSitStart, wallSitEnd), camera: { az: 75, el: 10 }, spots: ["quadL", "quadR"], props: [wallBehind] },
  "kb-wadenheben": { ...flow(4, [calfRaise(false), calfRaise(true)], 1, 0.3), camera: { az: 70, el: 10 }, spots: ["calfL", "calfR"], props: [WALL_FRONT] },
  "kb-wadenheben-einbeinig": {
    ...flow(5, [calfOne(0), calfOne(-15), calfOne(50)], 2),
    camera: { az: 50, el: 10 },
    spots: ["calfL", "ankleL"],
    props: [STEP_CALF, WALL_RIGHT],
  },
  "kb-schienbeinheben": { ...flow(3, [shinPose(false), shinPose(true)], 1), camera: { az: 75, el: 10 }, spots: ["shinL", "shinR"], props: [wallLean] },
};
