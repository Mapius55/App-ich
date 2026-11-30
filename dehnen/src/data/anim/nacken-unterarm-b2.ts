// Neck and forearm exercises (group nacken-unterarm, part b2).
import { armDownL, armDownR, BASES, CHAIR, flat, flow, hold, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";
import type { Vec } from "../../figure/vec.ts";

const stand: Pose = withPose(BASES.stand, { anchor: "ankleR" });

// head frame: turned `yaw` degrees to the figure's left (negative = right), flexed forward `flex` degrees, tilted `tilt` (negative = right ear down)
const headAt = (yaw: number, flex = 0, tilt = 0) => {
  const f = flat(yaw);
  const c = Math.cos((flex * Math.PI) / 180);
  const s = Math.sin((flex * Math.PI) / 180);
  const fwd: Vec = [f[0] * c, -s, f[2] * c];
  const up: Vec = [f[0] * s, c, f[2] * s];
  if (!tilt) return { up, fwd };
  const t = (tilt * Math.PI) / 180;
  return { up: [up[0] + Math.sin(t) * (-fwd[2]), up[1], up[2] + Math.sin(t) * fwd[0]] as Vec, fwd };
};
const sideBend = (deg: number) => ({ up: [-Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180), 0] as Vec, fwd: [0, 0, 1] as Vec });

// --- side neck stretch (standing / chair): same head and arm, different base ---
const neckSide = (base: Pose, bend: number, lean: number): Pose =>
  withPose(base, {
    chest: lean ? sideBend(lean) : undefined,
    head: sideBend(bend),
    armL: { upper: [0.26, -0.97, 0], fore: [0.24, -0.97, 0.02] },
  });
const chairStart: Pose = withPose(BASES.chairSit, { armL: { upper: [0.2, -1, 0], fore: [0.12, -1, 0.02] } });
const chairEnd: Pose = withPose(neckSide(BASES.chairSit, 38, 8), {
  armL: { upper: [0.3, -0.95, 0], fore: [0.25, -0.95, 0.02] },
  armR: { wrist: { at: "head", offset: [0.15, 0.14, 0] }, bend: [-1, 0.2, 0], hand: [1, 0, 0] },
});

// --- levator scapulae: left hand on the lower back, head turned right and flexed, right hand on the head ---
const backHand = { wrist: { at: "pelvis", offset: [0.1, 0.12, -0.17] }, bend: [0.7, 0, -0.7] } as const;
const levStart: Pose = withPose(stand, { armL: backHand, armR: { upper: [-0.4, -0.9, 0], fore: [-0.3, -0.9, 0.1] } });
const levEnd: Pose = withPose(stand, {
  head: headAt(-45, 40),
  armL: backHand,
  armR: { wrist: { at: "head", offset: [-0.1, 0.03, -0.12] }, bend: [-0.8, 0.1, 0.6] },
});

const WALL_Z = 0.3;
const wallStart: Pose = withPose(stand, { armL: { upper: [0.4, -0.9, 0.1], fore: [0.3, -0.9, 0.1] } });
const wallEnd: Pose = withPose(stand, {
  pelvis: { up: [0, 1, 0.07], fwd: [0, -0.07, 1] },
  chest: { up: [0, 1, 0.07], fwd: [0, -0.07, 1] },
  head: headAt(-45, 40),
  armL: { upper: [0.1, 0.8, 0.55], fore: [-0.5, -0.3, -0.8] },
});

// --- neck rotation / half circle, sitting cross-legged ---
const sit = (head: Pose["head"]): Pose => withPose(BASES.crossSit, { head });
const sitCentre = sit(UPRIGHT);

// --- chin tuck: the head glides back over the shoulders ---
const poke: Pose = withPose(stand, { chest: { up: [0, 0.99, 0.12], fwd: [0, -0.12, 1] }, head: UPRIGHT });
const tuck: Pose = withPose(stand, { head: { up: [0, 0.99, -0.05], fwd: [0, -0.05, 1] } });

// --- forearm stretches: the left arm forward, the right hand pulls the left hand ---
const armFront = (hand: Vec) => ({ upper: [0.15, -0.3, 0.9] as Vec, fore: [-0.55, -0.05, 0.7] as Vec, hand });
const rightPull: Pose["armR"] = { wrist: { at: "handL", offset: [0, 0.03, 0.08] }, bend: [-0.4, -0.8, 0.3] };
const forearmStart = (palmUp: boolean): Pose => withPose(stand, { armL: armFront(palmUp ? [0, 0.05, 1] : [0, -0.05, 1]), armR: armDownR });
const forearmEnd = (hand: Vec): Pose => withPose(stand, { armL: armFront(hand), armR: rightPull });

