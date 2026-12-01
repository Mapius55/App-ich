// Kraft Beine/Hüfte (part 1): bridges, hip thrust, clamshells, squats.
import { armDownL, armDownR, BASES, flow, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose, Prop } from "../../figure/pose.ts";

// --- bridge (both legs / single leg) ---
const BRIDGE_TOP = { pelvis: { up: [0, -0.3, -1], fwd: [0, 1, -0.3] }, head: { up: [0, 0.05, -1], fwd: [0, 1, 0.05] } } as const;
const bridgeDown: Pose = BASES.supineHook;
const bridgeUp: Pose = withPose(BASES.supineHook, {
  ...BRIDGE_TOP,
  legL: { thigh: [0.05, 0.3, 1], shank: [0, -1, 0], foot: [0, 0, 1] },
  legR: { thigh: [-0.05, 0.3, 1], shank: [0, -1, 0], foot: [0, 0, 1] },
});
const bridge1Down: Pose = withPose(BASES.supineHook, { legR: { thigh: [-0.05, 0.72, 0.7], shank: [-0.05, 0.72, 0.7] } });
const bridge1Up: Pose = withPose(bridgeUp, { legR: { thigh: [-0.05, 0.3, 1], shank: [-0.05, 0.3, 1] } });

// --- hip thrust with the upper back on a box ---
const BOX = { type: "box", at: [0, -0.92], size: [0.8, 0.43, 0.4] } as const;
const thrustArms = { armL: { upper: [0.3, -0.2, 1], fore: [0.1, -0.3, 1] }, armR: { upper: [-0.3, -0.2, 1], fore: [-0.1, -0.3, 1] } } as const;
const thrustDown: Pose = {
  pelvis: { up: [0, 0.8, -1], fwd: [0, 1, 0.8] },
  head: { up: [0, 0.2, -1], fwd: [0, 1, 0.2] },
  legL: { thigh: [0.05, 0.55, 0.8], shank: [0, -1, 0.1], foot: [0, 0, 1] },
  legR: { thigh: [-0.05, 0.8, 0.6], shank: [0, -0.6, 0.8] },
  ...thrustArms,
  anchor: "ankleL",
  at: [0.1, 0],
};
const thrustUp: Pose = {
  ...thrustDown,
  pelvis: { up: [0, -0.02, -1], fwd: [0, 1, -0.02] },
  head: { up: [0, 0.25, -1], fwd: [0, 1, 0.25] },
  legL: { thigh: [0.05, 0.05, 1], shank: [0, -1, 0], foot: [0, 0, 1] },
  legR: { thigh: [-0.05, 0.4, 0.9], shank: [0, -0.6, 0.8] },
};

// --- clamshell lying on the right side ---
const SIDE = BASES.sideLying;
const clamClosed: Pose = withPose(SIDE, {
  legL: { thigh: [-0.7, 0, 0.7], shank: [0.7, 0, 0.7], foot: [-1, 0, 0.1] },
  legR: { thigh: [-0.7, 0, 0.7], shank: [0.7, 0, 0.7], foot: [-1, 0, 0.1] },
  armL: { wrist: { at: "hipL", offset: [-0.02, 0.12, 0] }, bend: [0.2, 1, -0.3] },
  armR: { upper: [-0.1, -0.05, -1], fore: [-0.1, 0.05, -1] },
});
const clamOpen: Pose = withPose(clamClosed, {
  legL: { thigh: [-0.55, 0.5, 0.65], shank: [0.65, -0.4, 0.65], foot: [-1, 0, 0.1] },
});

// --- clamshell in the side plank (left forearm and left knee on the floor) ---
const plankClosed: Pose = {
  pelvis: { up: [0, 0.25, -1], fwd: [1, 0, 0] },
  chest: { up: [0, 0.3, -1], fwd: [1, 0, 0] },
  head: { up: [0, 0.3, -1], fwd: [1, 0, 0] },
  legL: { thigh: [0.5, -0.35, 0.8], shank: [-0.87, 0, 0.5], foot: [1, 0, 0.1] },
  legR: { thigh: [0.5, -0.35, 0.8], shank: [-0.87, 0, 0.5], foot: [1, 0, 0.1] },
  armL: { wrist: { under: "shoulderL", offset: [0.28, 0] }, bend: [0, -1, 0] },
  armR: { wrist: { at: "hipR", offset: [0.02, 0.12, 0] }, bend: [-0.2, 1, -0.3] },
  anchor: "kneeL",
  y: 0.36,
};
const plankOpen: Pose = withPose(plankClosed, {
  legR: { thigh: [0.4, 0.2, 0.8], shank: [-0.8, -0.35, 0.5], foot: [1, 0, 0.1] },
});

