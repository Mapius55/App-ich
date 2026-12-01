// Hip flexor and quadriceps, part 2: quad stretch lying prone, Thomas stretch, heel sit leaning back, leg swings, hip extension lying prone.
// LEFT is the target side. See scripts/dehnen/POSEN.md.
import { armHipL, BASES, flow, FWD, hold, ON_BACK, sag, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Arm, Frame, Leg, Pose, Prop } from "../../figure/pose.ts";

// ---------- lying prone (head toward +Z) ----------

/** The left leg in prone position: thigh lifted off the mat by `lift` degrees (0 = resting), knee bent by `knee` degrees. */
const proneLegL = (lift: number, knee: number, point: number): Leg => {
  const t = sag(-88 - lift);
  return { thigh: [0.05, t[1], t[2]], shank: sag(-88 - lift - knee), point };
};

/** Right forearm across on the floor, the forehead rests on it. */
const FOREHEAD_ARM_R: Arm = { wrist: { floor: [-0.14, 0.69] }, bend: [-1, -0.1, 0.2], hand: [1, 0, 0.12] };

/** Prone with the forehead on the right forearm; the left arm and the left leg do the work. */
const quadProne = (patch: Partial<Pose>): Pose =>
  withPose(BASES.prone, {
    chest: { up: [0, 0.12, 1], fwd: [0, -1, 0.12] },
    head: { up: [0, 0.45, 1], fwd: [0, -1, 0.45] },
    armR: FOREHEAD_ARM_R,
    ...patch,
  });

const quadProneStart: Pose = quadProne({ armL: { upper: [0.2, -0.13, -1], fore: [0.02, -0.12, -1] } });
/** The left hand holds the left ankle, the heel comes toward the buttock; the left shoulder lifts a little. */
const quadProneHeld: Pose = quadProne({
  chest: { up: [0, 0.2, 1], fwd: [0.31, -0.93, 0.19] },
  legL: proneLegL(0, 140, 40),
  armL: { wrist: { at: "ankleL", offset: [0.05, -0.01, 0.06] }, bend: [0.3, 1, 0], hand: [-0.6, 0.15, -0.75] },
});

/** With the strap: the left hand stays on the floor in front of the shoulder and slides forward by `pull` metres, the knee bends by `knee` degrees. */
const strapped = (knee: number, pull: number): Pose =>
  quadProne({
    legL: proneLegL(0, knee, 10),
    armL: { wrist: { floor: [0.25, 0.66 + pull] }, bend: [1, -0.1, 0], hand: [0, 0, 1] },
  });
/** The strap: from the hand over the left shoulder to the foot. */
const STRAP: Prop[] = [
  { type: "band", a: { at: "handL" }, b: { at: "shoulderL", offset: [0, 0.075, 0] } },
  { type: "band", a: { at: "shoulderL", offset: [0, 0.075, 0] }, b: { at: "ankleL" } },
];

/** Hands under the forehead (the base); the left leg lifts. */
const proneLift = (legL: Leg): Pose => withPose(BASES.prone, { legL });
const liftStraight: Pose = proneLift(proneLegL(11, 2, 60));
/** Knee at a right angle, the shin stays vertical, the sole faces the ceiling. */
const liftBent = (lift: number): Pose => proneLift(proneLegL(lift, 92 - lift, 0));

// ---------- lying on the back (head toward -Z) ----------

/** A knee drawn to the chest. */
const hugged = (s: 1 | -1): Leg => ({ thigh: [0.07 * s, 0.72, -0.69], shank: [0, -0.05, 1] });
/** A hand on the shin just below the knee. */
const onShin = (knee: "kneeL" | "kneeR", s: 1 | -1, dx: number): Arm => ({
  wrist: { at: knee, offset: [dx, 0.05, 0.08] },
  bend: [s, -0.2, 0.3],
  hand: [-0.7 * s, -0.5, 0.3],
});

