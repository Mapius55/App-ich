// Hamstrings and calves, part 3: downward dog, wall calf stretches, ankle, toe sit, heel sit, foot circles.
import { BASES, flow, hold, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// --- downward dog: hold, and the pedal variant (one knee bends, heel lifts) ---
const pedal = (side: "L" | "R"): Pose =>
  withPose(BASES.downDog, {
    [side === "L" ? "legL" : "legR"]: { thigh: [side === "L" ? 0.03 : -0.03, -0.6, -0.8], shank: [0, -0.96, 0.28], point: 45 },
  } as Partial<Pose>);

// --- wall calf stretches: right foot fixed at the anchor, wall in front ---
const wallAt = (d: number) => ({ type: "wall", axis: "z", at: d, faces: -1 }) as const;
const handsWall = (y: number, d: number) =>
  ({ armL: { wrist: [0.2, y, d - 0.02] }, armR: { wrist: [-0.2, y, d - 0.02] } }) as const;
const leanBody = (deg: number) => {
  const r = (deg * Math.PI) / 180;
  return { pelvis: { up: [0, Math.cos(r), Math.sin(r)], fwd: [0, -Math.sin(r), Math.cos(r)] }, head: UPRIGHT } as const;
};

const wallStart: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: [0.04, -1, 0], shank: [0, -1, 0] },
  legR: { thigh: [-0.04, -1, 0], shank: [0, -1, 0] },
  ...handsWall(1.35, 0.5),
  anchor: "ankleR",
};
const wallStraight: Pose = {
  ...leanBody(26),
  legL: { thigh: sag(-26), shank: sag(-26), foot: [0, 0, 1] },
  legR: { thigh: [-0.02, -0.82, 0.57], shank: [0, -0.97, -0.26], foot: [0, 0, 1] },
  ...handsWall(1.35, 0.5),
  anchor: "ankleR",
};

const wallStart2: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: sag(-22), shank: sag(-22), foot: [0, -0.3, 1] },
  legR: { thigh: [-0.04, -1, 0], shank: [0, -1, 0] },
  ...handsWall(1.35, 0.38),
  anchor: "ankleR",
};
const wallBent: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: [0.03, -1, 0.07], shank: [0.02, -0.82, -0.57], foot: [0, 0, 1] },
  legR: { thigh: [-0.04, -0.82, 0.57], shank: [0, -0.97, -0.26], foot: [0, 0, 1] },
  ...handsWall(1.35, 0.38),
  anchor: "ankleR",
};

// --- ankle: half kneeling on the right knee, left foot planted, knee glides to the wall ---
const ankleBase = (lean: number, thigh: number, kneeFwd: number): Pose => {
  const r = (lean * Math.PI) / 180;
  const frame = { up: [0, Math.cos(r), Math.sin(r)], fwd: [0, -Math.sin(r), Math.cos(r)] } as const;
  return {
    pelvis: frame,
    chest: frame,
    legR: { thigh: sag(thigh), shank: [0, -0.03, -1], point: 68 },
    legL: { ankle: { floor: [0.2, 0.3] }, bend: [0, 1, kneeFwd] },
    armL: { wrist: [0.2, 1.0, 0.58] },
    armR: { wrist: [-0.2, 1.0, 0.58] },
    anchor: "kneeR",
  };
};

// --- kneeling variants ---
const toesUnder = (p: Pose): Pose =>
  withPose(p, {
    legL: { ...(p.legL as object), shank: [0, 0.12, -1], foot: [0, -1, 0], point: undefined } as unknown as Pose["legL"],
    legR: { ...(p.legR as object), shank: [0, 0.12, -1], foot: [0, -1, 0], point: undefined } as unknown as Pose["legR"],
  });

