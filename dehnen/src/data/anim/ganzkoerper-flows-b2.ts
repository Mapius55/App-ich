// Ganzkörper-Flows, Gruppe b2: Ausfallschritt-Aufdrehen, Spiderman, Raupengang, Hund, Bär, Hocke, Vorbeuge, Seitschritt.
import { BASES, flow, flat, hold, sag, turnFrame, UP, UPRIGHT } from "../../figure/bases.ts";
import type { AnimSet, Frame, Pose } from "../../figure/pose.ts";

// ---------- lunge with rotation (long lunge on the ball of the foot, or with the back knee down) ----------
const LUNGE_PELVIS: Frame = { up: [0, 0.72, 0.69], fwd: [0, -0.69, 0.72] };
const LOW_CHEST: Frame = { up: [0, 0.12, 0.99], fwd: [0, -0.99, 0.12] };

interface LungeOpts {
  knee: boolean;
  chest: Frame;
  head?: Frame;
  armR: Pose["armR"];
  pelvis?: Frame;
}
const lungeRot = (o: LungeOpts): Pose => ({
  pelvis: o.pelvis ?? (o.knee ? { up: [0, 0.88, 0.47], fwd: [0, -0.47, 0.88] } : LUNGE_PELVIS),
  chest: o.chest,
  head: o.head,
  legL: o.knee
    ? { thigh: sag(-48), shank: [0, -0.03, -1], point: 68 }
    : { thigh: [0.03, -0.26, -1], shank: [0.0, -0.26, -1], point: -35 },
  legR: { ankle: { floor: [-0.42, o.knee ? 0.8 : 1.42] }, bend: [-0.5, 0.25, 1] },
  armL: { wrist: { floor: [0.1, o.knee ? 0.72 : 1.26] }, bend: [0.5, 0.3, -0.5] },
  armR: o.armR,
  anchor: o.knee ? "kneeL" : "ankleL",
});

const lungeFlow = (knee: boolean): Pose[] => {
  const rHandDown = { wrist: { floor: [-0.07, knee ? 0.72 : 1.26] as [number, number] }, bend: [-0.6, 0.3, -0.4] as [number, number, number] };
  const a = lungeRot({ knee, chest: LOW_CHEST, armR: rHandDown });
  const bChest: Frame = { up: [0, 0.3, 0.95], fwd: [0, -0.95, 0.3] };
  const b = lungeRot({
    knee,
    chest: bChest,
    head: { up: [0, 0.4, 0.9], fwd: [0, -0.9, 0.4] },
    armR: { wrist: { floor: [-0.16, knee ? 0.9 : 1.4] }, bend: [-1, 0.3, 0] },
  });
  const cChest = turnFrame(LOW_CHEST, LOW_CHEST.up, -70);
  const c = lungeRot({
    knee,
    chest: cChest,
    head: turnFrame({ up: [0, 0.6, 0.8], fwd: [0, -0.8, 0.6] }, [0, 0.6, 0.8], -75),
    armR: { upper: [-0.15, 0.2, 0.0], fore: [-0.05, 1, 0.0] },
  });
  return [a, b, c];
};

// ---------- Spiderman ----------
const spiderStart: Pose = { ...BASES.quadruped, anchor: "kneeL" };
const spiderEnd: Pose = {
  ...lungeRot({ knee: true, chest: LOW_CHEST, armR: { wrist: { floor: [-0.13, 0.72] }, bend: [-0.5, 0.3, -0.5] } }),
  armL: { wrist: { floor: [0.13, 0.72] }, bend: [0.5, 0.3, -0.5] },
  legR: { ankle: { floor: [-0.42, 0.8] }, bend: [-0.6, 0.25, 1] },
};

const spiderDyn = (low: boolean): Pose => ({
  pelvis: low ? { up: [0, 0.72, 0.69], fwd: [0, -0.69, 0.72] } : { up: [0, 0.5, 0.86], fwd: [0, -0.86, 0.5] },
  chest: low ? { up: [0, 0.35, 0.94], fwd: [0, -0.94, 0.35] } : { up: [0, 0.12, 0.99], fwd: [0, -0.99, 0.12] },
  head: low ? { up: [0, 0.5, 0.86], fwd: [0, -0.86, 0.5] } : { up: [0, 0.15, 0.99], fwd: [0, -0.99, 0.15] },
  legL: low ? { thigh: [0.03, -0.24, -1], shank: [0, -0.24, -1], point: -35 } : { thigh: [0.03, -0.38, -1], shank: [0, -0.38, -1], point: -35 },
  legR: { ankle: { floor: [-0.42, 1.38] }, bend: [-0.6, 0.3, 1] },
  armL: { wrist: { floor: [0.13, 1.22] }, bend: [0.5, 0.3, -0.5] },
  armR: { wrist: { floor: [-0.13, 1.22] }, bend: [-0.5, 0.3, -0.5] },
  anchor: "ankleL",
});

