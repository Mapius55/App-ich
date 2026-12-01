// Outside of the hip, part 2: leg across the body on the back, side lying over a cushion, pelvis glide at the wall,
// pelvis hike on one leg, edging ("Kanten") in three sitting positions. See scripts/dehnen/POSEN.md.
import { armDownR, armHipL, armHipR, CHAIR, flow, FWD, hold, lat, ON_BACK, RIGHT, sag, turn, UP, UPRIGHT } from "../../figure/bases.ts";
import type { AnimSet, Arm, Frame, Leg, Pose, Prop } from "../../figure/pose.ts";
import type { Vec } from "../../figure/vec.ts";

const LEG = 0.86; // thigh + shank
const HIP = 0.095; // from the middle of the pelvis to a hip joint
const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);

/** "Up" for a pelvis or chest that leans `deg` degrees to the figure's left (negative: to its right), still facing forward. */
const lean = (deg: number): Frame => ({ up: lat(180 - deg), fwd: FWD });

// ---------- on the back: the straight left leg is drawn across the body ----------

/** The left leg, lifted to 80° and taken `across` degrees over the midline to the right. */
const legUp = (across: number): Vec => turn(sag(170), FWD, across);

/** On the back, right leg long, left arm out to the side on the floor. `armR` holds the leg or the strap. */
const legAcross = (across: number, armR: Arm): Pose => ({
  pelvis: { up: [0, 0, -1], fwd: [-across / 200, 1, 0] }, // the left side of the pelvis comes up a little with the leg
  chest: ON_BACK,
  head: { up: [0, 0.21, -1], fwd: [0, 1, 0.21] }, // the back of the head on the mat
  legL: { thigh: legUp(across), shank: legUp(across), point: -8 },
  legR: { thigh: [-0.06, -0.03, 1], shank: [0, -0.04, 1] },
  armL: { upper: [1, -0.18, 0], fore: [1, -0.03, 0] },
  armR,
});

/** The right hand behind the left thigh, a hand's width above the hip, fingers round its outside. */
const holdThigh = (across: number): Arm => {
  const d = legUp(across);
  return { wrist: { at: "hipL", offset: [0.19 * d[0] - 0.05, 0.19 * d[1], 0.19 * d[2] - 0.09] }, bend: [-1, 0.4, 0], hand: [0.85, 0.35, 0.3] };
};

// the strap: the hand above the body at first, then out to the right with the elbow resting beside the body
const strapStart: Arm = { upper: [-0.3, 0.2, 0.9], fore: [0.45, 0.85, 0.2] };
const strapPull: Arm = { upper: [-0.25, -0.055, 0.15], fore: [-0.08, 0.95, 0.2] };
const STRAP: Prop = { type: "band", a: { at: "handR" }, b: { at: "ankleL", offset: [-0.015, 0.07, -0.085] } };

// ---------- side lying over a cushion (lower than the roller: a gentler arch) ----------

const CUSHION: Prop = { type: "box", at: [0, -0.17], size: [0.4, 0.08, 0.2] };

const overCushion = (stretch: boolean): Pose => ({
  pelvis: { up: [0, 0.325, -1], fwd: RIGHT }, // on the right side, belly toward -X, sloping down from the cushion to the feet
  chest: { up: [0, -0.05, -1], fwd: RIGHT }, // the ribs slope down to the head, the shoulder rests on the floor
  head: { up: [0, -0.36, -1], fwd: RIGHT },
  legR: { thigh: [0, -0.07, 1], shank: [0, -0.04, 1], foot: [-1, 0, 0.1] }, // bottom leg long on the floor
  legL: stretch
    ? { thigh: [0.23, -0.258, 0.94], shank: [0.23, -0.258, 0.94], foot: [-1, 0, 0.1] } // top leg about 20 cm behind, inner edge of the foot down
    : { thigh: [0, -0.23, 1], shank: [0, -0.12, 1], foot: [-1, 0, 0.1] }, // stacked on the bottom leg
  armL: stretch ? { upper: [0, 0.1, -1], fore: [0, -0.15, -1] } : { wrist: { at: "hipL", offset: [-0.02, 0.12, 0] }, bend: [0.2, 1, -0.3] },
  armR: { upper: [0, -0.05, -1], fore: [0, -0.02, -1] }, // bottom arm long, the head rests on it
});

