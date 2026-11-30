// Core strength, part 1: forearm planks, side planks, Copenhagen, dead bug.
import { BASES, flow, hold, ON_BACK, withPose } from "../../figure/bases.ts";
import type { Arm, AnimSet, Pose } from "../../figure/pose.ts";

// ---------- forearm plank family (head toward +Z, belly down) ----------
const fore = (side: "L" | "R"): Arm => ({ wrist: { under: `shoulder${side}`, offset: [0, 0.27] }, bend: [0, -1, 0] });
const forearms = { armL: fore("L"), armR: fore("R") };

/** Forearm plank on the toes; `lift` raises one leg (L or R) straight back. */
const forearmPlank = (lift?: "L" | "R"): Pose => {
  const leg = (s: "L" | "R") => {
    const x = s === "L" ? 0.03 : -0.03;
    return lift === s ? { thigh: [x, 0.08, -1] as [number, number, number], shank: [x, 0.08, -1] as [number, number, number], point: -25 } : { thigh: [x, -0.09, -1] as [number, number, number], shank: [x, -0.09, -1] as [number, number, number], point: -25 };
  };
  return {
    pelvis: { up: [0, 0.09, 1], fwd: [0, -1, 0.09] },
    head: { up: [0, 0.15, 1], fwd: [0, -1, 0.15] },
    legL: leg("L"),
    legR: leg("R"),
    ...forearms,
  };
};
const proneForearms: Pose = {
  pelvis: { up: [0, 0, 1], fwd: [0, -1, 0] },
  chest: { up: [0, 1, 1], fwd: [0, -1, 1] },
  head: { up: [0, 0.4, 1], fwd: [0, -1, 0.4] },
  legL: { thigh: [0.05, -0.02, -1], shank: [0.05, -0.05, -1], point: 72 },
  legR: { thigh: [-0.05, -0.02, -1], shank: [-0.05, -0.05, -1], point: 72 },
  ...forearms,
};
const kneeStart: Pose = {
  pelvis: { up: [0, 0.2, 1], fwd: [0, -1, 0.2] },
  chest: { up: [0, -0.3, 1], fwd: [0, -1, -0.3] },
  head: { up: [0, -0.1, 1], fwd: [0, -1, -0.1] },
  legL: { thigh: [0.02, -1, 0], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.02, -1, 0], shank: [0, -0.03, -1], point: 68 },
  ...forearms,
  anchor: "kneeL",
};
const kneePlank: Pose = {
  pelvis: { up: [0, 0.27, 1], fwd: [0, -1, 0.27] },
  head: { up: [0, 0.3, 1], fwd: [0, -1, 0.3] },
  legL: { thigh: [0.02, -0.27, -1], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.02, -0.27, -1], shank: [0, -0.03, -1], point: 68 },
  ...forearms,
  anchor: "kneeL",
};

// ---------- high plank with shoulder tap ----------
const wide = 0.12;
const highPlank = (tap?: "L" | "R"): Pose => {
  const other = tap === "L" ? "R" : "L";
  const tapArm = (s: "L" | "R"): Arm => ({ wrist: { at: `shoulder${other}`, offset: [0, -0.09, 0.02] }, bend: [s === "L" ? 0.5 : -0.5, -0.3, 0.8] });
  return withPose(BASES.plank, {
    legL: { thigh: [wide, -0.3, -1], shank: [wide, -0.3, -1], point: -25 },
    legR: { thigh: [-wide, -0.3, -1], shank: [-wide, -0.3, -1], point: -25 },
    armL: tap === "L" ? tapArm("L") : { wrist: { under: "shoulderL" } },
    armR: tap === "R" ? tapArm("R") : { wrist: { under: "shoulderR" } },
  });
};

// ---------- side plank family (lying on the LEFT side, head toward -Z, belly toward +X) ----------
const leftForearm: Arm = { wrist: { under: "shoulderL", offset: [0.27, 0] }, bend: [0, -1, 0] };
const handOnHip: Arm = { wrist: { at: "hipR", offset: [0, 0.1, 0] }, bend: [0, 1, 0] };
/** `s` = slope of the body line (head end higher), `prop` = chest propped up on the elbow (start). */
const side = (s: number, legs: Pose["legL"], legTop: Pose["legR"], propped = false): Pose => ({
  pelvis: { up: [0, s, -1], fwd: [1, 0, 0] },
  chest: propped ? { up: [0, 0.85, -0.75], fwd: [1, 0, 0] } : { up: [0, s, -1], fwd: [1, 0, 0] },
  head: propped ? { up: [0, 0.7, -1], fwd: [1, 0, 0] } : { up: [0, s, -1], fwd: [1, 0, 0] },
  legL: legs,
  legR: legTop,
  armL: leftForearm,
  armR: handOnHip,
});
const straight = (slope: number) => ({ thigh: [0, slope, 1] as [number, number, number], shank: [0, slope, 1] as [number, number, number], foot: [1, 0, 0] as [number, number, number] });
const bentBack = (slope: number) => ({ thigh: [0, slope, 1] as [number, number, number], shank: [-1, 0, 0.1] as [number, number, number], foot: [0, 0, 1] as [number, number, number] });
const sideKneeStart = side(0.05, bentBack(-0.02), bentBack(-0.02), true);
const sideKneeEnd = side(0.3, bentBack(-0.3), bentBack(-0.3));
const sideStart = side(0.05, straight(-0.02), straight(-0.02), true);
/** Straight side plank; `lift` raises the top (right) leg. */
const sidePlank = (lift = false): Pose => side(0.28, straight(-0.28), straight(lift ? 0.3 : -0.28));

