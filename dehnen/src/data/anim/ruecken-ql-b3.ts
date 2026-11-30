// Rücken / QL, Gruppe b3: Päckchen, Beckenkippen, Sphinx, Kobra, Abrollen, Skorpion.
import { armDownL, armDownR, BASES, CHAIR, flow, hold, ON_BACK, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// --- Päckchen: Knie zur Brust, Hände an den Schienbeinen ---
const kneeUp = { thigh: [0.15, 0.82, -0.55], shank: [0, -0.75, 0.66] } as const;
const paeckchen: Pose = withPose(BASES.supine, {
  legL: { thigh: [0.15, 0.82, -0.55], shank: [0.02, -0.4, 0.92] },
  legR: { thigh: [-0.15, 0.82, -0.55], shank: [-0.02, -0.4, 0.92] },
  armL: { wrist: { at: "kneeL", offset: [0.07, -0.08, 0.1] }, bend: [1, 0, -0.2] },
  armR: { wrist: { at: "kneeR", offset: [-0.07, -0.08, 0.1] }, bend: [-1, 0, -0.2] },
  head: { up: [0, -0.12, -1], fwd: [0, 1, -0.12] },
});
void kneeUp;
const paeckchenEin: Pose = withPose(BASES.supine, {
  legL: { thigh: [0.3, 0.8, -0.5], shank: [0.05, -0.4, 0.92] },
  armL: { wrist: { at: "kneeL", offset: [-0.02, -0.09, 0.12] }, bend: [1, 0, -0.2] },
  armR: { wrist: { at: "kneeL", offset: [-0.08, -0.1, 0.13] }, bend: [-1, 0, -0.2] },
  head: { up: [0, -0.12, -1], fwd: [0, 1, -0.12] },
});

// --- Becken kippen (Rückenlage, Beine angestellt) ---
const tiltBack = (s: number): Pose =>
  withPose(BASES.supineHook, {
    pelvis: { up: [0, s, -1], fwd: [0, 1, s] },
    chest: ON_BACK,
    head: { up: [0, -0.12, -1], fwd: [0, 1, -0.12] },
  });

// --- Becken seitlich kippen (Beine gestreckt) ---
const hike = (s: number): Pose =>
  withPose(BASES.supine, {
    pelvis: { up: [0.22 * s, 0, -1], fwd: [0, 1, 0] },
    chest: ON_BACK,
    head: { up: [0, -0.12, -1], fwd: [0, 1, -0.12] },
    legL: { thigh: [0.06 + 0.06 * s, -0.03, 1], shank: [0.02 * s, -0.04, 1] },
    legR: { thigh: [-0.06 + 0.06 * s, -0.03, 1], shank: [0.02 * s, -0.04, 1] },
  });

// --- Becken kippen im Sitzen ---
const sitTilt = (a: number, ch: number): Pose => {
  const r = (a * Math.PI) / 180;
  return withPose(BASES.chairSit, {
    pelvis: { up: [0, Math.cos(r), -Math.sin(r)], fwd: [0, Math.sin(r), Math.cos(r)] },
    chest: { up: [0, 1, ch], fwd: [0, -ch, 1] },
    head: { up: [0, 1, 0], fwd: [0, 0, 1] },
  });
};

// --- Sphinx und Kobra ---
const proneFeet = { legL: BASES.prone.legL, legR: BASES.prone.legR };
const sphinx: Pose = {
  pelvis: { up: [0, 0.14, 1], fwd: [0, -1, 0.14] },
  chest: { up: [0, 0.58, 0.81], fwd: [0, -0.81, 0.58] },
  head: { up: [0, 1, 0.1], fwd: [0, -0.1, 1] },
  ...proneFeet,
  armL: { upper: [0.02, -1, 0.04], fore: [0, -0.04, 1], hand: [0, -0.1, 1] },
  armR: { upper: [-0.02, -1, 0.04], fore: [0, -0.04, 1], hand: [0, -0.1, 1] },
};
const kobraStart: Pose = withPose(BASES.prone, {
  armL: { wrist: { floor: [0.22, 0.3] }, bend: [0.4, 1, -0.6] },
  armR: { wrist: { floor: [-0.22, 0.3] }, bend: [-0.4, 1, -0.6] },
});
const kobra: Pose = {
  pelvis: { up: [0, 0.22, 1], fwd: [0, -1, 0.22] },
  chest: { up: [0, 0.74, 0.67], fwd: [0, -0.67, 0.74] },
  head: { up: [0, 1, 0.1], fwd: [0, -0.1, 1] },
  ...proneFeet,
  armL: { wrist: { floor: [0.2, 0.4] }, bend: [0.5, 0.2, -1] },
  armR: { wrist: { floor: [-0.2, 0.4] }, bend: [-0.5, 0.2, -1] },
};

// --- Abrollen: die Kurve wandert von Kopf bis Becken ---
const fr = (deg: number) => {
  const r = (deg * Math.PI) / 180;
  return { up: [0, Math.cos(r), Math.sin(r)] as [number, number, number], fwd: [0, -Math.sin(r), Math.cos(r)] as [number, number, number] };
};
const rollSteps = (steps: number[][], legs: Pick<Pose, "legL" | "legR">, extra: Partial<Pose>): Pose[] =>
  steps.map(([p, c, h]) => ({
    pelvis: fr(p),
    chest: fr(c),
    head: fr(h),
    ...legs,
    armL: { upper: [0.1, -1, 0.12], fore: [0.05, -1, 0.1] },
    armR: { upper: [-0.1, -1, 0.12], fore: [-0.05, -1, 0.1] },
    ...extra,
  }));
const rollDown = [[0, 0, 0], [0, 0, 45], [0, 30, 75], [12, 70, 105], [40, 115, 150], [65, 135, 165]];
const roll = (steps: number[][], legs: Pick<Pose, "legL" | "legR">, extra: Partial<Pose>) => {
  const p = rollSteps(steps, legs, extra);
  return [...p, p[5], ...p.slice(1, 5).reverse()];
};
const softLegs: Pick<Pose, "legL" | "legR"> = {
  legL: { thigh: [0.04, -1, 0.17], shank: [0, -1, -0.12] },
  legR: { thigh: [-0.04, -1, 0.17], shank: [0, -1, -0.12] },
};
const wallLegs: Pick<Pose, "legL" | "legR"> = {
  legL: { thigh: [0.06, -0.88, 0.47], shank: [0, -1, -0.07] },
  legR: { thigh: [-0.06, -0.88, 0.47], shank: [0, -1, -0.07] },
};
const wallSteps = [[0, 0, 0], [0, 0, 40], [0, 25, 70], [8, 50, 95], [18, 70, 115], [25, 85, 130]];

// --- Skorpion: Fuss kreuzt hinter dem Körper zur Gegenseite ---
const scorpion = (s: number): Pose => ({
  pelvis: { up: [0, 0, 1], fwd: [-0.7 * s, -0.7, 0] },
  chest: { up: [0, 0, 1], fwd: [0, -1, 0] },
  head: { up: [0, 0.12, 1], fwd: [0, -1, 0.12] },
  legL: s > 0 ? { thigh: [-0.1, 0.7, -0.7], shank: [-0.95, -0.2, 0.2], point: 60 } : { thigh: [0.05, -0.03, -1], shank: [0, -0.1, -1], point: 72 },
  legR: s < 0 ? { thigh: [0.1, 0.7, -0.7], shank: [0.95, -0.2, 0.2], point: 60 } : { thigh: [-0.05, -0.03, -1], shank: [0, -0.1, -1], point: 72 },
  armL: { upper: [1, -0.05, 0], fore: [1, -0.05, 0] },
  armR: { upper: [-1, -0.05, 0], fore: [-1, -0.05, 0] },
});
const scorpStart: Pose = withPose(scorpion(0), { pelvis: { up: [0, 0, 1], fwd: [0, -1, 0] } });

export const anims: AnimSet = {
  "rq-paeckchen": { ...hold(BASES.supine, paeckchen), camera: { az: 60, el: 18 }, spots: ["lowBack", "gluteL", "gluteR"] },
  "rq-paeckchen-einbeinig": { ...hold(BASES.supine, paeckchenEin), camera: { az: 55, el: 20 }, spots: ["lowBack", "gluteL"] },
  "rq-becken-kippen": { ...flow(6, [tiltBack(-0.22), tiltBack(0.22)], 0, 0.3), camera: { az: 90, el: 8 }, spots: ["lowBack", "belly"] },
  "rq-becken-kippen-seitlich": { ...flow(6, [hike(1), hike(-1)], 0, 0.3), camera: { az: 20, el: 65 }, spots: ["flankL", "flankR", "lowBack"] },
  "rq-becken-kippen-sitz": {
    ...flow(6, [sitTilt(-17, -0.1), sitTilt(17, 0.08)], 0, 0.3),
    camera: { az: 90, el: 10 },
    spots: ["lowBack"],
    props: [CHAIR],
  },
  "rq-sphinx": { ...hold(BASES.prone, sphinx), camera: { az: 80, el: 12 }, spots: ["lowBack", "belly"] },
  "rq-kobra": { ...hold(kobraStart, kobra), camera: { az: 75, el: 12 }, spots: ["lowBack", "belly", "hipFrontL"] },
  "rq-abrollen": {
    ...flow(12, roll(rollDown, softLegs, { anchor: "ankleR" }), 5),
    camera: { az: 80, el: 8 },
    spots: ["upperBack", "midBack", "lowBack", "hamstringL"],
  },
  "rq-abrollen-wand": {
    ...flow(12, roll(wallSteps, wallLegs, { anchor: "pelvis" }), 5),
    camera: { az: 80, el: 8 },
    spots: ["upperBack", "midBack", "lowBack"],
    props: [{ type: "wall", axis: "z", at: -0.13, faces: 1 }],
  },
  "rq-skorpion": {
    ...flow(8, [scorpStart, scorpion(1), scorpStart, scorpion(-1)], 1),
    camera: { az: 150, el: 50 },
    spots: ["hipFrontL", "hipFrontR", "lowBack"],
  },
};
void armDownL;
void armDownR;