// ---------- standing: the pelvis glides sideways over planted feet ----------

/** Both feet planted (ankles at x = ±feet), knees straight, the pelvis pushed `shift` metres to the figure's left: the legs lean and the pelvis follows them. */
const planted = (shift: number, feet: number): Pick<Pose, "pelvis" | "legL" | "legR" | "anchor" | "at"> => {
  let tilt = 0; // how much higher the left hip is than the right one (radians)
  let half = HIP;
  for (let i = 0; i < 8; i++) {
    half = HIP * Math.cos(tilt);
    tilt = Math.asin((Math.sqrt(LEG ** 2 - (shift + half - feet) ** 2) - Math.sqrt(LEG ** 2 - (shift - half + feet) ** 2)) / (2 * HIP));
  }
  const leg = (dx: number): Leg => {
    const d: Vec = [dx, -Math.sqrt(LEG ** 2 - dx ** 2), 0];
    return { thigh: d, shank: d, foot: FWD };
  };
  return { pelvis: { up: [-Math.sin(tilt), Math.cos(tilt), 0], fwd: FWD }, legL: leg(feet - shift - half), legR: leg(-feet - shift + half), anchor: "ankleR", at: [-feet, 0] };
};

const WALL = 0.4; // the wall stands 40 cm to the left of the feet

/** Side-on to the wall, feet together, left forearm up the wall. The pelvis is `shift` m toward the wall, the torso leans `torso`° toward it. */
const atWall = (shift: number, torso: number, armR: Arm): Pose => ({
  ...planted(shift, 0.045),
  chest: lean(torso),
  head: lean(torso * 0.4),
  armL: { wrist: [WALL - 0.035, 1.65, 0.275], bend: [0, -0.3, 1], hand: UP }, // the hand stays on the wall
  armR,
});
const wallLine = (armR: Arm) => atWall(0.06, 4, armR); // one straight line, leaning slightly to the wall
const wallHipOut = atWall(0.19, -16, armHipR); // the left hip almost touches the wall

/** No wall, feet hip-width: the pelvis glides `shift` m to the left (negative: right), head and shoulders stay over the feet. */
const glide = (shift: number): Pose => ({ ...planted(shift, HIP), chest: lean(-150 * shift), head: UPRIGHT, armL: armHipL, armR: armHipR });

// ---------- standing on the left leg: the right side of the pelvis is hiked and dropped ----------

/** `hike` degrees lifts the right side of the pelvis (negative: it drops). The standing leg leans against it, so the upright torso stays in place over the foot. */
const oneLeg = (hike: number): Pose => ({
  pelvis: lean(hike),
  chest: UPRIGHT,
  legL: { thigh: lat(hike * 0.28 - 2), shank: lat(hike * 0.28 - 2), foot: FWD },
  legR: { thigh: lat(-2), shank: lat(-2) }, // hangs free
  armL: armHipL,
  armR: armHipR,
  anchor: "ankleL",
});

const STEP: Prop = { type: "box", at: [0.145, 0.03], size: [0.36, 0.2, 0.4] };

// ---------- edging ("Kanten"): one sit bone is pulled up to the ribs, the chest stays level ----------

/** The left sit bone lifted by `lift` degrees (negative: the right one); the ribs come a little toward it, the head stays near the middle. */
const edged = (lift: number): Pick<Pose, "pelvis" | "chest" | "head"> => ({ pelvis: lean(-lift), chest: lean(lift * 0.4), head: UPRIGHT });

// forearms level in front of the chest, as if holding the paddle
const paddleL: Arm = { upper: [0.2, -0.85, 0.35], fore: [-0.2, 0.2, 1] };
const paddleR: Arm = { upper: [-0.2, -0.85, 0.35], fore: [0.2, 0.2, 1] };

/** As in the kayak: knees bent and open, the heels stay on the floor. */
const kayakSit = (lift: number): Pose => ({
  ...edged(lift),
  legL: { ankle: { floor: [0.12, 0.8] }, bend: [0.8, 0.6, 0], foot: [0.25, 0.9, 0.35] },
  legR: { ankle: { floor: [-0.12, 0.8] }, bend: [-0.8, 0.6, 0], foot: [-0.25, 0.9, 0.35] },
  armL: paddleL,
  armR: paddleR,
});

