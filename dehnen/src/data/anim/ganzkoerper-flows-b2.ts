// Ganzkörper-Flows, Gruppe b2: Ausfallschritt-Aufdrehen, Spiderman, Raupengang, Hund, Bär, Hocke, Vorbeuge, Seitschritt.
import { armDownL, armDownR, BASES, flow, flat, hold, sag, turnFrame, UP, UPRIGHT } from "../../figure/bases.ts";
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
const spiderEnd: Pose = {
  pelvis: { up: [0, 0.45, 0.89], fwd: [0, -0.89, 0.45] },
  chest: { up: [0, 0.5, 0.87], fwd: [0, -0.87, 0.5] },
  legL: { thigh: sag(-45), shank: [0, -0.03, -1], point: 68 },
  legR: { ankle: { floor: [-0.4, 0.72] }, bend: [-0.6, 0.25, 1] },
  armL: { wrist: { floor: [0.14, 0.75] }, bend: [0.5, 0.3, -0.5] },
  armR: { wrist: { floor: [-0.14, 0.75] }, bend: [-0.5, 0.3, -0.5] },
  anchor: "kneeL",
};
const spiderStart: Pose = { ...BASES.quadruped, anchor: "kneeL" };

const spiderDyn = (low: boolean): Pose => ({
  pelvis: low ? { up: [0, 0.5, 0.87], fwd: [0, -0.87, 0.5] } : { up: [0, 0.4, 0.92], fwd: [0, -0.92, 0.4] },
  chest: low ? { up: [0, 0.75, 0.66], fwd: [0, -0.66, 0.75] } : { up: [0, 0.4, 0.92], fwd: [0, -0.92, 0.4] },
  head: low ? { up: [0, 0.95, 0.3], fwd: [0, -0.3, 0.95] } : { up: [0, 0.5, 0.85], fwd: [0, -0.85, 0.5] },
  legL: low ? { thigh: [0.03, -0.35, -1], shank: [0, -0.35, -1], point: -30 } : { thigh: [0.03, -0.45, -1], shank: [0, -0.45, -1], point: -35 },
  legR: { ankle: { floor: [-0.4, 1.1] }, bend: low ? [-0.6, 0.15, 1] : [-0.6, 0.35, 1] },
  armL: { wrist: { floor: [0.14, 1.15] }, bend: [0.5, 0.3, -0.5] },
  armR: { wrist: { floor: [-0.14, 1.15] }, bend: [-0.5, 0.3, -0.5] },
  anchor: "ankleL",
});

// ---------- inchworm: feet fixed, hands walk out ----------
const wormFeet = (y: number, ankleY: number, point?: number): Pick<Pose, "legL" | "legR" | "anchor" | "y"> => ({
  legL: { ankle: [0.2, ankleY, 0], bend: [0, 0.1, 1], point },
  legR: { ankle: [0, ankleY, 0], bend: [0, 0.1, 1], point },
  anchor: "ankleR",
  y,
});
const wormStand: Pose = {
  pelvis: UPRIGHT,
  legL: { thigh: [0.04, -1, 0], shank: [0, -1, 0] },
  legR: { thigh: [-0.04, -1, 0], shank: [0, -1, 0] },
  armL: armDownL,
  armR: armDownR,
  anchor: "ankleR",
};
const wormFold: Pose = {
  pelvis: { up: [0, 0.35, 0.94], fwd: [0, -0.94, 0.35] },
  chest: { up: [0, -0.9, 0.4], fwd: [0, -0.4, -0.9] },
  head: { up: [0, -0.9, 0.4], fwd: [0, -0.4, -0.9] },
  ...wormFeet(0.84, 0.07),
  armL: { wrist: { floor: [0.29, 0.45] }, bend: [0.5, 0.2, -0.5] },
  armR: { wrist: { floor: [-0.09, 0.45] }, bend: [-0.5, 0.2, -0.5] },
};
const wormMid: Pose = {
  pelvis: { up: [0, 0.5, 0.86], fwd: [0, -0.86, 0.5] },
  chest: { up: [0, 0.35, 0.94], fwd: [0, -0.94, 0.35] },
  head: { up: [0, 0.4, 0.9], fwd: [0, -0.9, 0.4] },
  ...wormFeet(0.62, 0.09, -20),
  armL: { wrist: { floor: [0.29, 0.9] }, bend: [0.5, 0.3, -0.5] },
  armR: { wrist: { floor: [-0.09, 0.9] }, bend: [-0.5, 0.3, -0.5] },
};
const wormPlank: Pose = {
  pelvis: { up: [0, 0.35, 0.94], fwd: [0, -0.94, 0.35] },
  head: { up: [0, 0.35, 1], fwd: [0, -1, 0.35] },
  ...wormFeet(0.4, 0.09, -25),
  armL: { wrist: { under: "shoulderL" } },
  armR: { wrist: { under: "shoulderR" } },
};
const wormPike: Pose = {
  pelvis: { up: [0, -0.5, 0.86], fwd: [0, -0.86, -0.5] },
  head: { up: [0, -0.8, 0.6], fwd: [0, -0.6, -0.8] },
  ...wormFeet(0.86, 0.04),
  armL: { wrist: { floor: [0.29, 0.7] }, bend: [0.5, 0.3, 0] },
  armR: { wrist: { floor: [-0.09, 0.7] }, bend: [-0.5, 0.3, 0] },
};

