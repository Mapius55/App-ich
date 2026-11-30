// Ganzkoerper flows, batch 3: half-moon flows, rock-back rotation, paddle rotations and eights, lunge back.
import { armDownL, armDownR, armHipR, BASES, flat, flow, lat, UP, UPRIGHT, withPose } from "../../figure/bases.ts";
import type { AnimSet, Arm, Frame, Leg, Pose } from "../../figure/pose.ts";
import type { Vec } from "../../figure/vec.ts";

// ---------- mirror helpers (only for poses written with directions) ----------
const mv = (v: Vec): Vec => [-v[0], v[1], v[2]];
const mFrame = (f: Frame): Frame => ({ up: mv(f.up), fwd: mv(f.fwd) });
const mLeg = (l: Leg): Leg => ("thigh" in l ? { ...l, thigh: mv(l.thigh), shank: mv(l.shank), foot: l.foot ? mv(l.foot) : undefined } : l);
const mArm = (a: Arm): Arm => ("upper" in a ? { ...a, upper: mv(a.upper), fore: mv(a.fore), hand: a.hand ? mv(a.hand) : undefined } : a);
const mirror = (p: Pose): Pose => ({
  ...p,
  pelvis: mFrame(p.pelvis),
  chest: p.chest ? mFrame(p.chest) : undefined,
  head: p.head ? mFrame(p.head) : undefined,
  legL: mLeg(p.legR),
  legR: mLeg(p.legL),
  armL: mArm(p.armR),
  armR: mArm(p.armL),
});

// ---------- half-moon kneeling ----------
// bend to the right with the left arm overhead (mirror = the other side)
const KNEEL_ANCHOR = { anchor: "kneeL", at: [0.09, 0] } as const;
const kneelUp = (arms: { armL: Arm; armR: Arm }): Pose => ({
  ...withPose(BASES.tallKneel, arms),
  ...KNEEL_ANCHOR,
});
const moonArmsCenter = { armL: { upper: lat(40), fore: lat(35) } as Arm, armR: { upper: lat(-40), fore: lat(-35) } as Arm };
const moonRight: Pose = {
  pelvis: { up: [-0.14, 0.99, 0], fwd: [0, 0, 1] },
  chest: { up: [-0.5, 0.87, 0], fwd: [0, 0, 1] },
  head: { up: [-0.45, 0.89, 0], fwd: [0, 0, 1] },
  legL: { thigh: [-0.12, -1, 0], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.12, -1, 0], shank: [0, -0.03, -1], point: 68 },
  armL: { upper: lat(212), fore: lat(222) },
  armR: { upper: lat(-14), fore: lat(-10) },
  ...KNEEL_ANCHOR,
};
const moonLeft: Pose = { ...mirror(moonRight), ...KNEEL_ANCHOR };

// ---------- half-moon from heel sit ----------
const SIT_ANCHOR = { anchor: "kneeL", at: [0.1, 0.36] } as const;
const sitDown: Pose = {
  ...BASES.heelSit,
  armL: { upper: lat(35), fore: lat(30) },
  armR: { upper: lat(-35), fore: lat(-30) },
  ...SIT_ANCHOR,
};
const riseBend = (p: Pose): Pose => ({
  ...p,
  legL: { thigh: [0, -1, 0], shank: [0, -0.03, -1], point: 68 },
  legR: { thigh: [-0.2, -1, 0], shank: [0, -0.03, -1], point: 68 },
  ...SIT_ANCHOR,
});
const riseRight = riseBend(moonRight);
const riseLeft = riseBend({ ...moonLeft });