/** On the chair, feet planted hip-width, arms crossed in front of the chest. */
const chairSit = (lift: number): Pose => ({
  ...edged(lift),
  legL: { ankle: { floor: [0.1, 0.44] } },
  legR: { ankle: { floor: [-0.1, 0.44] } },
  armL: { upper: [0.1, -0.9, 0.4], fore: [-1, 0.3, 0.2] },
  armR: { upper: [-0.1, -0.9, 0.3], fore: [1, 0.1, 0.15] },
});

/** A leg folded under in the heel sit; `rise` metres is how far its hip has come up off the heel (the knee stays down). */
const heelLeg = (side: 1 | -1, rise: number): Leg => {
  const drop = 0.337 + rise / 0.44;
  return { thigh: [0.094 * side, -drop, Math.sqrt(1 - drop ** 2 - 0.094 ** 2)], shank: [0, 0.03, -1], point: 72 };
};

/** On the heels as in the C1 canoe. */
const heelSit = (lift: number): Pose => ({
  ...edged(lift),
  legL: heelLeg(1, Math.max(0, 2 * HIP * sin(lift))),
  legR: heelLeg(-1, Math.max(0, -2 * HIP * sin(lift))),
  armL: paddleL,
  armR: paddleR,
});

/** level → left side up → level → right side up */
const edging = (pose: (lift: number) => Pose) => flow(4, [pose(0), pose(13), pose(0), pose(-13)]);

export const anims: AnimSet = {
  "hs-itband-rueckenlage": {
    ...hold(legAcross(0, holdThigh(0)), legAcross(25, holdThigh(25))),
    camera: { az: 20, el: 26 },
    spots: ["outerThighL", "hipSideL", "hamstringL"],
  },
  "hs-itband-rueckenlage-band": {
    ...hold(legAcross(0, strapStart), legAcross(28, strapPull)),
    camera: { az: 20, el: 26 },
    spots: ["outerThighL", "hipSideL", "hamstringL"],
    props: [STRAP],
  },
  "hs-seitlage-rolle-kissen": {
    ...hold(overCushion(false), overCushion(true)),
    camera: { az: -70, el: 24 },
    spots: ["hipSideL", "hipFrontL", "flankL"],
    props: [CUSHION],
  },
  "hs-becken-schieben-wand": {
    ...flow(5, [wallLine(armHipR), wallHipOut], 1, 0.5),
    camera: { az: -18, el: 8 },
    spots: ["hipSideL"],
    props: [{ type: "wall", axis: "x", at: WALL, faces: -1 }],
  },
  "hs-becken-schieben-wand-gehalten": {
    ...hold(wallLine(armDownR), wallHipOut),
    camera: { az: -18, el: 8 },
    spots: ["hipSideL"],
    props: [{ type: "wall", axis: "x", at: WALL, faces: -1 }],
  },
  "hs-becken-schieben-wand-frei": {
    ...flow(4, [glide(0), glide(0.1), glide(0), glide(-0.1)]),
    camera: { az: 8, el: 8 },
    spots: ["hipSideL", "hipSideR"],
  },
  "hs-becken-heben-stufe": {
    ...flow(4, [oneLeg(-13), oneLeg(13)]),
    camera: { az: 12, el: 10 },
    spots: ["hipSideL", "flankR"],
    props: [STEP],
  },
  "hs-becken-heben-stufe-boden": {
    ...flow(4, [oneLeg(3), oneLeg(16)]),
    camera: { az: 12, el: 10 },
    spots: ["hipSideL", "flankR"],
  },
  "hs-kanten-sitz": { ...edging(kayakSit), camera: { az: 150, el: 20 }, spots: ["flankL", "flankR"] },
  "hs-kanten-sitz-stuhl": { ...edging(chairSit), camera: { az: 150, el: 18 }, spots: ["flankL", "flankR"], props: [CHAIR] },
  "hs-kanten-sitz-kniend": { ...edging(heelSit), camera: { az: 150, el: 20 }, spots: ["flankL", "flankR"] },
};
