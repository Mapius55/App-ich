// Hip flexor and quadriceps, part 1: half kneeling variations, couch stretch, low lunge, quad stretch standing and side lying.
// LEFT is the target side. See scripts/dehnen/POSEN.md.
import { armDownL, armHipL, armHipR, BASES, flat, flow, hold, sag, UP, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Arm, Frame, Leg, Pose, Prop } from "../../figure/pose.ts";

/** A torso frame tipped forward from upright (0 = upright, 90 = level with the belly down). */
const lean = (deg: number): Frame => ({ up: sag(180 - deg), fwd: sag(90 - deg) });
/** Pelvis slightly tucked under. */
const TUCKED: Frame = { up: [0, 1, -0.06], fwd: [0, 0.06, 1] };

/** Both hands resting on the front (right) thigh. */
const onThighL: Arm = { wrist: { at: "kneeR", offset: [0.06, 0.09, -0.2] }, bend: [0.7, -0.4, 0.5], hand: [-0.6, -0.3, 0.75] };
const onThighR: Arm = { wrist: { at: "kneeR", offset: [-0.03, 0.09, -0.15] }, bend: [-0.5, -0.2, -0.8] };
/** Fingertips on the floor (the arms of the figure are too short for flat hands in a lunge). */
const fingertips = (x: number, z: number, out: 1 | -1): Arm => ({ wrist: [x, 0.155, z], bend: [0.6 * out, 0.2, -0.7], hand: [0, -0.95, 0.3] });

// ---------- half kneeling: left knee on the floor at [0, 0], right foot planted in front ----------

/** The pelvis glides forward and tucks: the left thigh slopes back by `back` degrees. */
const kneelGlide = (back: number, patch: Partial<Pose> = {}): Pose =>
  withPose(BASES.halfKneel, { pelvis: TUCKED, chest: UPRIGHT, legL: { thigh: sag(-back), shank: [0, -0.03, -1], point: 68 }, ...patch });

// left arm up beside the ear, torso bends to the right
const armOverhead: Pose = kneelGlide(19, {
  chest: { up: [-0.22, 0.97, 0], fwd: [0, 0, 1] },
  head: { up: [-0.12, 1, 0], fwd: [0, 0, 1] },
  armL: { upper: [-0.24, 1, 0], fore: [-0.3, 1, 0.03] },
});

// rib cage turns to the right, toward the front leg
const rotated: Pose = kneelGlide(13, {
  chest: { up: UP, fwd: flat(-42) },
  head: { up: UP, fwd: flat(-55) },
  armL: { wrist: { at: "kneeR", offset: [0.02, 0.09, -0.1] }, bend: [0.6, -0.6, 0.2], hand: [-0.8, -0.5, 0.3] },
  armR: { wrist: { at: "hipR", offset: [-0.05, 0.08, -0.11] }, bend: [-0.7, 0, -0.7], hand: [0.5, -0.6, 0.3] },
});

// the left hand catches the left foot behind, the heel comes toward the buttock
const footReady: Pose = withPose(BASES.halfKneel, { armL: armDownL, armR: onThighR });
const footCaught: Pose = kneelGlide(10, {
  chest: { up: [0.04, 1, -0.04], fwd: flat(14) },
  head: UPRIGHT,
  legL: { thigh: sag(-10), shank: sag(-150), point: 35 },
  armL: { wrist: { at: "ankleL", offset: [0.07, 0.08, -0.03] }, bend: [0.5, 0, -0.85], hand: [-0.6, -0.3, -0.7] },
  armR: onThighR,
});

// ---------- couch stretch: the left shin goes up behind the knee ----------

const WALL: Prop = { type: "wall", axis: "z", at: -0.06, faces: 1 };
/** Left shin flat against the wall, toes up. */
const couchWall = (raised: boolean): Pose => ({
  pelvis: raised ? lean(3) : lean(38),
  chest: raised ? lean(12) : lean(64),
  head: raised ? lean(4) : lean(48),
  legL: { thigh: sag(raised ? -27 : -42), shank: [0, 1, -0.03], point: 80 },
  legR: { ankle: { floor: [-0.2, 0.74] }, bend: [-0.15, 1, 0.5] },
  armL: raised ? onThighL : fingertips(-0.04, 0.72, 1),
  armR: raised ? onThighR : fingertips(-0.36, 0.72, -1),
  anchor: "kneeL",
});