// ---------- Copenhagen (lying on the RIGHT side, head toward -Z, belly toward -X, left leg on the box) ----------
const rightForearm: Arm = { wrist: { under: "shoulderR", offset: [-0.27, 0] }, bend: [0, -1, 0] };
type V = [number, number, number];
const copenhagen = (lifted: boolean, long: boolean): Pose => {
  const s = lifted ? 0 : 0.05; // spine slope (head end lower when lifted)
  const f: V = [-1, 0, 0];
  const top = long
    ? { thigh: [0, lifted ? 0.02 : 0.4, 1] as V, shank: [0, lifted ? 0.02 : 0.4, 1] as V, foot: f }
    : { thigh: [0, lifted ? 0.18 : 0.83, 1] as V, shank: [0, 0, 1] as V, foot: f };
  const bottom = { thigh: (lifted ? [0, -0.95, 0.3] : [0, -0.3, 0.95]) as V, shank: [0, -0.02, -1] as V, foot: f };
  return {
    pelvis: { up: [0, s, -1], fwd: [-1, 0, 0] },
    chest: lifted ? { up: [0, s, -1], fwd: [-1, 0, 0] } : { up: [0, 0.85, -0.75], fwd: [-1, 0, 0] },
    head: lifted ? { up: [0, s, -1], fwd: [-1, 0, 0] } : { up: [0, 0.7, -1], fwd: [-1, 0, 0] },
    legL: top,
    legR: bottom,
    armL: { wrist: { at: "hipL", offset: [0, 0.1, 0] }, bend: [0, 1, 0] },
    armR: rightForearm,
    y: lifted ? 0.5 : 0.22,
  };
};

// ---------- dead bug ----------
const tabletop = (armL: "up" | "down", armR: "up" | "down", legL: boolean, legR: boolean): Pose => {
  const arm = (s: "L" | "R", d: "up" | "down"): Arm => {
    const x = s === "L" ? 1 : -1;
    return d === "up" ? { upper: [0.05 * x, 1, 0.0], fore: [0.05 * x, 1, 0.0] } : { upper: [0.25 * x, 0.1, -1], fore: [0.25 * x, 0.1, -1] };
  };
  const leg = (s: "L" | "R", out: boolean) => {
    const x = s === "L" ? 1 : -1;
    return out ? { thigh: [0.06 * x, 0.06, 1] as [number, number, number], shank: [0.06 * x, 0.07, 1] as [number, number, number] } : { thigh: [0.05 * x, 1, 0.05] as [number, number, number], shank: [0.05 * x, 0, 1] as [number, number, number] };
  };
  return { pelvis: ON_BACK, head: { up: [0, 0, -1], fwd: [0, 1, -0.1] }, armL: arm("L", armL), armR: arm("R", armR), legL: leg("L", legL), legR: leg("R", legR) };
};
const dbStart = tabletop("up", "up", false, false);

const copBox = (z: number) => ({ type: "box" as const, at: [0, z + 0.2] as [number, number], size: [0.5, 0.58, 0.4] as [number, number, number] });

export const anims: AnimSet = {
  "kr-unterarmstuetz-knie": { ...hold(kneeStart, kneePlank), camera: { az: 80 }, spots: ["belly", "shoulderL", "gluteL"] },
  "kr-unterarmstuetz": { ...hold(proneForearms, forearmPlank()), camera: { az: 80 }, spots: ["belly", "shoulderL", "gluteL"] },
  "kr-unterarmstuetz-beinheben": {
    ...flow(8, [forearmPlank(), forearmPlank("L"), forearmPlank(), forearmPlank("R")], 1, 0.2),
    camera: { az: 70 },
    spots: ["belly", "gluteL", "gluteR"],
  },
  "kr-stuetz-schulter-tippen": {
    ...flow(4, [highPlank("L"), highPlank(), highPlank("R"), highPlank()], 0, 0.1),
    camera: { az: 50 },
    spots: ["belly", "flankL", "shoulderL"],
  },
  "kr-seitstuetz-knie": { ...hold(sideKneeStart, sideKneeEnd), camera: { az: 70, el: 14 }, spots: ["flankL", "hipSideL", "shoulderL"] },
  "kr-seitstuetz": { ...hold(sideStart, sidePlank()), camera: { az: 70, el: 14 }, spots: ["flankL", "hipSideL", "shoulderL"] },
  "kr-seitstuetz-beinheben": {
    ...flow(4, [sidePlank(), sidePlank(true)], 1, 0.3),
    camera: { az: 70, el: 14 },
    spots: ["hipSideL", "hipSideR", "gluteL"],
  },
  "kr-copenhagen-kurz": { ...hold(copenhagen(false, false), copenhagen(true, false)), camera: { az: -20, el: 14 }, spots: ["innerThighL", "flankR"], props: [copBox(0.42)] },
  "kr-copenhagen-lang": { ...hold(copenhagen(false, true), copenhagen(true, true)), camera: { az: -20, el: 14 }, spots: ["innerThighL", "flankR"], props: [copBox(0.78)] },
  "kr-dead-bug-arme": {
    ...flow(8, [dbStart, tabletop("down", "up", false, false), dbStart, tabletop("up", "down", false, false)], 1, 0.2),
    camera: { az: 80, el: 18 },
    spots: ["belly"],
  },
  "kr-dead-bug": {
    ...flow(10, [dbStart, tabletop("up", "down", true, false), dbStart, tabletop("down", "up", false, true)], 1, 0.2),
    camera: { az: 80, el: 18 },
    spots: ["belly", "flankL"],
  },
};