// ---------- rock-back with rotation (left arm threads, then opens) ----------
const RB = { anchor: "kneeL", at: [0.09, 0] } as const;
const rbHands = { armL: { wrist: { floor: [0.185, 0.6] } } as Arm, armR: { wrist: { floor: [-0.185, 0.6] } } as Arm };
const rbA: Pose = withPose(BASES.quadruped, { ...rbHands, ...RB });
const rbBack: Pose = {
  ...BASES.quadruped,
  pelvis: { up: [0, 0.6, 1], fwd: [0, -1, 0.6] },
  chest: { up: [0, -0.3, 1], fwd: [0, -1, -0.3] },
  head: { up: [0, -0.4, 1], fwd: [0, -1, -0.4] },
  legL: { thigh: [0.1, -0.36, 1], shank: [0, 0.03, -1], point: 72 },
  legR: { thigh: [-0.1, -0.36, 1], shank: [0, 0.03, -1], point: 72 },
  ...rbHands,
  ...RB,
};
const rbThread: Pose = {
  ...rbBack,
  chest: { up: [-0.3, -0.35, 1], fwd: [-0.6, -0.8, -0.2] },
  head: { up: [-0.3, -0.4, 1], fwd: [-0.6, -0.8, -0.2] },
  armL: { upper: [-0.3, -0.4, 0.7], fore: [-0.85, -0.1, 0.4], hand: [-1, 0.2, 0] },
  armR: { wrist: { floor: [-0.19, 0.55] }, bend: [-0.6, 0.5, 0] },
};
const rbOpen: Pose = {
  ...rbBack,
  chest: { up: [0.2, -0.3, 1], fwd: [0.78, -0.6, 0.1] },
  head: { up: [0.2, -0.3, 1], fwd: [0.7, 0.7, 0] },
  armL: { upper: [0.2, 1, 0.1], fore: [0.1, 1, 0.1] },
  armR: { wrist: { floor: [-0.185, 0.6] } },
};

// ---------- paddle with the arms (standing / sitting) ----------
const softLegs = { legL: { thigh: [0.06, -0.98, 0.17], shank: [0.04, -0.99, -0.12] } as Leg, legR: { thigh: [-0.06, -0.98, 0.17], shank: [-0.04, -0.99, -0.12] } as Leg };
const PADDLE = [{ type: "stick", a: { at: "handL" }, b: { at: "handR" }, extend: 0.3, paddle: true }] as const;

// stick in front of the chest, arms forward
const stickFront = {
  armL: { space: "body", upper: [0.12, -0.35, 0.93], fore: [0.12, 0.05, 0.99], hand: [-1, 0, 0] } as Arm,
  armR: { space: "body", upper: [-0.12, -0.35, 0.93], fore: [-0.12, 0.05, 0.99], hand: [1, 0, 0] } as Arm,
};
const rotStand = (chestDeg: number): Pose => ({
  pelvis: { up: UP, fwd: flat(chestDeg / 3) },
  chest: { up: UP, fwd: flat(chestDeg) },
  ...softLegs,
  ...stickFront,
});

// stick behind the neck, torso hinged forward 50 degrees, turning about the inclined spine
const hinge = (deg: number): Pose => {
  const up: Vec = [0, 0.64, 0.77];
  // the spine axis is `up`: turn fwd about it by sweeping it sideways
  const fwd0: Vec = [0, -0.77, 0.64];
  const side: Vec = [1, 0, 0];
  const a = (deg * Math.PI) / 180;
  const fwd: Vec = [Math.sin(a) * side[0] + Math.cos(a) * fwd0[0], Math.cos(a) * fwd0[1], Math.cos(a) * fwd0[2]];
  return {
    pelvis: { up, fwd: fwd0 },
    chest: { up, fwd },
    head: { up, fwd },
    legL: { thigh: [0.15, -0.98, 0.14], shank: [0.1, -0.99, -0.13] },
    legR: { thigh: [-0.15, -0.98, 0.14], shank: [-0.1, -0.99, -0.13] },
    armL: { space: "body", upper: [1, -0.5, -0.2], fore: [0.05, 0.85, -0.45] },
    armR: { space: "body", upper: [-1, -0.5, -0.2], fore: [-0.05, 0.85, -0.45] },
  };
};