// ---------- dog / cobra / bear: hands and feet fixed ----------
const WL = 0.185;
const fixed = (y: number, ankleY: number, footZ: number, point?: number): Pick<Pose, "legL" | "legR" | "armL" | "armR" | "anchor" | "y"> => ({
  legL: { ankle: [0.1 + WL - 0.185, ankleY, footZ], bend: [0, 0.2, 1], point },
  legR: { ankle: [-0.1 + WL - 0.185 - 0.0, ankleY, footZ], bend: [0, 0.2, 1], point },
  armL: { wrist: { floor: [WL, 0] }, bend: [0.8, 0.3, 0] },
  armR: { wrist: { floor: [-WL, 0] }, bend: [-0.8, 0.3, 0] },
  anchor: "wristL",
  y,
});
const dogPose: Pose = {
  pelvis: { up: [0, -0.64, 0.77], fwd: [0, -0.77, -0.64] },
  head: { up: [0, -0.8, 0.6], fwd: [0, -0.6, -0.8] },
  ...fixed(0.8, 0.08, -1.05, 0),
};
const cobraPose: Pose = {
  pelvis: { up: [0, 0.5, 0.85], fwd: [0, -0.85, 0.5] },
  chest: { up: [0, 0.95, 0.3], fwd: [0, -0.3, 0.95] },
  head: { up: [0, 1, 0.1], fwd: [0, -0.1, 1] },
  ...fixed(0.17, 0.09, -1.05, 60),
};
const bearPose: Pose = {
  pelvis: { up: [0, 0.05, 1], fwd: [0, -1, 0.05] },
  head: { up: [0, 0.05, 1], fwd: [0, -1, 0.05] },
  ...fixed(0.55, 0.1, -1.0, 60),
};
const bearDog: Pose = { ...dogPose, ...fixed(0.8, 0.08, -1.0, 0) };

// ---------- squat to forward fold: feet and hands fixed ----------
const HL: Pose["legL"] = { ankle: [0.225, 0.07, 0.1], foot: [0.34, 0, 0.94] };
const squatFeet = (y: number, bend: [number, number, number]): Pick<Pose, "legL" | "legR" | "anchor" | "y"> => ({
  legL: { ...(HL as object), bend } as Pose["legL"],
  legR: { ankle: [-0.225, 0.07, 0.1], foot: [-0.34, 0, 0.94], bend: [-bend[0], bend[1], bend[2]] },
  anchor: "pelvis",
  y,
});
const grabToes = (open?: "L" | "R"): Pick<Pose, "armL" | "armR"> => ({
  armL: open === "L" ? { upper: [0.45, 0.85, -0.1], fore: [0.3, 1, -0.1] } : { wrist: { at: "toeL", offset: [0, 0.07, -0.03] }, bend: [-0.3, -0.2, 0.4] },
  armR: open === "R" ? { upper: [-0.45, 0.85, -0.1], fore: [-0.3, 1, -0.1] } : { wrist: { at: "toeR", offset: [0, 0.07, -0.03] }, bend: [0.3, -0.2, 0.4] },
});
const squatDeep = (open?: "L" | "R"): Pose => {
  const base: Frame = { up: [0, 0.87, 0.5], fwd: [0, -0.5, 0.87] };
  const rot = open === "L" ? 50 : open === "R" ? -50 : 0;
  const chest = rot ? turnFrame(base, base.up, rot) : base;
  return {
    pelvis: { up: [0, 0.75, 0.66], fwd: [0, -0.66, 0.75] },
    chest,
    head: open ? turnFrame({ up: [0, 0.87, 0.5], fwd: [0, -0.5, 0.87] }, base.up, rot) : { up: UP, fwd: [0, 0, 1] },
    ...squatFeet(0.3, [0.5, 0.3, 0.8]),
    ...grabToes(open),
  };
};
const squatFold: Pose = {
  pelvis: { up: [0, 0.35, 0.94], fwd: [0, -0.94, 0.35] },
  chest: { up: [0, -0.85, 0.5], fwd: [0, -0.5, -0.85] },
  head: { up: [0, -0.9, 0.4], fwd: [0, -0.4, -0.9] },
  ...squatFeet(0.86, [0.05, 0, 1]),
  ...grabToes(),
};