// the mannequin's foot would stand on the floor beside a bench of 45 cm: a higher bench lets the leg hang freely
const BENCH: Prop = { type: "box", at: [0, -0.44], size: [0.6, 0.62, 1] };
/** On the bench, buttocks at the edge. `released`: the left leg hangs over the edge, both hands hold the right knee. */
const thomasBench = (released: boolean): Pose => ({
  pelvis: ON_BACK,
  legL: released ? { thigh: [0.04, -0.26, 0.966], shank: sag(-12), point: 15 } : hugged(1),
  legR: hugged(-1),
  armL: released ? onShin("kneeR", 1, 0.07) : onShin("kneeL", 1, 0.04),
  armR: onShin("kneeR", -1, -0.05),
});

const BLOCK: Prop = { type: "box", at: [0, 0], size: [0.32, 0.09, 0.2] };
/** On the mat with the pelvis on a block: the trunk slopes down from the block to the shoulders. */
const onBlock = (limbs: Pick<Pose, "legL" | "legR" | "armL" | "armR">): Pose => ({
  pelvis: { up: [0, -0.28, -0.96], fwd: [0, 0.96, -0.28] },
  chest: { up: [0, -0.14, -0.99], fwd: [0, 0.99, -0.14] },
  head: { up: [0, 0.3, -0.95], fwd: [0, 0.95, 0.3] },
  ...limbs,
});
const blockStart: Pose = onBlock({
  legL: { ankle: { floor: [0.1, 0.5] }, bend: [0.05, 1, 0.2] },
  legR: { ankle: { floor: [-0.1, 0.5] }, bend: [-0.05, 1, 0.2] },
  armL: { upper: [0.25, -0.08, 1], fore: [0.05, -0.06, 1] },
  armR: { upper: [-0.25, -0.08, 1], fore: [-0.05, -0.06, 1] },
});
/** Right knee held at the chest, the left leg slides out long: heel on the mat, toes up. */
const blockLong: Pose = onBlock({
  legL: { ankle: { floor: [0.1, 0.84] }, bend: [0, 1, 0], foot: [0, 1, 0] },
  legR: { thigh: [-0.06, 0.6, -0.8], shank: sag(95) },
  armL: onShin("kneeR", 1, 0.07),
  armR: onShin("kneeR", -1, -0.05),
});

// ---------- sitting on the heels, leaning back ----------

/** A straight torso leaning back from upright. */
const back = (deg: number): Frame => ({ up: sag(180 + deg), fwd: sag(90 + deg) });

/** Sitting on the heels, or `raised` on a block across the calves (the knees bend less). */
const heelSit = (raised: boolean, lean: number, armL: Arm, armR: Arm): Pose => ({
  pelvis: back(lean),
  legL: { thigh: [0.1, raised ? -0.56 : -0.36, 1], shank: [0, 0.03, -1], point: 72 },
  legR: { thigh: [-0.1, raised ? -0.56 : -0.36, 1], shank: [0, 0.03, -1], point: 72 },
  armL,
  armR,
});
/** Flat hands behind the feet, fingers toward the feet. */
const handBehind = (s: 1 | -1): Arm => ({ wrist: { floor: [0.2 * s, -0.42] }, bend: [0.2 * s, 0, -1], hand: [0, 0, 1] });
/** Fingertips on the floor beside the feet (the seat is higher: flat hands would not reach). */
const tipsBeside = (s: 1 | -1): Arm => ({ wrist: [0.21 * s, 0.155, -0.2], bend: [0.2 * s, 0, -1], hand: [0, -0.95, 0.3] });
// the block lies across the calves just above the heels and carries the buttocks
const CALF_BLOCK: Prop = { type: "box", at: [0, 0.06], size: [0.36, 0.07, 0.14], base: 0.11 };

// ---------- standing: the left leg swings ----------

