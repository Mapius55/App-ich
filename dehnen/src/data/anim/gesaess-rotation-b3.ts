// Gesäss und Rotation, Gruppe b3: Hüft-CARs, Hydranten, tiefe Hocke, Gesässdehnungen im Sitz, Rolle.
import { armDownL, armDownR, armHipL, BASES, flat, flow, hold, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Leg, Pose } from "../../figure/pose.ts";

// --- Vierfüssler: nur das linke Bein bewegt sich ---
const quadLeft = (leg: Leg): Pose => withPose(BASES.quadruped, { legL: leg, y: 0.5 });
const qStart = quadLeft(BASES.quadruped.legL);
const qFlex = quadLeft({ thigh: [0.1, -0.45, 0.85], shank: [0, -0.4, -0.9], point: 40 });
const qHydrant = quadLeft({ thigh: [0.9, -0.2, 0.2], shank: [0.1, -0.05, -1], point: 40 });
const qExt = quadLeft({ thigh: [0.08, 0.05, -1], shank: [0.05, 0.95, -0.2], point: 40 });

const hydrantKnee = (thigh: [number, number, number]): Pose => quadLeft({ thigh, shank: [0, 0.1, -1], point: 40 });

// --- Stand: rechte Hand an der Wand (rechts), linkes Bein kreist ---
const standCar = (leg: Leg): Pose => ({
  pelvis: UPRIGHT,
  legR: { thigh: [-0.03, -1, 0], shank: [-0.03, -1, 0] },
  legL: leg,
  armL: armHipL,
  armR: { wrist: [-0.58, 1.35, 0.02] },
  anchor: "ankleR",
});
const sStart = standCar({ thigh: [0.06, -1, 0.08], shank: [0.06, -1, -0.05] });
const sFlex = standCar({ thigh: [0.05, 0, 1], shank: [0.05, -1, 0.05] });
const sOut = standCar({ thigh: [1, 0, 0.1], shank: [0.1, -1, 0.05] });
const sBack = standCar({ thigh: [0.1, -0.95, -0.25], shank: [0.1, -0.1, -1], point: 30 });

// --- Seitlage (rechts liegend): linkes Bein oben ---
const sideCar = (leg: Leg): Pose =>
  withPose(BASES.sideLying, {
    legL: leg,
    legR: { thigh: [-0.55, -0.02, 0.85], shank: [0.1, -0.02, -0.4], foot: [-1, 0, 0.1] },
    armL: { wrist: { floor: [-0.3, -0.38] }, bend: [0, 1, 0.3], hand: [0, 0, -1] },
  });
const slStart = sideCar({ thigh: [-0.4, -0.05, 0.9], shank: [0.1, -0.15, -0.9], foot: [-1, 0, 0] });
const slFlex = sideCar({ thigh: [-0.85, 0.05, 0.5], shank: [0.1, -0.1, -0.9], foot: [-1, 0, 0] });
const slUp = sideCar({ thigh: [-0.45, 0.75, 0.45], shank: [0.3, 0.1, -0.9], foot: [-1, 0, 0] });
const slBack = sideCar({ thigh: [0.12, 0.1, 1], shank: [0.15, 0.85, -0.5], foot: [-1, 0, 0] });

// --- Tiefe Hocke ---
const A = 0.22; // halber Fersenabstand
const hockeStand = (w = A, anchorAt = true): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: [(w - 0.09) / 0.43, -1, 0], shank: [0, -1, 0], foot: [0.34, 0, 0.94] },
  legR: { thigh: [-(w - 0.09) / 0.43, -1, 0], shank: [0, -1, 0], foot: [-0.34, 0, 0.94] },
  armL: armDownL,
  armR: armDownR,
  anchor: "ankleL",
  ...(anchorAt ? { at: [w, 0] as [number, number] } : {}),
});
const hockeDeep = (lean: number, arms: Pose["armL"], armsR: Pose["armR"], tx = 0.42, w = A): Pose => {
  const s = Math.sin((lean * Math.PI) / 180);
  const c = Math.cos((lean * Math.PI) / 180);
  return {
    pelvis: { up: [0, 0.9, 0.44], fwd: [0, -0.44, 0.9] },
    chest: { up: [0, c, s], fwd: [0, -s, c] },
    legL: { thigh: [tx, 0.42, 0.8], shank: [-0.12, -1, -0.22], foot: [0.34, 0, 0.94] },
    legR: { thigh: [-tx, 0.42, 0.8], shank: [0.12, -1, -0.22], foot: [-0.34, 0, 0.94] },
    armL: arms,
    armR: armsR,
    anchor: "ankleL",
    at: [w, 0],
  };
};
const armsFwdL: Pose["armL"] = { upper: [0.05, 0.05, 1], fore: [0.03, 0.05, 1] };
const armsFwdR: Pose["armR"] = { upper: [-0.05, 0.05, 1], fore: [-0.03, 0.05, 1] };
const prayerL: Pose["armL"] = { wrist: { at: "chest", offset: [0.03, -0.05, 0.2] }, bend: [0.8, -0.5, 0] };
const prayerR: Pose["armR"] = { wrist: { at: "chest", offset: [-0.03, -0.05, 0.2] }, bend: [-0.8, -0.5, 0] };

const hStart = hockeStand();
const hEnd = hockeDeep(35, armsFwdL, armsFwdR);
const eStart = hockeDeep(35, prayerL, prayerR, 0.5, 0.25);
const eEnd = hockeDeep(20, prayerL, prayerR, 0.62, 0.3);
const BLOCK_H = 0.08;
const bStand = withPose(hockeStand(0.09), { y: undefined });
const bEnd = hockeDeep(18, armsFwdL, armsFwdR, 0.2, 0.13);

