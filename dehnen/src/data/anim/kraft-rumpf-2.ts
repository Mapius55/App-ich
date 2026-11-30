// Core strength group 2: bird dog, hollow holds, back extension, reverse table, bear hold, seated rotation.
import { BASES, flow, hold, turnFrame, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// --- bird dog: reach with one arm and the opposite leg; side = "R" means right arm + left leg ---
const Q = BASES.quadruped;
const birdDog = (side: "R" | "L"): Pose => {
  const arm = { upper: [side === "R" ? -0.03 : 0.03, 0.02, 1] as [number, number, number], fore: [side === "R" ? -0.03 : 0.03, 0.04, 1] as [number, number, number] };
  const leg = { thigh: [side === "R" ? 0.04 : -0.04, 0.1, -1] as [number, number, number], shank: [side === "R" ? 0.04 : -0.04, 0.1, -1] as [number, number, number], point: 40 };
  return side === "R" ? withPose(Q, { armR: arm, legL: leg }) : withPose(Q, { armL: arm, legR: leg });
};

// --- hollow hold ---
const lyingArmsFwd = { upper: [0.2, 0.05, 1] as [number, number, number], fore: [0.1, 0.12, 1] as [number, number, number] };
const lyingArmsFwdR = { upper: [-0.2, 0.05, 1] as [number, number, number], fore: [-0.1, 0.12, 1] as [number, number, number] };
const tuckedLegs = {
  legL: { thigh: [0.05, 1, 0.02] as [number, number, number], shank: [0.02, 0.03, 1] as [number, number, number] },
  legR: { thigh: [-0.05, 1, 0.02] as [number, number, number], shank: [-0.02, 0.03, 1] as [number, number, number] },
};
const tuckedFlat: Pose = withPose(BASES.supine, { ...tuckedLegs });
const tuckedHollow: Pose = withPose(BASES.supine, {
  ...tuckedLegs,
  chest: { up: [0, 0.35, -1], fwd: [0, 1, 0.35] },
  head: { up: [0, 0.6, -1], fwd: [0, 1, 0.6] },
  armL: lyingArmsFwd,
  armR: lyingArmsFwdR,
});
const longHollow: Pose = withPose(BASES.supine, {
  chest: { up: [0, 0.3, -1], fwd: [0, 1, 0.3] },
  head: { up: [0, 0.55, -1], fwd: [0, 1, 0.55] },
  legL: { thigh: [0.02, 0.36, 1], shank: [0.02, 0.36, 1], point: 60 },
  legR: { thigh: [-0.02, 0.36, 1], shank: [-0.02, 0.36, 1], point: 60 },
  armL: { upper: [0.03, 0.25, -1], fore: [0.03, 0.25, -1] },
  armR: { upper: [-0.03, 0.25, -1], fore: [-0.03, 0.25, -1] },
});

// --- back extension on the belly ---
const proneArms = { upper: [0.1, -0.12, 1] as [number, number, number], fore: [0.1, -0.05, 1] as [number, number, number] };
const proneBase: Pose = withPose(BASES.prone, {
  head: { up: [0, 0.1, 1], fwd: [0, -1, 0.1] },
  armL: proneArms,
  armR: { upper: [-0.1, -0.12, 1], fore: [-0.1, -0.05, 1] },
});
const proneLift: Pose = withPose(proneBase, {
  chest: { up: [0, 0.25, 1], fwd: [0, -1, 0.25] },
  head: { up: [0, 0.2, 1], fwd: [0, -1, 0.2] },
  armL: { upper: [0.1, 0.2, 1], fore: [0.1, 0.25, 1] },
  armR: { upper: [-0.1, 0.2, 1], fore: [-0.1, 0.25, 1] },
  legL: { thigh: [0.05, 0.15, -1], shank: [0.05, 0.15, -1], point: 72 },
  legR: { thigh: [-0.05, 0.15, -1], shank: [-0.05, 0.15, -1], point: 72 },
});

// --- reverse table: feet planted, hands behind ---
const table = (lift: boolean): Pose => ({
  pelvis: lift ? { up: [0, 0.08, -1], fwd: [0, 1, 0.08] } : { up: [0, 0.85, -0.5], fwd: [0, 0.5, 0.85] },
  head: lift ? { up: [0, 0.1, -1], fwd: [0, 1, 0.1] } : { up: [0, 0.85, -0.5], fwd: [0, 0.5, 0.85] },
  legL: lift ? { thigh: [0.02, -0.03, 1], shank: [0, -1, 0.02], foot: [0, 0, 1] } : { thigh: [0.02, 0.8, 0.6], shank: [0, -0.84, 0.54], foot: [0, 0, 1] },
  legR: lift ? { thigh: [-0.02, -0.03, 1], shank: [0, -1, 0.02], foot: [0, 0, 1] } : { thigh: [-0.02, 0.8, 0.6], shank: [0, -0.84, 0.54], foot: [0, 0, 1] },
  armL: { wrist: { floor: lift ? [0.19, -0.84] : [0.19, -0.68] }, bend: [0.4, 0, -1] },
  armR: { wrist: { floor: lift ? [-0.19, -0.84] : [-0.19, -0.68] }, bend: [-0.4, 0, -1] },
  anchor: "ankleL",
  at: [0.09, 0],
});

// --- bear hold ---
const bear = (up: boolean): Pose =>
  withPose(Q, {
    pelvis: { up: [0, 0.03, 1], fwd: [0, -1, 0.03] },
    head: { up: [0, 0.05, 1], fwd: [0, -1, 0.05] },
    armL: { wrist: { floor: [0.185, 0.4] } },
    armR: { wrist: { floor: [-0.185, 0.4] } },
    legL: { thigh: [0.02, -1, 0], shank: [0, up ? 0.22 : 0.3, -1], foot: [0, -1, 0.1] },
    legR: { thigh: [-0.02, -1, 0], shank: [0, up ? 0.22 : 0.3, -1], foot: [0, -1, 0.1] },
  });

// --- seated rotation, leaning back 45 degrees ---
const lean: Pose["pelvis"] = { up: [0, 0.71, -0.71], fwd: [0, 0.71, 0.71] };
const rot = (deg: number): Pose => ({
  pelvis: lean,
  chest: turnFrame(lean, lean.up, deg),
  head: turnFrame(lean, lean.up, deg),
  legL: { thigh: [0.1, 0.8, 0.6], shank: [0, -0.84, 0.54], foot: [0, 0, 1] },
  legR: { thigh: [-0.1, 0.8, 0.6], shank: [0, -0.84, 0.54], foot: [0, 0, 1] },
  armL: { space: "body", upper: [0.3, -0.85, 0.4], fore: [-0.6, 0.3, 0.75] },
  armR: { space: "body", upper: [-0.3, -0.85, 0.4], fore: [0.6, 0.3, 0.75] },
});

export const anims: AnimSet = {
  "kr-bird-dog": { ...flow(8, [Q, birdDog("R"), Q, birdDog("L")], 1, 0.5), camera: { az: 80, el: 10 }, spots: ["gluteL", "lowBack", "belly"] },
  "kr-bird-dog-halten": {
    frames: [{ pose: Q, move: 2, hold: 0 }, { pose: birdDog("R"), move: 2, hold: 4 }],
    main: 1,
    camera: { az: 80, el: 10 },
    spots: ["gluteL", "lowBack", "belly"],
  },
  "kr-hollow-knie": { ...hold(tuckedFlat, tuckedHollow), camera: { az: 85, el: 12 }, spots: ["belly"] },
  "kr-hollow": { ...hold(tuckedHollow, longHollow), camera: { az: 85, el: 12 }, spots: ["belly", "hipFrontL", "hipFrontR"] },
  "kr-rueckenstrecker": { ...flow(4, [proneBase, proneLift], 1, 0.5), camera: { az: 80, el: 12 }, spots: ["lowBack", "midBack", "gluteL"] },
  "kr-umgekehrter-tisch": { ...flow(5, [table(false), table(true)], 1, 0.5), camera: { az: 80, el: 10 }, spots: ["gluteL", "hamstringL", "tricepsL"] },
  "kr-baerenstand": { ...hold(bear(false), bear(true)), camera: { az: 80, el: 10 }, spots: ["belly", "quadL", "shoulderL"] },
  "kr-rumpfrotation-sitz": { ...flow(8, [rot(0), rot(45), rot(0), rot(-45)], 1, 0), camera: { az: 30, el: 25 }, spots: ["flankL", "flankR"] },
};