/** Standing on the right leg (soft knee), left hand on the hip. `hip`: the left thigh forward of vertical in degrees, `knee`: its bend. */
const swing = (hip: number, knee: number, armR: Arm): Pose => {
  const t = sag(hip);
  return {
    pelvis: { up: [-0.09, 1, 0], fwd: FWD }, // the left hip a little higher: the swinging foot clears the floor
    chest: UPRIGHT,
    legL: { thigh: [0.03, t[1], t[2]], shank: sag(hip - knee) },
    legR: { thigh: [-0.03, -1, 0.07], shank: [0, -1, -0.07] },
    armL: armHipL,
    armR,
    anchor: "ankleR",
  };
};
const WALL_X = -0.64;
const WALL: Prop = { type: "wall", axis: "x", at: WALL_X, faces: 1 };
/** Right hand flat on the wall at shoulder height. */
const onWall: Arm = { wrist: [WALL_X + 0.04, 1.4, 0.04], bend: [0, -1, -0.2], hand: [0, 1, 0] };
// the paddle stands upright on its blade, to the right of and slightly in front of the right foot
const PADDLE_AT = [-0.42, 0.12] as const;
const PADDLE: Prop = { type: "stick", a: [PADDLE_AT[0], 0.44, PADDLE_AT[1]], b: [PADDLE_AT[0], 1.56, PADDLE_AT[1]], extend: 0, paddle: true };
/** Right hand around the shaft at chest height. */
const onPaddle: Arm = { wrist: [PADDLE_AT[0] + 0.08, 1.2, PADDLE_AT[1] - 0.01], bend: [0, -1, -0.3], hand: [-1, 0, 0.1] };

export const anims: AnimSet = {
  "hb-quad-bauchlage": { ...hold(quadProneStart, quadProneHeld), camera: { az: 78, el: 14 }, spots: ["quadL", "hipFrontL"] },
  "hb-quad-bauchlage-band": { ...hold(strapped(60, 0), strapped(125, 0.2)), camera: { az: 78, el: 14 }, spots: ["quadL", "hipFrontL"], props: STRAP },
  "hb-thomas-bank": { ...hold(thomasBench(false), thomasBench(true)), camera: { az: 78, el: 10 }, spots: ["hipFrontL", "quadL"], props: [BENCH] },
  "hb-thomas-block": { ...hold(blockStart, blockLong), camera: { az: 78, el: 12 }, spots: ["hipFrontL"], props: [BLOCK] },
  "hb-fersensitz-zurueck": {
    ...hold(heelSit(false, 0, BASES.heelSit.armL, BASES.heelSit.armR), heelSit(false, 40, handBehind(1), handBehind(-1))),
    camera: { az: 72, el: 10 },
    spots: ["quadL", "quadR", "footL"],
  },
  "hb-fersensitz-erhoeht": {
    ...hold(heelSit(true, 0, BASES.heelSit.armL, BASES.heelSit.armR), heelSit(true, 24, tipsBeside(1), tipsBeside(-1))),
    camera: { az: 72, el: 10 },
    spots: ["quadL", "quadR", "footL"],
    props: [CALF_BLOCK],
  },
  // one round of 2 s: 1 s forward, 1 s back
  "hb-beinpendel": { ...flow(2, [swing(-18, 24, onWall), swing(55, 10, onWall)]), camera: { az: 72, el: 8 }, spots: ["hipFrontL", "hamstringL"], props: [WALL] },
  "hb-beinpendel-paddel": {
    ...flow(2, [swing(-15, 22, onPaddle), swing(48, 10, onPaddle)]),
    camera: { az: 68, el: 8 },
    spots: ["hipFrontL", "hamstringL"],
    props: [PADDLE],
  },
  // 2 s up, 2 s held at the top, 2 s down
  "hb-bauchlage-bein-heben": { ...flow(6, [BASES.prone, liftStraight, liftStraight]), camera: { az: 78, el: 10 }, spots: ["gluteL", "hipFrontL"] },
  "hb-bauchlage-bein-heben-knie-gebeugt": { ...flow(6, [liftBent(0), liftBent(12), liftBent(12)]), camera: { az: 78, el: 10 }, spots: ["gluteL", "quadL"] },
};