// --- joined hands: in front of the chest, then pushed forward with the palms out ---
const joinStart: Pose = withPose(stand, {
  armL: { wrist: { at: "chest", offset: [0.04, -0.06, 0.2] }, bend: [0.6, -0.8, 0] },
  armR: { wrist: { at: "chest", offset: [-0.04, -0.06, 0.2] }, bend: [-0.6, -0.8, 0] },
});
const joinEnd: Pose = withPose(stand, {
  armL: { upper: [0.08, 0, 1], fore: [0.02, 0, 1], hand: [-0.1, -0.9, 0.4] },
  armR: { upper: [-0.08, 0, 1], fore: [-0.02, 0, 1], hand: [0.1, -0.9, 0.4] },
});

// --- fist variant ---
const fistStart: Pose = withPose(stand, { armL: { upper: [0.05, -0.7, 0.72], fore: [0.02, -0.7, 0.72] }, armR: armDownR });
const fistEnd: Pose = withPose(stand, {
  armL: { upper: [-0.05, -0.85, 0.52], fore: [-0.5, -0.75, 0.4], hand: [0.6, -0.6, 0.3] },
  armR: { wrist: { at: "handL", offset: [-0.03, 0.08, 0.06] }, bend: [-0.4, -0.8, 0.3] },
});

export const anims: AnimSet = {
  "nu-nacken-seitlich": { ...hold(stand, neckSide(stand, 32, 0)), camera: { az: 12, el: 8 }, spots: ["neckSideL", "shoulderL"] },
  "nu-nacken-seitlich-stuhl": {
    ...hold(chairStart, chairEnd),
    camera: { az: 15, el: 12 },
    spots: ["neckSideL", "shoulderL"],
    props: [CHAIR],
  },
  "nu-schulterblattheber": { ...hold(levStart, levEnd), camera: { az: 35, el: 12 }, spots: ["neckBack", "upperBack"] },
  "nu-schulterblattheber-wand": {
    ...hold(wallStart, wallEnd),
    camera: { az: 70, el: 10 },
    spots: ["neckSideL", "upperBack"],
    props: [{ type: "wall", axis: "z", at: WALL_Z, faces: -1 }],
  },
  "nu-nackendrehung": {
    ...flow(8, [sitCentre, sit(headAt(70)), sitCentre, sit(headAt(-70))], 0, 0.5),
    camera: { az: 15, el: 14 },
    spots: ["neckSideL", "neckSideR"],
  },
  "nu-nacken-halbkreis": {
    ...flow(8, [sit(headAt(60)), sit(headAt(0, 45)), sit(headAt(-60)), sit(headAt(0, 45))], 1),
    camera: { az: 20, el: 14 },
    spots: ["neckBack", "upperBack"],
  },
  "nu-kinn-einziehen": { ...flow(6, [poke, tuck], 1, 0.7), camera: { az: 90, el: 6 }, spots: ["neckFront", "neckBack"] },
  "nu-kinn-einziehen-wand": {
    ...flow(6, [poke, tuck], 1, 0.7),
    camera: { az: 90, el: 6 },
    spots: ["neckFront", "neckBack"],
    props: [{ type: "wall", axis: "z", at: -0.14, faces: 1 }],
  },
  "nu-unterarmbeuger": {
    ...hold(forearmStart(true), forearmEnd([0, -0.95, 0.2])),
    camera: { az: 55, el: 10 },
    spots: ["forearmL", "wristL"],
  },
  "nu-unterarmbeuger-verschraenkt": { ...hold(joinStart, joinEnd), camera: { az: 50, el: 10 }, spots: ["forearmL", "forearmR"] },
  "nu-unterarmstrecker": {
    ...hold(forearmStart(false), forearmEnd([0, -0.8, -0.5])),
    camera: { az: 40, el: 10 },
    spots: ["forearmL", "wristL"],
  },
  "nu-unterarmstrecker-faust": { ...hold(fistStart, fistEnd), camera: { az: 40, el: 10 }, spots: ["forearmL", "wristL"] },
};