// a 45 cm chair is out of reach for a shin of 42 cm with this little knee bend: a low bench shows the same idea
const BENCH: Prop = { type: "box", at: [0, -0.51], size: [0.46, 0.3, 0.44] };
/** Left instep on the edge of the bench behind: much less knee bend than at the wall. */
const couchBench = (raised: boolean): Pose => ({
  pelvis: raised ? TUCKED : lean(20),
  chest: raised ? UPRIGHT : lean(32),
  legL: { thigh: sag(raised ? -13 : 3), shank: [0, 0.68, -0.73], point: 75 },
  legR: { ankle: { floor: [-0.2, 0.5] } },
  armL: onThighL,
  armR: onThighR,
  anchor: "kneeL",
});

// ---------- low lunge: right foot and both hands stay planted ----------

const LUNGE_FOOT: Leg = { ankle: { floor: [-0.2, 0.8] }, bend: [-0.15, 1, 0.4] };
const lungeHands = { armL: fingertips(-0.04, 0.72, 1), armR: fingertips(-0.36, 0.72, -1) };

/** Long and low: left knee far behind, pelvis low and forward, torso inclined over the front thigh. */
const lungeLow: Pose = {
  pelvis: lean(38),
  chest: lean(62),
  head: lean(52),
  legL: { thigh: sag(-46), shank: [0, -0.02, -1], point: 68 },
  legR: LUNGE_FOOT,
  ...lungeHands,
  anchor: "kneeL",
};
/** Way in: half kneeling, the knee 34 cm closer to the front foot (it slides back into the lunge). */
const lungeStart: Pose = withPose(BASES.halfKneel, { legR: LUNGE_FOOT, at: [0, 0.34] });
/** Hips pushed back above the left knee, right leg long in front with the toes lifted. */
const lungeBack: Pose = {
  pelvis: lean(72),
  chest: lean(82),
  head: lean(70),
  legL: { thigh: sag(-8), shank: [0, -0.03, -1], point: 68 },
  legR: { ...LUNGE_FOOT, foot: [0, 0.45, 0.9] },
  ...lungeHands,
  anchor: "kneeL",
};

// ---------- standing: heel to the buttock ----------

/** Standing on one leg, the hand of the same side holds the foot behind the body. */
const quadStand = (side: "L" | "R"): Pose => {
  const s = side === "L" ? 1 : -1;
  const bent: Leg = { thigh: [0.02 * s, -1, -0.14], shank: [0, 0.906, -0.423], point: 30 };
  const standing: Leg = { thigh: [-0.04 * s, -1, 0], shank: [0, -1, 0] };
  const grab: Arm = { wrist: { at: `ankle${side}`, offset: [0.06 * s, 0.07, -0.02] }, bend: [0.3 * s, 0, -1], hand: [-0.6 * s, -0.4, -0.7] };
  const balance: Arm = { upper: [-0.35 * s, -1, 0], fore: [-0.5 * s, -1, 0.15] };
  const trunk = { pelvis: TUCKED, chest: UPRIGHT };
  return side === "L" ? { ...trunk, legL: bent, legR: standing, armL: grab, armR: balance } : { ...trunk, legL: standing, legR: bent, armL: balance, armR: grab };
};

const STOOL: Prop = { type: "box", at: [0.2, -0.69], size: [0.46, 0.45, 0.44] };
const standHips: Pose = withPose(BASES.stand, { armL: armHipL, armR: armHipR, anchor: "ankleR" });
/** Left instep on the box behind, the standing knee bends and the body lowers. */
const footOnBox: Pose = {
  pelvis: TUCKED,
  chest: UPRIGHT,
  legL: { thigh: sag(-10), shank: [0, 0.06, -1], point: 70 },
  legR: { thigh: [-0.04, -0.94, 0.342], shank: sag(-15), foot: [0, 0, 1] },
  armL: armHipL,
  armR: armHipR,
  anchor: "ankleR",
};

// ---------- lying on the right side, the left leg on top ----------

