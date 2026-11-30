// Adduktoren / Leiste, part B2: butterfly, frog, rock-back, straddle.
import { ALL_FOURS, BASES, flow, hold, ON_BACK, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

// ---------- butterfly (sitting) ----------
// lift: how high the knees stand (0.12 = dropped, 0.5 = raised); fold: forward lean of the torso
const butterfly = (lift: number, fold = 0, hands: "ankles" | "floor" = "ankles"): Pose => {
  const f = fold * (Math.PI / 180);
  const s = Math.sin(f);
  const c = Math.cos(f);
  const h = 0.86 - lift * 0.5; // knees come in a little when they are raised
  return {
    pelvis: { up: [0, 1, 0.1 + 0.4 * s], fwd: [0, -0.1 - 0.4 * s, 1] },
    chest: { up: [0, c, 0.2 + s], fwd: [0, -(0.2 + s), c] },
    head: { up: [0, c, 0.2 + s * 0.8], fwd: [0, -(0.2 + s * 0.8), c] },
    legL: { thigh: [h, lift, 0.5], shank: [-h, -0.3 - lift * 0.3, 0.42], foot: [-0.25, 0, 1] },
    legR: { thigh: [-h, lift, 0.5], shank: [h, -0.3 - lift * 0.3, 0.42], foot: [0.25, 0, 1] },
    armL:
      hands === "ankles"
        ? { wrist: { at: "ankleL", offset: [0.04, 0.08, -0.03] }, bend: [0.8, -0.3, -0.4] }
        : { wrist: { floor: [0.24, -0.02] }, bend: [0.4, 0, -1], hand: [0.2, 0, 1] },
    armR:
      hands === "ankles"
        ? { wrist: { at: "ankleR", offset: [-0.04, 0.08, -0.03] }, bend: [-0.8, -0.3, -0.4] }
        : { wrist: { floor: [-0.24, -0.02] }, bend: [-0.4, 0, -1], hand: [-0.2, 0, 1] },
  };
};

// ---------- butterfly on the back ----------
const butterflyBack = (together: number): Pose => {
  // together 0 = feet hip-wide, knees up; 1 = soles together, knees fallen out
  const x = 0.1 * (1 - together) + 0.01 * together;
  const z = 0.42 - 0.1 * together;
  return {
    pelvis: ON_BACK,
    head: { up: [0, -0.15, -1], fwd: [0, 1, -0.15] },
    legL: { ankle: { floor: [x, z] }, bend: [0.2 + 0.9 * together, 0.5, 0.1], foot: [0, 0, 1] },
    legR: { ankle: { floor: [-x, z] }, bend: [-0.2 - 0.9 * together, 0.5, 0.1], foot: [0, 0, 1] },
    armL: { upper: [0.5, -0.1, 1], fore: [0.3, 0, 1] },
    armR: { upper: [-0.5, -0.1, 1], fore: [-0.3, 0, 1] },
  };
};

// ---------- frog ----------
// back: how far the pelvis is behind the knee line (thigh z component, -0.35 = forward)
// arms: "hands" = straight arms, "forearms" = on the elbows
const frog = (back: number, arms: "hands" | "forearms", chestDown = 0): Pose => ({
  pelvis: { up: [0, 0.15 - chestDown * 0.2, 1], fwd: [0, -1, 0.15] },
  chest: { up: [0, 0.2 - chestDown, 1], fwd: [0, -1, 0.2 - chestDown] },
  head: { up: [0, 0.25 - chestDown, 1], fwd: [0, -1, 0.25 - chestDown] },
  legL: { thigh: [1, -1.1, back], shank: [0, -0.03, -1], foot: [1, 0, -0.1] },
  legR: { thigh: [-1, -1.1, back], shank: [0, -0.03, -1], foot: [-1, 0, -0.1] },
  armL: arms === "hands" ? { wrist: { floor: [0.185, 0.46] }, bend: [0.5, 0.3, 0] } : { wrist: { floor: [0.185, 0.72] }, bend: [0, -1, 0] },
  armR: arms === "hands" ? { wrist: { floor: [-0.185, 0.46] }, bend: [-0.5, 0.3, 0] } : { wrist: { floor: [-0.185, 0.72] }, bend: [0, -1, 0] },
  anchor: "kneeL",
  at: [0.38, 0],
});

// ---------- rock-back (left leg out to the side) ----------
// back: pelvis moves toward the right heel (0 = above the knee)
const rock = (back: number, arms: "hands" | "forearms", twist = 0): Pose => {
  const z = back; // metres
  const tz = Math.min(0.75, z / 0.43);
  const ty = -Math.sqrt(1 - tz * tz);
  const lean = arms === "forearms" ? -0.25 : -0.05 * back * 4;
  const chest: Pose["chest"] = {
    up: [0, 0.2 + lean, 1],
    fwd: twist
      ? [Math.sin((twist * Math.PI) / 180), -Math.cos((twist * Math.PI) / 180) * 0.97, 0.2]
      : [0, -1, 0.2 + lean],
  };
  return {
    pelvis: { up: [0, 0.15, 1], fwd: [0, -1, 0.15] },
    chest,
    head: twist ? { up: [0.2, 0.7, 0.4], fwd: [0.6, -0.5, 0.3] } : { up: [0, 0.25 + lean, 1], fwd: [0, -1, 0.25 + lean] },
    legR: { thigh: [-0.02, ty, tz], shank: [0, -0.03, -1], point: 70 },
    legL: { ankle: { floor: [0.85, 0] }, bend: [0.3, 1, 0.3], foot: [0, 0, 1] },
    armR: arms === "forearms" ? { wrist: { floor: [-0.185, 0.6] }, bend: [0, -1, 0] } : { wrist: { floor: [-0.185, 0.46] }, bend: [-0.5, 0.3, 0] },
    armL:
      twist > 0
        ? { upper: [0.1, 1, 0.1], fore: [0.05, 1, 0] }
        : arms === "forearms"
          ? { wrist: { floor: [0.185, 0.6] }, bend: [0, -1, 0] }
          : { wrist: { floor: [0.185, 0.46] }, bend: [0.5, 0.3, 0] },
    anchor: "kneeR",
    at: [-0.09, 0],
  };
};

// ---------- straddle sit ----------
// lean: torso angle in degrees; lz/rz: where the hands are on the floor (z)
const straddle = (lean: number, lz: number, rz: number, forearms = false): Pose => {
  const a = (lean * Math.PI) / 180;
  const p = a * 0.45;
  return {
    pelvis: { up: [0, Math.cos(p), Math.sin(p)], fwd: [0, -Math.sin(p), Math.cos(p)] },
    chest: { up: [0, Math.cos(a), Math.sin(a)], fwd: [0, -Math.sin(a), Math.cos(a)] },
    head: { up: [0, Math.cos(a * 0.9), Math.sin(a * 0.9)], fwd: [0, -Math.sin(a * 0.9), Math.cos(a * 0.9)] },
    legL: { thigh: [0.73, -0.04, 0.68], shank: [0.73, -0.02, 0.68] },
    legR: { thigh: [-0.73, -0.04, 0.68], shank: [-0.73, -0.02, 0.68] },
    armL: { wrist: { floor: [0.07, lz] }, bend: forearms ? [0.3, 0.5, -0.2] : [0.8, 0.3, -0.3] },
    armR: { wrist: { floor: [-0.07, rz] }, bend: forearms ? [-0.3, 0.5, -0.2] : [-0.8, 0.3, -0.3] },
  };
};

const walk = (t: number, lz: number, rz: number): Pose => straddle(48 * t, lz, rz);

const BLOCK = { type: "box", at: [0, -0.1], size: [0.3, 0.1, 0.25] } as const;
// start: hands rest on the thighs; end: fingertips on the floor in front
const onBlock = (lean: number, floorZ: number | null): Pose => ({
  ...straddle(lean, 0.3, 0.3),
  legL: { thigh: [0.66, -0.2, 0.72], shank: [0.66, -0.1, 0.72] },
  legR: { thigh: [-0.66, -0.2, 0.72], shank: [-0.66, -0.1, 0.72] },
  armL: floorZ === null ? { wrist: { at: "kneeL", offset: [-0.17, 0.09, -0.15] }, bend: [0.8, 0.2, -0.5] } : { wrist: [0.1, 0.06, floorZ], bend: [0.8, 0.3, -0.3], hand: [0, -0.8, 0.5] },
  armR: floorZ === null ? { wrist: { at: "kneeR", offset: [0.17, 0.09, -0.15] }, bend: [-0.8, 0.2, -0.5] } : { wrist: [-0.1, 0.06, floorZ], bend: [-0.8, 0.3, -0.3], hand: [0, -0.8, 0.5] },
});

export const anims: AnimSet = {
  "ad-schmetterling": { ...hold(butterfly(0.5), butterfly(0.12)), camera: { az: 10, el: 14 }, spots: ["innerThighL", "innerThighR", "groinL"] },
  "ad-schmetterling-vorbeuge": { ...hold(butterfly(0.15), butterfly(0.15, 45)), camera: { az: 50, el: 14 }, spots: ["innerThighL", "innerThighR", "gluteL"] },
  "ad-schmetterling-aktiv": {
    ...flow(8, [butterfly(0.35, 0, "floor"), butterfly(0.15, 0, "floor"), butterfly(0.15, 0, "floor"), butterfly(0.35, 0, "floor")], 1, 0),
    camera: { az: 10, el: 14 },
    spots: ["hipSideL", "hipSideR", "innerThighL"],
  },
  "ad-schmetterling-rueckenlage": { ...hold(butterflyBack(0), butterflyBack(1)), camera: { az: 25, el: 35 }, spots: ["innerThighL", "innerThighR", "groinL"] },
  "ad-frosch": { ...hold(frog(0, "hands"), frog(0.3, "forearms", 0.25)), camera: { az: 150, el: 40 }, spots: ["innerThighL", "innerThighR", "groinL"] },
  "ad-frosch-dynamisch": { ...flow(6, [frog(0, "hands"), frog(0.45, "hands"), frog(-0.35, "hands")], 1), camera: { az: 70, el: 20 }, spots: ["innerThighL", "innerThighR"] },
  "ad-rockback": { ...flow(5, [rock(0, "hands"), rock(0.25, "hands")], 1, 0.2), camera: { az: 20, el: 40 }, spots: ["innerThighL", "groinL"] },
  "ad-rockback-gehalten": { ...hold(rock(0, "hands"), rock(0.25, "forearms")), camera: { az: 20, el: 40 }, spots: ["innerThighL", "groinL"] },
  "ad-rockback-rotation": { ...flow(6, [rock(0.15, "hands"), rock(0.15, "hands", 68)], 1), camera: { az: 15, el: 30 }, spots: ["innerThighL", "midBack"] },
  "ad-graetschsitz": { ...hold(straddle(0, 0.12, 0.12), straddle(45, 0.55, 0.55, true)), camera: { az: 30, el: 18 }, spots: ["innerThighL", "innerThighR", "hamstringL"] },
  "ad-graetschsitz-haende-wandern": {
    ...flow(10, [walk(0, 0.12, 0.12), walk(0.25, 0.2, 0.12), walk(0.5, 0.2, 0.36), walk(0.75, 0.55, 0.36), walk(1, 0.55, 0.7), walk(1, 0.55, 0.7), walk(0.5, 0.36, 0.36), walk(0.15, 0.15, 0.15)], 4),
    camera: { az: 30, el: 18 },
    spots: ["innerThighL", "innerThighR", "hamstringL"],
  },
  "ad-graetschsitz-erhoeht": { ...hold(onBlock(0, null), onBlock(28, 0.34)), camera: { az: 60, el: 14 }, spots: ["innerThighL", "innerThighR", "kneeBackL"], props: [BLOCK] },
};