// --- squats ---
const legsStand = { legL: { thigh: [0.06, -1, 0], shank: [0.04, -1, 0], foot: [0.18, 0, 1] }, legR: { thigh: [-0.06, -1, 0], shank: [-0.04, -1, 0], foot: [-0.18, 0, 1] } } as const;
const squatStand: Pose = { pelvis: { up: [0, 1, 0], fwd: [0, 0, 1] }, ...legsStand, armL: armDownL, armR: armDownR, anchor: "ankleL", at: [0.1, 0] };
const squatDown: Pose = {
  pelvis: { up: [0, 0.82, 0.57], fwd: [0, -0.57, 0.82] },
  chest: { up: [0, 0.85, 0.5], fwd: [0, -0.5, 0.85] },
  head: { up: [0, 0.95, 0.3], fwd: [0, -0.3, 0.95] },
  legL: { thigh: [0.12, 0, 1], shank: [0.03, -0.9, -0.4], foot: [0.18, 0, 1] },
  legR: { thigh: [-0.12, 0, 1], shank: [-0.03, -0.9, -0.4], foot: [-0.18, 0, 1] },
  armL: { upper: [0.1, 0.1, 1], fore: [0.06, 0.1, 1] },
  armR: { upper: [-0.1, 0.1, 1], fore: [-0.06, 0.1, 1] },
  anchor: "ankleL",
  at: [0.1, 0],
};
const chairProp: Prop = { type: "box", at: [0, -0.5], size: [0.46, 0.43, 0.44] };

// --- single-leg squat to a chair ---
const pistolStart: Pose = {
  pelvis: { up: [0, 1, 0], fwd: [0, 0, 1] },
  legL: { thigh: [0.02, -1, 0], shank: [0, -1, 0], foot: [0, 0, 1] },
  legR: { thigh: [-0.05, -0.78, 0.63], shank: [-0.05, -0.78, 0.63] },
  armL: { upper: [0.1, 0.1, 1], fore: [0.06, 0.1, 1] },
  armR: { upper: [-0.1, 0.1, 1], fore: [-0.06, 0.1, 1] },
  anchor: "ankleL",
  at: [0.1, 0],
};
const pistolDown: Pose = {
  ...pistolStart,
  pelvis: { up: [0, 0.77, 0.64], fwd: [0, -0.64, 0.77] },
  chest: { up: [0, 0.8, 0.6], fwd: [0, -0.6, 0.8] },
  head: { up: [0, 0.95, 0.3], fwd: [0, -0.3, 0.95] },
  legL: { thigh: [0.02, 0, 1], shank: [0, -0.9, -0.4], foot: [0, 0, 1] },
  legR: { thigh: [-0.05, -0.05, 1], shank: [-0.05, -0.05, 1] },
};

export const anims: AnimSet = {
  "kb-beckenheben": { ...flow(4, [bridgeDown, bridgeUp], 1, 0.3), camera: { az: 80, el: 12 }, spots: ["gluteL", "gluteR", "hamstringL", "hamstringR"] },
  "kb-beckenheben-einbeinig": { ...flow(4, [bridge1Down, bridge1Up], 1, 0.3), camera: { az: 70, el: 12 }, spots: ["gluteL", "hamstringL", "hipSideL"] },
  "kb-hip-thrust-einbeinig": { ...flow(4, [thrustDown, thrustUp], 1, 0.3), camera: { az: 80, el: 12 }, props: [BOX], spots: ["gluteL", "hamstringL", "hipSideL"] },
  "kb-muschel": { ...flow(4, [clamClosed, clamOpen], 1, 0.3), camera: { az: -65, el: 18 }, spots: ["hipSideL", "gluteL"] },
  "kb-muschel-seitstuetz": { ...flow(4, [plankClosed, plankOpen], 1, 0.3), camera: { az: 65, el: 16 }, spots: ["hipSideL", "hipSideR", "flankL"] },
  "kb-kniebeuge-stuhl": { ...flow(4, [squatStand, squatDown], 1, 0.2), camera: { az: 75, el: 10 }, props: [chairProp], spots: ["quadL", "quadR", "gluteL"] },
  "kb-kniebeuge": { ...flow(4, [squatStand, squatDown], 1, 0.2), camera: { az: 75, el: 10 }, spots: ["quadL", "quadR", "gluteL", "innerThighL"] },
  "kb-kniebeuge-halten": { ...flow(7, [squatStand, squatDown, squatDown], 1, 0.2), camera: { az: 75, el: 10 }, spots: ["quadL", "quadR", "gluteL"] },
  "kb-pistol-stuhl": { ...flow(5, [pistolStart, pistolDown], 1, 0.3), camera: { az: 75, el: 10 }, props: [chairProp], spots: ["quadL", "gluteL", "hipSideL"] },
};