// ---------- inchworm: feet fixed (legs by directions, anchor at the right ankle), hands walk out ----------
const legsD = (t: [number, number, number], sh: [number, number, number], point?: number): Pick<Pose, "legL" | "legR" | "anchor"> => ({
  legL: { thigh: [0.03, t[1], t[2]], shank: sh, point },
  legR: { thigh: [-0.03, t[1], t[2]], shank: sh, point },
  anchor: "ankleR",
});
const wormStand: Pose = { ...BASES.stand, anchor: "ankleR" };
const hangArms = { armL: { upper: [0.1, -1, 0.1] as [number, number, number], fore: [0.05, -1, 0.15] as [number, number, number] }, armR: { upper: [-0.1, -1, 0.1] as [number, number, number], fore: [-0.05, -1, 0.15] as [number, number, number] } };
const wormFold: Pose = {
  pelvis: { up: [0, -0.2, 0.98], fwd: [0, -0.98, -0.2] },
  chest: { up: [0, -0.9, 0.45], fwd: [0, -0.45, -0.9] },
  head: { up: [0, -0.95, 0.3], fwd: [0, -0.3, -0.95] },
  ...legsD([0, -0.98, 0.2], [0, -0.99, -0.12]),
  ...hangArms,
};
const wormPike: Pose = {
  pelvis: { up: [0, -0.2, 0.98], fwd: [0, -0.98, -0.2] },
  chest: { up: [0, -0.9, 0.45], fwd: [0, -0.45, -0.9] },
  head: { up: [0, -0.8, 0.6], fwd: [0, -0.6, -0.8] },
  ...legsD([0, -0.8, -0.6], [0, -0.9, -0.43], 0),
  armL: { wrist: { under: "shoulderL" }, bend: [0.5, 0.3, 0] },
  armR: { wrist: { under: "shoulderR" }, bend: [-0.5, 0.3, 0] },
};
const wormMid: Pose = {
  pelvis: { up: [0, 0.3, 0.95], fwd: [0, -0.95, 0.3] },
  chest: { up: [0, -0.2, 0.98], fwd: [0, -0.98, -0.2] },
  head: { up: [0, 0.2, 0.98], fwd: [0, -0.98, 0.2] },
  ...legsD([0, -0.5, -0.87], [0, -0.5, -0.87], -15),
  armL: { wrist: { under: "shoulderL" } },
  armR: { wrist: { under: "shoulderR" } },
};
const wormPlank: Pose = { ...BASES.plank, ...legsD([0, -0.3, -1], [0, -0.3, -1], -25) };

// ---------- dog / cobra / bear: hands and feet fixed in the world, pelvis placed by hand ----------
const WL = 0.185;
const FOOT_Z = -0.95;
const onAll = (pz: number, y: number, ankleY: number, point?: number): Pick<Pose, "legL" | "legR" | "armL" | "armR" | "anchor" | "at" | "y"> => ({
  legL: { ankle: [0.1, ankleY, FOOT_Z], bend: [0, 0.3, 1], point },
  legR: { ankle: [-0.1, ankleY, FOOT_Z], bend: [0, 0.3, 1], point },
  armL: { wrist: { floor: [WL, 0] }, bend: [0.8, 0.3, 0] },
  armR: { wrist: { floor: [-WL, 0] }, bend: [-0.8, 0.3, 0] },
  anchor: "pelvis",
  at: [0, pz],
  y,
});
const dogPose: Pose = {
  pelvis: { up: [0, -0.64, 0.77], fwd: [0, -0.77, -0.64] },
  head: { up: [0, -0.5, 0.85], fwd: [0, -0.85, -0.5] },
  ...onAll(-0.5, 0.8, 0.08, 0),
};
const cobraPose: Pose = {
  pelvis: { up: [0, 0.5, 0.85], fwd: [0, -0.85, 0.5] },
  chest: { up: [0, 0.95, 0.3], fwd: [0, -0.3, 0.95] },
  head: { up: [0, 1, 0.1], fwd: [0, -0.1, 1] },
  ...onAll(-0.1, 0.16, 0.09, 60),
};
const bearPose: Pose = {
  pelvis: { up: [0, 0.05, 1], fwd: [0, -1, 0.05] },
  head: { up: [0, 0.05, 1], fwd: [0, -1, 0.05] },
  ...onAll(-0.5, 0.56, 0.1, 60),
};