// kayak catch and pull: chest turned to the right, left arm reaching; then chest turned left, left hand at the hip
const eightLeftCatch = (legs: { legL: Leg; legR: Leg }, pelvis: Frame, low = false): Pose => ({
  pelvis,
  chest: { up: UP, fwd: flat(-40) },
  ...legs,
  armL: { space: "body", upper: [0.2, -0.5, 0.8], fore: [0.1, low ? -0.6 : -0.45, 0.9] },
  armR: { space: "body", upper: [-0.4, -0.7, 0.3], fore: [0.5, 0.8, 0.5] },
});
const eightLeftPull = (legs: { legL: Leg; legR: Leg }, pelvis: Frame): Pose => ({
  pelvis,
  chest: { up: UP, fwd: flat(40) },
  ...legs,
  armL: { space: "body", upper: [0.2, -0.85, -0.45], fore: [0.0, -0.45, 0.9] },
  armR: { space: "body", upper: [-0.1, 0.1, 1], fore: [-0.05, 0.15, 1] },
});
const eightFlow = (legs: { legL: Leg; legR: Leg }, pelvis: (deg: number) => Frame, low = false): Pose[] => {
  const lc = eightLeftCatch(legs, pelvis(-15), low);
  const lp = eightLeftPull(legs, pelvis(15));
  return [lc, lp, { ...mirror(lc), pelvis: pelvis(15) }, { ...mirror(lp), pelvis: pelvis(-15) }];
};
const standPelvis = (d: number): Frame => ({ up: UP, fwd: flat(d) });
const sitLegs = {
  legL: { thigh: [0.2, 0.28, 1], shank: [0.04, -0.42, 1] } as Leg,
  legR: { thigh: [-0.2, 0.28, 1], shank: [-0.04, -0.42, 1] } as Leg,
};

// ---------- kneeling single-blade paddle ----------
const KN = { anchor: "kneeL", at: [0.25, 0] } as const;
const kneelWide = {
  legL: { thigh: [0.38, -0.92, 0], shank: [0, -0.03, -1], point: 68 } as Leg,
  legR: { thigh: [-0.38, -0.92, 0], shank: [0, -0.03, -1], point: 68 } as Leg,
  ...KN,
};
const kneelPaddle = (chestDeg: number, armL: Arm, armR: Arm): Pose => ({
  pelvis: UPRIGHT,
  chest: { up: UP, fwd: flat(chestDeg) },
  ...kneelWide,
  armL,
  armR,
});
const kCatch = kneelPaddle(-30,
  { space: "body", upper: [0.3, -0.5, 0.8], fore: [0.2, -0.5, 0.85] },
  { space: "body", upper: [-0.5, -0.1, 0.8], fore: [0.3, 0.6, 0.5] });
const kStroke = kneelPaddle(20,
  { space: "body", upper: [0.2, -0.85, -0.3], fore: [0.0, -0.5, 0.85] },
  { space: "body", upper: [-0.5, -0.1, 0.8], fore: [0.2, 0.6, 0.6] });
const kCross = kneelPaddle(-60,
  { space: "body", upper: [0.0, -0.55, 0.8], fore: [-0.6, -0.4, 0.6] },
  { space: "body", upper: [-0.3, 0.9, 0.2], fore: [0.0, 0.8, 0.3] });
const kStrokeR = kneelPaddle(-50,
  { space: "body", upper: [-0.2, -0.8, -0.2], fore: [-0.5, -0.4, 0.8] },
  { space: "body", upper: [-0.3, 0.9, 0.1], fore: [0.0, 0.8, 0.3] });