/** `grab`: the left hand holds the left foot, thigh drawn back. `kneeUp`: the lower knee is held at the chest. */
const sideQuad = (grab: boolean, kneeUp: boolean): Pose => ({
  pelvis: kneeUp ? { up: [0.12, 0.1, -1], fwd: [-1, 0, -0.12] } : { up: [0, 0.1, -1], fwd: [-1, 0, 0] },
  chest: { up: [0, 0.16, -1], fwd: [-1, 0, 0] },
  head: { up: [0, kneeUp ? -0.8 : -0.45, -1], fwd: [-1, 0, 0] },
  legL: grab ? { thigh: [0.2, 0, 1], shank: [0.33, 0, -0.94], point: 30 } : { thigh: [-0.06, -0.08, 1], shank: [0.04, -0.08, 1], foot: [-1, 0, 0.1] },
  legR: kneeUp ? { thigh: [-0.94, -0.05, -0.34], shank: [0.15, -0.02, 1], foot: [-1, 0, 0.2] } : { thigh: [-0.5, -0.07, 0.87], shank: [0, -0.02, 1], foot: [-1, 0, 0.1] },
  armL: grab
    ? { wrist: { at: "ankleL", offset: [-0.03, 0.04, -0.06] }, bend: [0.5, 1, 0], hand: [0.7, -0.2, 0.3] }
    : { upper: [0.05, -0.12, 1], fore: [-0.05, -0.15, 1] },
  armR: kneeUp ? { wrist: { at: "kneeR", offset: [0.03, 0.08, -0.02] }, bend: [0.3, 0.6, -0.7], hand: [-0.8, -0.3, 0.4] } : { upper: [-0.1, -0.03, -1], fore: [-0.1, 0, -1] },
});

export const anims: AnimSet = {
  "hb-halbkniestand-arm-hoch": { ...hold(BASES.halfKneel, armOverhead), camera: { az: 20, el: 10 }, spots: ["hipFrontL", "belly", "flankL"] },
  "hb-halbkniestand-rotation": { ...hold(kneelGlide(13), rotated), camera: { az: 8, el: 14 }, spots: ["hipFrontL", "midBack"] },
  "hb-halbkniestand-fuss-greifen": { ...hold(footReady, footCaught), camera: { az: 78 }, spots: ["quadL", "hipFrontL"] },
  "hb-couch-stretch": { ...hold(couchWall(false), couchWall(true)), camera: { az: 75 }, spots: ["quadL", "hipFrontL"], props: [WALL] },
  "hb-couch-stretch-stuhl": { ...hold(couchBench(false), couchBench(true)), camera: { az: 78 }, spots: ["quadL", "hipFrontL"], props: [BENCH] },
  "hb-ausfallschritt-tief": { ...hold(lungeStart, lungeLow), camera: { az: 80 }, spots: ["hipFrontL", "quadL"] },
  "hb-ausfallschritt-tief-dynamisch": { ...flow(6, [lungeBack, lungeLow]), camera: { az: 80 }, spots: ["hipFrontL", "hamstringR"] },
  "hb-quad-stand": { ...hold(BASES.stand, quadStand("L")), camera: { az: 75 }, spots: ["quadL", "hipFrontL"] },
  "hb-quad-stand-stuhl": { ...hold(standHips, footOnBox), camera: { az: 75 }, spots: ["quadL", "hipFrontL"], props: [STOOL] },
  // 4 s per leg (1 s up, 1 s held, 1 s down, 1 s standing): left and right together are one round of 8 s
  "hb-quad-stand-dynamisch": { ...flow(2 * 4, [BASES.stand, quadStand("L"), BASES.stand, quadStand("R")], 1, 1), camera: { az: 55 }, spots: ["quadL", "quadR"] },
  "hb-quad-seitlage": { ...hold(sideQuad(false, false), sideQuad(true, false)), camera: { az: -65, el: 45 }, spots: ["quadL", "hipFrontL"] },
  "hb-quad-seitlage-knie-angezogen": { ...hold(sideQuad(false, true), sideQuad(true, true)), camera: { az: -65, el: 45 }, spots: ["hipFrontL", "quadL"] },
};