// ---------- squat to forward fold: feet and hands fixed ----------
const squatFeet = (pz: number, y: number, bend: [number, number, number]): Pick<Pose, "legL" | "legR" | "anchor" | "at" | "y"> => ({
  legL: { ankle: [0.225, 0.07, 0.1], foot: [0.34, 0, 0.94], bend },
  legR: { ankle: [-0.225, 0.07, 0.1], foot: [-0.34, 0, 0.94], bend: [-bend[0], bend[1], bend[2]] },
  anchor: "pelvis",
  at: [0, pz],
  y,
});
const grabToes = (open?: "L" | "R"): Pick<Pose, "armL" | "armR"> => ({
  armL: open === "L" ? { upper: [0.45, 0.85, -0.1], fore: [0.3, 1, -0.1] } : { wrist: { at: "toeL", offset: [0, 0.05, -0.06] }, bend: [-1, 0, 0.3] },
  armR: open === "R" ? { upper: [-0.45, 0.85, -0.1], fore: [-0.3, 1, -0.1] } : { wrist: { at: "toeR", offset: [0, 0.05, -0.06] }, bend: [1, 0, 0.3] },
});
const squatDeep = (open?: "L" | "R"): Pose => {
  const base: Frame = { up: [0, 0.64, 0.77], fwd: [0, -0.77, 0.64] };
  const rot = open === "L" ? 50 : open === "R" ? -50 : 0;
  return {
    pelvis: { up: [0, 0.9, 0.44], fwd: [0, -0.44, 0.9] },
    chest: rot ? turnFrame(base, base.up, rot) : base,
    head: open ? turnFrame(base, base.up, rot) : { up: UP, fwd: [0, 0, 1] },
    ...squatFeet(-0.05, 0.33, [1, 0.3, 0.4]),
    ...grabToes(open),
  };
};
const squatFold: Pose = {
  pelvis: { up: [0, -0.2, 0.98], fwd: [0, -0.98, -0.2] },
  chest: { up: [0, -0.9, 0.45], fwd: [0, -0.45, -0.9] },
  head: { up: [0, -0.9, 0.4], fwd: [0, -0.4, -0.9] },
  ...squatFeet(-0.05, 0.88, [0.05, 0, 1]),
  ...grabToes(),
};

// ---------- standing fold to half lift (legs by directions, anchor at the right ankle) ----------
const foldLegs = (thighZ: number, shankZ: number): Pick<Pose, "legL" | "legR" | "anchor"> => ({
  legL: { thigh: [0.03, -0.9, thighZ], shank: [0, -0.99, shankZ] },
  legR: { thigh: [-0.03, -0.9, thighZ], shank: [0, -0.99, shankZ] },
  anchor: "ankleR",
});
const foldDown: Pose = {
  pelvis: { up: [0, -0.2, 0.98], fwd: [0, -0.98, -0.2] },
  chest: { up: [0, -0.9, 0.45], fwd: [0, -0.45, -0.9] },
  head: { up: [0, -0.95, 0.3], fwd: [0, -0.3, -0.95] },
  ...foldLegs(0.14, -0.14),
  ...hangArms,
};
const foldHalf: Pose = {
  pelvis: { up: [0, 0.05, 1], fwd: [0, -1, 0.05] },
  chest: { up: [0, 0.03, 1], fwd: [0, -1, 0.03] },
  head: { up: [0, 0.03, 1], fwd: [0, -1, 0.03] },
  ...foldLegs(0.6, -0.1),
  armL: { wrist: { at: "kneeL", offset: [0.0, -0.1, 0.05] } },
  armR: { wrist: { at: "kneeR", offset: [0.0, -0.1, 0.05] } },
};