// ---------- lunge back ----------
const FRONT = { anchor: "ankleR", at: [-0.1, 0] } as const;
const lungeStand = (armL: Arm, armR: Arm): Pose => ({
  pelvis: UPRIGHT,
  legL: { thigh: [0.02, -1, 0], shank: [0, -1, 0] },
  legR: { thigh: [-0.02, -1, 0], shank: [0, -1, 0] },
  armL,
  armR,
  ...FRONT,
});
const lungeDown = (armL: Arm, armR: Arm, chest?: Frame): Pose => ({
  pelvis: { up: [0, 1, -0.1], fwd: [0, 0.1, 1] },
  chest: chest ?? UPRIGHT,
  legR: { thigh: [-0.02, -0.15, 1], shank: [0, -1, 0.02] },
  legL: { thigh: [0.1, -1, -0.08], shank: [0, 0.03, -1], point: 60 },
  armL,
  armR,
  ...FRONT,
});
const reachFwd: Arm = { space: "body", upper: [0, -0.1, 1], fore: [-0.55, 0, 0.85] };
const reachFwdR: Arm = { space: "body", upper: [0, -0.1, 1], fore: [-0.55, 0, 0.85] };
const armUpL: Arm = { upper: lat(165), fore: lat(170) };

export const anims: AnimSet = {
  "gf-halbmond-kniestand": {
    ...flow(8, [kneelUp(moonArmsCenter), moonRight, kneelUp(moonArmsCenter), moonLeft], 1, 0.2),
    camera: { az: 8, el: 10 },
    spots: ["flankL", "flankR", "hipSideL"],
  },
  "gf-halbmond-kniestand-fersensitz": {
    ...flow(10, [sitDown, riseRight, sitDown, riseLeft], 1, 0.2),
    camera: { az: 15, el: 12 },
    spots: ["flankL", "flankR", "hipFrontL"],
  },
  "gf-rockback-rotation": {
    ...flow(8, [rbA, rbBack, rbThread, rbOpen]),
    main: 3,
    camera: { az: 55, el: 18 },
    spots: ["upperBack", "lowBack", "chestL"],
  },
  "gf-paddel-rotation-stand": {
    ...flow(6, [rotStand(0), rotStand(60), rotStand(0), rotStand(-60)]),
    camera: { az: 25, el: 24 },
    spots: ["midBack"],
    props: [...PADDLE],
  },
  "gf-paddel-rotation-stand-vorgebeugt": {
    ...flow(6, [hinge(0), hinge(50), hinge(0), hinge(-50)]),
    camera: { az: 40, el: 20 },
    spots: ["upperBack", "hamstringL", "hamstringR"],
    props: [...PADDLE],
  },
  "gf-paddel-acht": {
    ...flow(4, eightFlow(softLegs, standPelvis), 0),
    camera: { az: 25, el: 18 },
    spots: ["midBack", "shoulderL", "shoulderR"],
    props: [...PADDLE],
  },
  "gf-paddel-acht-sitz": {
    ...flow(4, eightFlow(sitLegs, standPelvis, true), 0),
    camera: { az: 25, el: 20 },
    spots: ["midBack", "lowBack"],
    props: [...PADDLE],
  },
  "gf-paddel-acht-kniend": {
    ...flow(6, [kCatch, kStroke, kCross, kStrokeR], 0),
    camera: { az: 35, el: 22 },
    spots: ["midBack", "shoulderBackL"],
    props: [{ type: "stick", a: { at: "handR" }, b: { at: "handL" }, extend: 0.3, paddle: true }],
  },
  "gf-ausfallschritt-rueck": {
    ...flow(
      6,
      [
        lungeStand({ upper: lat(40), fore: lat(35) }, armHipR),
        lungeDown(armUpL, armHipR),
        lungeDown({ upper: lat(200), fore: lat(208) }, armHipR, { up: [-0.34, 0.94, 0], fwd: [0, 0, 1] }),
      ],
      2,
      0.2,
    ),
    camera: { az: 35, el: 12 },
    spots: ["hipFrontL", "flankL"],
  },
  "gf-ausfallschritt-rueck-rotation": {
    ...flow(
      6,
      [
        lungeStand(reachFwd, reachFwdR),
        lungeDown(reachFwd, reachFwdR),
        lungeDown(reachFwd, reachFwdR, { up: UP, fwd: flat(-60) }),
        lungeDown(reachFwd, reachFwdR),
      ],
      2,
      0.1,
    ),
    camera: { az: 35, el: 22 },
    spots: ["hipFrontL", "belly"],
  },
};