// ---------- standing fold to half lift ----------
const foldFeet = (y: number, thigh: [number, number, number], shank: [number, number, number]): Pick<Pose, "legL" | "legR" | "anchor"> => ({
  legL: { thigh: [0.03, thigh[1], thigh[2]], shank },
  legR: { thigh: [-0.03, thigh[1], thigh[2]], shank },
  anchor: "ankleR",
});
const foldDown: Pose = {
  pelvis: { up: [0, 0.35, 0.94], fwd: [0, -0.94, 0.35] },
  chest: { up: [0, -0.95, 0.3], fwd: [0, -0.3, -0.95] },
  head: { up: [0, -0.95, 0.3], fwd: [0, -0.3, -0.95] },
  ...foldFeet(0, [0, -0.99, 0.14], [0, -0.99, -0.14]),
  armL: { wrist: { floor: [0.2, 0.22] }, bend: [0.5, 0.1, -0.3] },
  armR: { wrist: { floor: [0.0, 0.22] }, bend: [-0.5, 0.1, -0.3] },
};
const foldHalf: Pose = {
  pelvis: { up: [0, 0.1, 1], fwd: [0, -1, 0.1] },
  chest: { up: [0, 0.03, 1], fwd: [0, -1, 0.03] },
  head: { up: [0, 0.03, 1], fwd: [0, -1, 0.03] },
  ...foldFeet(0, [0, -0.97, 0.25], [0, -0.99, -0.1]),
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
/** s = +1: the left foot steps out (right foot stays), s = -1: the right foot steps out. */
const stepOut = (s: 1 | -1, paddle: boolean): Pose => {
  const side = s === 1;
  const chest: Frame = { up: [0.42 * s, 0.91, 0.1], fwd: [0, -0.1, 1] };
  const lead = { ankle: { floor: [side ? 1.0 : -0.8, 0] as [number, number] }, bend: [0.25 * s, 0.3, 1] as [number, number, number] };
  const stay = { ankle: { floor: [side ? 0 : 0.2, 0] as [number, number] }, bend: [0, 0.1, 1] as [number, number, number] };
  const up = (o: number) => [o * s, 1, 0] as [number, number, number];
  const armUp = paddle ? { space: "body" as const, upper: [0.3, 1, 0] as [number, number, number], fore: [0.3, 1, 0] as [number, number, number] } : undefined;
  const armUpR = paddle ? { space: "body" as const, upper: [-0.3, 1, 0] as [number, number, number], fore: [-0.3, 1, 0] as [number, number, number] } : undefined;
  const reach = { upper: [0.55 * s, 0.82, 0] as [number, number, number], fore: [0.7 * s, 0.7, 0] as [number, number, number] };
  const thigh = (j: "kneeL" | "kneeR") => ({ wrist: { at: j, offset: [-0.12 * s, 0.1, -0.05] as [number, number, number] }, bend: [0.5 * s, 0, -0.6] as [number, number, number] });
  void up;
  return {
    pelvis: { up: [0.1 * s, 1, 0], fwd: [0, -0.05, 1] },
    chest,
    legL: side ? lead : stay,
    legR: side ? stay : lead,
    armL: paddle ? armUp! : side ? thigh("kneeL") : reach,
    armR: paddle ? armUpR! : side ? reach : thigh("kneeR"),
    anchor: side ? "ankleR" : "ankleL",
    at: side ? [0, 0] : [0.2, 0],
    y: 0.62,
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
  "gf-inchworm": { ...flow(12, [wormStand, wormFold, wormMid, wormPlank, wormPike, wormFold], 3, 0.1), camera: { az: 70, el: 14 }, spots: ["hamstringL", "hamstringR", "belly"] },
  "gf-hund-kobra": { ...flow(8, [dogPose, cobraPose], 1, 0), camera: { az: 80, el: 14 }, spots: ["lowBack", "hamstringL", "belly"] },
  "gf-baer-hund": { ...flow(6, [bearPose, bearDog], 1, 0), camera: { az: 80, el: 14 }, spots: ["shoulderL", "calfL", "hamstringL"] },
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