// ---------- side step with arm arch (optionally with the paddle) ----------
const stepStand = (paddle: boolean): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: [0.04, -1, 0], shank: [0, -1, 0] },
  legR: { thigh: [-0.04, -1, 0], shank: [0, -1, 0] },
  armL: paddle ? { upper: [0.3, 1, 0], fore: [0.3, 1, 0] } : { upper: [0.42, -0.9, 0], fore: [0.4, -0.9, 0.1] },
  armR: paddle ? { upper: [-0.3, 1, 0], fore: [-0.3, 1, 0] } : { upper: [-0.42, -0.9, 0], fore: [-0.4, -0.9, 0.1] },
  anchor: "ankleR",
});
type V3 = [number, number, number];
/** s = +1: the left foot steps out (right foot stays), s = -1: the right foot steps out. */
const stepOut = (s: 1 | -1, paddle: boolean): Pose => {
  const side = s === 1;
  const stay = { thigh: [-0.64 * s, -0.77, 0] as V3, shank: [-0.64 * s, -0.77, 0] as V3 };
  const lead = { thigh: [0.65 * s, -0.75, 0.1] as V3, shank: [0.08 * s, -1, 0] as V3 };
  const body = (x: number): V3 => [x, 1, 0];
  const bodyArm = (sx: number) => ({ space: "body" as const, upper: [0.3 * sx, 1, 0] as V3, fore: [0.3 * sx, 1, 0] as V3 });
  const reach = { upper: [0.55 * s, 0.82, 0] as V3, fore: [0.7 * s, 0.7, 0] as V3 };
  const onThigh = (j: "kneeL" | "kneeR") => ({ wrist: { at: j, offset: [-0.12 * s, 0.1, -0.05] as V3 }, bend: [0.5 * s, 0, -0.6] as V3 });
  return {
    pelvis: { up: [0.1 * s, 1, 0], fwd: [0, -0.05, 1] },
    chest: { up: body(0.42 * s), fwd: [0, -0.1, 1] },
    legL: side ? lead : stay,
    legR: side ? stay : lead,
    armL: paddle ? bodyArm(1) : side ? onThigh("kneeL") : reach,
    armR: paddle ? bodyArm(-1) : side ? reach : onThigh("kneeR"),
    anchor: side ? "ankleR" : "ankleL",
    at: side ? [0, 0] : [0.2, 0],
  };
};

const stepProp = [{ type: "stick" as const, a: { at: "handL" as const }, b: { at: "handR" as const }, extend: 0.3, paddle: true }];

const [lungeA, lungeB, lungeC] = lungeFlow(false);
const [kneelA, kneelB, kneelC] = lungeFlow(true);

export const anims: AnimSet = {
  "gf-weltbeste-dehnung": { ...flow(8, [lungeA, lungeB, lungeC], 2, 0.3), camera: { az: 70, el: 14 }, spots: ["hipFrontL", "groinR", "upperBack"] },
  "gf-weltbeste-dehnung-kniend": { ...flow(8, [kneelA, kneelB, kneelC], 2, 0.3), camera: { az: 70, el: 14 }, spots: ["hipFrontL", "upperBack"] },
  "gf-spiderman": { ...hold(spiderStart, spiderEnd), camera: { az: 60, el: 14 }, spots: ["hipFrontL", "groinR"] },
  "gf-spiderman-dynamisch": { ...flow(6, [spiderDyn(false), spiderDyn(true)], 1, 0.2), camera: { az: 65, el: 14 }, spots: ["hipFrontL", "groinR", "belly"] },
  "gf-inchworm": { ...flow(12, [wormStand, wormFold, wormPike, wormMid, wormPlank, wormMid, wormPike, wormFold], 4, 0.1), camera: { az: 70, el: 14 }, spots: ["hamstringL", "hamstringR", "belly"] },
  "gf-hund-kobra": { ...flow(8, [dogPose, cobraPose], 1, 0), camera: { az: 80, el: 14 }, spots: ["lowBack", "hamstringL", "belly"] },
  "gf-baer-hund": { ...flow(6, [bearPose, dogPose], 1, 0), camera: { az: 80, el: 14 }, spots: ["shoulderL", "calfL", "hamstringL"] },
  "gf-hocke-vorbeuge": { ...flow(6, [squatDeep(), squatFold], 0, 0), camera: { az: 40, el: 14 }, spots: ["groinL", "ankleL", "hamstringL"] },
  "gf-hocke-vorbeuge-rotation": {
    ...flow(10, [squatDeep(), squatDeep("L"), squatDeep(), squatDeep("R"), squatFold], 1, 0),
    camera: { az: 20, el: 16 },
    spots: ["upperBack", "groinL", "hamstringL"],
  },
  "gf-vorbeuge-halb": { ...flow(6, [foldDown, foldHalf], 1, 0.2), camera: { az: 75, el: 12 }, spots: ["hamstringL", "hamstringR", "lowBack"] },
  "gf-seitschritt-armbogen": {
    ...flow(8, [stepStand(false), stepOut(1, false), stepStand(false), stepOut(-1, false)], 1, 0),
    camera: { az: 10, el: 10 },
    spots: ["flankL", "flankR", "innerThighL"],
  },
  "gf-seitschritt-armbogen-paddel": {
    ...flow(8, [stepStand(true), stepOut(1, true), stepStand(true), stepOut(-1, true)], 1, 0),
    camera: { az: 10, el: 10 },
    spots: ["hipSideR", "flankR", "latR"],
    props: stepProp,
  },
};
void flat;