const sitHeels = BASES.heelSit;
const handsOnThighs = {
  armL: { wrist: { at: "kneeL", offset: [0, 0.1, -0.3] }, bend: [1, 0.2, -0.2] },
  armR: { wrist: { at: "kneeR", offset: [0, 0.1, -0.3] }, bend: [-1, 0.2, -0.2] },
} as const;
const toesSit: Pose = withPose(toesUnder(sitHeels), {
  legL: { thigh: [0.1, -0.6, 1], shank: [0, 0.12, -1], foot: [0, -1, 0] },
  legR: { thigh: [-0.1, -0.6, 1], shank: [0, 0.12, -1], foot: [0, -1, 0] },
  ...handsOnThighs,
});
const heelSit: Pose = withPose(sitHeels, handsOnThighs);
const heelsLifted: Pose = {
  pelvis: { up: [0, 1, -0.53], fwd: [0, 0.53, 1] },
  chest: { up: [0, 1, -0.53], fwd: [0, 0.53, 1] },
  head: UPRIGHT,
  legL: { thigh: [0.1, -0.1, 1], shank: [0, -0.25, -1], point: 72 },
  legR: { thigh: [-0.1, -0.1, 1], shank: [0, -0.25, -1], point: 72 },
  armL: { wrist: { floor: [0.25, -0.34] }, bend: [0.5, 0.2, -0.6] },
  armR: { wrist: { floor: [-0.25, -0.34] }, bend: [-0.5, 0.2, -0.6] },
};

// --- seated foot circles: left knee hugged, shin hanging free ---
const circle = (foot: [number, number, number]): Pose => ({
  pelvis: { up: [0, 1, -0.2], fwd: [0, 0.2, 1] },
  chest: { up: [0, 1, -0.1], fwd: [0, 0.1, 1] },
  legR: { thigh: [-0.12, 0.65, 0.75], shank: [0, -0.95, 0.2], foot: [0, 0, 1] },
  legL: { thigh: [0.12, 0.85, 0.5], shank: [0.02, -0.5, 0.85], foot },
  armL: { wrist: { at: "kneeL", offset: [0.05, -0.08, -0.02] }, bend: [0.6, -0.4, -0.2] },
  armR: { wrist: { at: "kneeL", offset: [-0.05, -0.08, -0.02] }, bend: [-0.6, -0.4, -0.2] },
});

export const anims: AnimSet = {
  "hw-hund": { ...hold(BASES.quadruped, BASES.downDog), camera: { az: 90 }, spots: ["calfL", "calfR", "hamstringL"] },
  "hw-hund-pedal": {
    ...flow(3, [pedal("R"), pedal("L")], 0),
    camera: { az: 90 },
    spots: ["calfL", "calfR", "hamstringL"],
  },
  "hw-wade-wand": { ...hold(wallStart, wallStraight), camera: { az: 90 }, spots: ["calfL"], props: [wallAt(0.5)] },
  "hw-wade-wand-knie-gebeugt": { ...hold(wallStart2, wallBent), camera: { az: 90 }, spots: ["calfL", "ankleL"], props: [wallAt(0.38)] },
  "hw-knie-zur-wand": {
    ...flow(4, [ankleBase(15, 14, 0.1), ankleBase(22, -16, 0.7)], 1),
    camera: { az: 90 },
    spots: ["ankleL", "calfL"],
    props: [wallAt(0.6)],
  },
  "hw-zehensitz": { ...hold(toesUnder(BASES.tallKneel), toesSit), camera: { az: 90 }, spots: ["footL", "footR"] },
  "hw-fersensitz": { ...hold(BASES.tallKneel, heelSit), camera: { az: 60 }, spots: ["shinL", "shinR", "footL"] },
  "hw-fersensitz-knie-heben": { ...hold(heelSit, heelsLifted), camera: { az: 90 }, spots: ["shinL", "shinR", "footL"] },
  "hw-fusskreisen": {
    ...flow(4, [circle([0, 0.7, 0.7]), circle([0.7, 0.1, 0.7]), circle([0, -0.4, 0.9]), circle([-0.7, 0.1, 0.7])], 0),
    camera: { az: 60 },
    spots: ["ankleL"],
  },
};