const pend = (shift: number): Pose => {
  const p = hockeDeep(30, prayerL, prayerR, 0.55, 0.27);
  return shift === 0
    ? p
    : {
        ...p,
        pelvis: { up: [shift * 0.12, 0.9, 0.44], fwd: [0, -0.44, 0.9] },
        chest: { up: [shift * 0.12, 0.85, 0.5], fwd: [0, -0.5, 0.85] },
        head: { up: [shift * 0.1, 0.9, 0.4], fwd: [0, -0.4, 0.9] },
      };
};

// --- Sitzen ---
const drehEnd = (rightLeg: Leg, footAt: [number, number], depth: number): Pose => ({
  pelvis: UPRIGHT,
  chest: { up: [0, 1, -0.08], fwd: [0, 0.08, 1] },
  legR: rightLeg,
  legL: { ankle: { floor: footAt }, bend: [-0.3, 1, 0.2] },
  armL: { wrist: { at: "kneeL", offset: [-0.03, -depth, 0.09] }, bend: [0.8, -0.3, -0.5] },
  armR: { wrist: { at: "kneeL", offset: [-0.07, -depth, 0.09] }, bend: [-0.8, -0.3, -0.5] },
});

// --- Rolle ---
const rolle = (dz: number): Pose => ({
  pelvis: { up: [0.2, 0.8, -0.55], fwd: [0.1, 0.55, 0.8] },
  chest: { up: [0.25, 0.8, -0.55], fwd: [0.1, 0.55, 0.8] },
  head: { up: [0.1, 1, -0.1], fwd: [0, 0.1, 1] },
  legR: { thigh: [-0.12, 0.45, 0.9], shank: [0, -1, 0.1] },
  legL: { ankle: { at: "kneeR", offset: [0.02, 0.05, 0.02] }, bend: [1, 0.2, 0.2] },
  armL: { wrist: { floor: [0.3, -0.36 + dz] }, bend: [0.5, 0, -1] },
  armR: { wrist: { floor: [-0.2, -0.2 + dz] }, bend: [-0.5, 0, -1] },
  at: [0, dz],
  y: 0.265,
});

export const anims: AnimSet = {
  "gr-cars-vierfuessler": { ...flow(10, [qStart, qFlex, qHydrant, qExt], 2), camera: { az: 50, el: 20 }, spots: ["hipSideL", "gluteL"] },
  "gr-cars-stand": {
    ...flow(10, [sStart, sFlex, sOut, sBack], 2),
    camera: { az: 25, el: 10 },
    spots: ["hipSideL", "gluteL"],
    props: [{ type: "wall", axis: "x", at: -0.65, faces: 1 }],
  },
  "gr-cars-seitlage": { ...flow(10, [slStart, slFlex, slUp, slBack], 2), camera: { az: -70, el: 25 }, spots: ["hipSideL", "gluteL"] },
  "gr-hydrant-kreise": {
    ...flow(4, [quadLeft({ thigh: [0.15, -0.75, 0.6], shank: [0, -0.1, -1], point: 40 }), hydrantKnee([0.7, -0.5, 0.1]), hydrantKnee([0.1, -0.75, -0.6]), hydrantKnee([0.03, -0.9, 0.1])], 1),
    camera: { az: 40, el: 22 },
    spots: ["hipSideL", "gluteL"],
  },
  "gr-hocke": { ...hold(hStart, hEnd), camera: { az: 60 }, spots: ["gluteL", "groinL", "calfL"] },
  "gr-hocke-ellbogen": { ...hold(eStart, eEnd), camera: { az: 25 }, spots: ["groinL", "innerThighL", "hipFrontL"] },
  "gr-hocke-block": {
    ...hold(bStand, bEnd),
    camera: { az: 60 },
    spots: ["gluteL", "groinL"],
    props: [{ type: "box", at: [0, -0.06], size: [0.4, BLOCK_H, 0.23] }],
  },
  "gr-hocke-pendeln": { ...flow(6, [pend(0), pend(1), pend(0), pend(-1)], 1), camera: { az: 15, el: 14 }, spots: ["gluteL", "gluteR", "groinL", "groinR"] },
  "gr-drehsitz-gesaess": {
    ...hold(BASES.longSit, drehEnd({ thigh: [-0.05, -0.04, 1], shank: [0, -0.02, 1] }, [-0.18, 0.42], 0.1)),
    camera: { az: 35, el: 16 },
    spots: ["gluteL", "hipSideL"],
  },
  "gr-drehsitz-gesaess-tief": {
    ...hold(
      {
        ...drehEnd({ thigh: [-0.1, -0.03, 1], shank: [1, -0.02, -0.7], point: 50 }, [-0.3, 0.42], 0.1),
        chest: UPRIGHT,
        armL: { wrist: { at: "kneeL", offset: [0.0, 0.1, -0.05] }, bend: [0.8, -0.3, -0.5] },
        armR: { wrist: { at: "kneeL", offset: [-0.05, 0.1, -0.05] }, bend: [-0.8, -0.3, -0.5] },
      },
      drehEnd({ thigh: [-0.1, -0.03, 1], shank: [1, -0.02, -0.7], point: 50 }, [-0.3, 0.42], 0.1),
    ),
    camera: { az: 35, el: 16 },
    spots: ["gluteL", "hipSideL"],
  },
  "gr-rolle-gesaess": {
    ...flow(6, [rolle(0), rolle(0.1)], 1),
    camera: { az: 60, el: 14 },
    spots: ["gluteL"],
    props: [{ type: "roller", at: [0, -0.05], axis: "x", length: 0.5 }],
  },
};
