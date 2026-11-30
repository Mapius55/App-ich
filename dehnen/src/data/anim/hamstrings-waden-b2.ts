// Hamstrings and calves, part 2: supine, standing heel-forward, long sitting, wall sit, pyramid.
import { armDownL, armDownR, armHipL, armHipR, BASES, CHAIR, flat, flow, hold, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";
import type { Vec } from "../../figure/vec.ts";

const rad = (d: number) => (d * Math.PI) / 180;
/** Direction in the supine plane: 0 = along the floor toward the feet, 90 = straight up, 180 = toward the head. */
const flex = (deg: number): Vec => [0, Math.sin(rad(deg)), Math.cos(rad(deg))];

// --- supine: right leg long, left leg up, hands behind the left thigh ---
const supineLeg = (thigh: Vec, shank: Vec, extra: Partial<Pose> = {}): Pose => ({
  ...BASES.supine,
  legL: { thigh, shank },
  armL: { wrist: { at: "kneeL", offset: [0.06, -0.1, -0.09] }, bend: [0.6, -0.4, -0.3] },
  armR: { wrist: { at: "kneeL", offset: [-0.06, -0.1, -0.09] }, bend: [-0.6, -0.4, -0.3] },
  ...extra,
});
const rqStart = supineLeg(flex(92), flex(2));
const rqEnd = supineLeg(flex(100), flex(100));
const rqBent = supineLeg(flex(92), flex(2));
const rqStraight = supineLeg(flex(96), flex(96));

// --- supine with strap around the left foot ---
const strapPose = (leg: number, toes: number, wristOff: Vec): Pose => ({
  ...BASES.supine,
  legL: { thigh: flex(leg), shank: flex(leg), point: toes },
  armL: { wrist: { at: "shoulderL", offset: [0.02, wristOff[1], wristOff[2]] }, bend: [0.4, -0.2, -0.3] },
  armR: { wrist: { at: "shoulderR", offset: [-0.02, wristOff[1], wristOff[2]] }, bend: [-0.4, -0.2, -0.3] },
});
const bandProps = [
  { type: "band" as const, a: { at: "ankleL" as const }, b: { at: "handL" as const } },
  { type: "band" as const, a: { at: "ankleL" as const }, b: { at: "handR" as const } },
];

// --- standing, left heel forward ---
const heelStart: Pose = withPose(BASES.stand, {
  legL: { thigh: sag(14), shank: sag(14), point: -35 },
  anchor: "ankleR",
});
const heelEnd: Pose = {
  pelvis: { up: [0, 0.82, 0.57], fwd: [0, -0.57, 0.82] },
  chest: { up: [0, 0.72, 0.7], fwd: [0, -0.7, 0.72] },
  head: { up: [0, 0.85, 0.52], fwd: [0, -0.52, 0.85] },
  legL: { thigh: sag(36), shank: sag(36), point: -40 },
  legR: { thigh: sag(35), shank: sag(-5) },
  armL: { wrist: { at: "kneeR", offset: [0.05, 0.1, 0.0] }, bend: [0.5, 0.1, -0.7] },
  armR: { wrist: { at: "kneeR", offset: [-0.05, 0.1, 0.0] }, bend: [-0.5, 0.1, -0.7] },
  anchor: "ankleR",
};

// --- standing, left heel on a chair ---
const chairProps = [{ type: "box" as const, at: [0.09, 0.98] as [number, number], size: [0.46, 0.43, 0.44] as [number, number, number] }];
const chairLeg = { thigh: sag(62), shank: sag(62), point: -25 };
const chairStart: Pose = {
  pelvis: UPRIGHT,
  legL: chairLeg,
  legR: { thigh: [-0.04, -1, 0], shank: [0, -1, 0] },
  armL: armHipL,
  armR: armHipR,
  anchor: "ankleR",
};
const chairEnd: Pose = {
  pelvis: { up: [0, 0.9, 0.42], fwd: [0, -0.42, 0.9] },
  chest: { up: [0, 0.82, 0.57], fwd: [0, -0.57, 0.82] },
  head: { up: [0, 0.9, 0.42], fwd: [0, -0.42, 0.9] },
  legL: chairLeg,
  legR: { thigh: [-0.04, -1, 0], shank: [0, -1, 0] },
  armL: { wrist: { at: "kneeL", offset: [0.03, 0.12, -0.15] }, bend: [1, 0.2, -0.2] },
  armR: { wrist: { at: "kneeL", offset: [-0.05, 0.09, -0.15] }, bend: [-0.5, 0.1, -0.7] },
  anchor: "ankleR",
};

// --- long sitting forward fold ---
const foldLong: Pose = {
  ...BASES.longSit,
  pelvis: { up: [0, 0.9, 0.42], fwd: [0, -0.42, 0.9] },
  chest: { up: [0, 0.64, 0.77], fwd: [0, -0.77, 0.64] },
  head: { up: [0, 0.7, 0.7], fwd: [0, -0.7, 0.7] },
  armL: { wrist: { at: "ankleL", offset: [0.02, 0.09, -0.06] }, bend: [0.7, 0.3, 0] },
  armR: { wrist: { at: "ankleR", offset: [-0.02, 0.09, -0.06] }, bend: [-0.7, 0.3, 0] },
};

// --- single-leg long sit: left leg long, right knee out, sole at the inner left thigh ---
const oneLegBase: Pose = {
  ...BASES.longSit,
  legL: { thigh: [0.05, -0.04, 1], shank: [0, -0.02, 1] },
  legR: { thigh: [-0.8, -0.02, 0.6], shank: [0.85, -0.02, -0.3], foot: [0.2, 0, 1] },
};
const oneLegEnd: Pose = {
  ...oneLegBase,
  pelvis: { up: [0, 0.9, 0.42], fwd: [0, -0.42, 0.9] },
  chest: { up: [0, 0.64, 0.77], fwd: [0, -0.77, 0.64] },
  head: { up: [0, 0.75, 0.66], fwd: [0, -0.66, 0.75] },
  armL: { wrist: { at: "ankleL", offset: [0.04, 0.09, -0.18] }, bend: [0.7, 0.3, 0] },
  armR: { wrist: { at: "ankleL", offset: [-0.04, 0.09, -0.18] }, bend: [-0.7, 0.3, 0] },
};

// --- wall sit with arm raise ---
const wallArms = (a: Vec, b: Vec): Pose => ({
  ...BASES.longSit,
  legL: { thigh: [0.05, -0.04, 1], shank: [0, -0.02, 1], point: -30 },
  legR: { thigh: [-0.05, -0.04, 1], shank: [0, -0.02, 1], point: -30 },
  armL: { upper: [0.05 + a[0], a[1], a[2]], fore: [0.05 + b[0], b[1], b[2]] },
  armR: { upper: [-0.05 - a[0], a[1], a[2]], fore: [-0.05 - b[0], b[1], b[2]] },
});
const wallDown = withPose(BASES.longSit, {
  legL: { thigh: [0.05, -0.04, 1], shank: [0, -0.02, 1], point: -30 },
  legR: { thigh: [-0.05, -0.04, 1], shank: [0, -0.02, 1], point: -30 },
  armL: armDownL,
  armR: armDownR,
});
const wallMid = wallArms(sag(90), sag(90));
const wallUp = wallArms([0, 1, 0.12], [0, 1, 0.12]);

// --- pyramid ---
const pyr = (torso: boolean): Pose => ({
  pelvis: torso ? { up: [0, 0.77, 0.64], fwd: [0, -0.64, 0.77] } : UPRIGHT,
  chest: torso ? { up: [0, 0.26, 0.97], fwd: [0, -0.97, 0.26] } : UPRIGHT,
  head: torso ? { up: [0, 0.4, 0.9], fwd: [0, -0.9, 0.4] } : UPRIGHT,
  legL: { thigh: sag(24), shank: sag(24), foot: [0.1, 0, 1] },
  legR: { thigh: sag(-24), shank: sag(-24), foot: [-0.15, 0, 1] },
  armL: torso ? { wrist: { at: "kneeL", offset: [0.04, 0.1, 0.08] }, bend: [0.7, 0.3, 0] } : armHipL,
  armR: torso ? { wrist: { at: "kneeL", offset: [-0.04, 0.1, 0.08] }, bend: [-0.7, 0.3, 0] } : armHipR,
  anchor: "ankleR",
});

export const anims: AnimSet = {
  "hw-rueckenlage": { ...hold(rqStart, rqEnd), camera: { az: 90, el: 14 }, spots: ["hamstringL", "kneeBackL"] },
  "hw-rueckenlage-band": {
    ...hold(strapPose(45, 0, [0, 0.3, 0.3]), strapPose(85, -40, [0, 0.5, 0.1])),
    camera: { az: 90, el: 14 },
    spots: ["hamstringL", "calfL"],
    props: bandProps,
  },
  "hw-rueckenlage-dynamisch": { ...flow(4, [rqBent, rqStraight], 1, 0.2), camera: { az: 90, el: 14 }, spots: ["hamstringL"] },
  "hw-stand-ferse-vorn": { ...hold(heelStart, heelEnd), camera: { az: 70, el: 10 }, spots: ["hamstringL"] },
  "hw-stand-ferse-vorn-stuhl": {
    ...hold(chairStart, chairEnd),
    camera: { az: 80, el: 10 },
    spots: ["hamstringL", "kneeBackL"],
    props: chairProps,
  },
  "hw-langsitz-vorbeuge": {
    ...hold(BASES.longSit, foldLong),
    camera: { az: 90, el: 14 },
    spots: ["hamstringL", "hamstringR", "lowBack"],
  },
  "hw-langsitz-einbeinig": {
    ...hold(withPose(oneLegBase, { chest: UPRIGHT, armR: { wrist: { at: "kneeR", offset: [0.08, 0.09, -0.08] }, bend: [-0.7, 0, -0.5] } }), oneLegEnd),
    camera: { az: 60, el: 14 },
    spots: ["hamstringL", "lowBack"],
  },
  "hw-langsitz-wand": {
    ...flow(8, [wallDown, wallMid, wallUp, wallMid], 2),
    camera: { az: 60, el: 12 },
    spots: ["hamstringL", "hamstringR", "upperBack"],
    props: [{ type: "wall", axis: "z", at: -0.14, faces: 1 }],
  },
  "hw-pyramide": { ...hold(pyr(false), pyr(true)), camera: { az: 85, el: 10 }, spots: ["hamstringL", "calfL"] },
};
void flat;
void CHAIR;
