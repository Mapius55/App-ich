// Shoulder / lat / chest group, part b4: snow angel and chest opener on the roller, arm circles, scapular push-ups.
import { BASES, flow, hold, withPose } from "../../figure/bases.ts";
import type { AnimSet, Pose } from "../../figure/pose.ts";

const rad = (d: number) => (d * Math.PI) / 180;

// --- supine on a lengthwise roller, knees bent, feet flat; the arms differ ---
const onRoller = (armL: Pose["armL"], armR: Pose["armR"]): Pose =>
  withPose(BASES.supineHook, {
    legL: { thigh: [0.14, 0.49, 0.87], shank: [0, -0.8, 0.6], foot: [0, 0, 1] },
    legR: { thigh: [-0.14, 0.49, 0.87], shank: [0, -0.8, 0.6], foot: [0, 0, 1] },
    head: { up: [0, 0.1, -1], fwd: [0, 1, 0.1] },
    armL,
    armR,
  });
// arm abducted a degrees from the body (0 = by the hip, 90 = T, 180 = overhead), lying just above the floor, palms up
const angelL = (a: number): Pose["armL"] => ({ upper: [Math.sin(rad(a)), -0.3, Math.cos(rad(a))], fore: [Math.sin(rad(a)), -0.3, Math.cos(rad(a))], hand: [Math.sin(rad(a)), 0, Math.cos(rad(a))] });
const angelR = (a: number): Pose["armR"] => ({ upper: [-Math.sin(rad(a)), -0.3, Math.cos(rad(a))], fore: [-Math.sin(rad(a)), -0.3, Math.cos(rad(a))], hand: [-Math.sin(rad(a)), 0, Math.cos(rad(a))] });
const angel = (a: number): Pose => onRoller(angelL(a), angelR(a));
const cactus = (sink: number): Pose =>
  onRoller(
    { upper: [1, -0.2 - sink, 0], fore: [0.1, -0.3 - sink, -1], hand: [0, 0.2, -1] },
    { upper: [-1, -0.2 - sink, 0], fore: [-0.1, -0.3 - sink, -1], hand: [0, 0.2, -1] },
  );
const roller = [{ type: "roller" as const, at: [0, 0] as [number, number], axis: "z" as const, length: 0.9 }];

// --- arm circles standing: arms in the sagittal plane, angle a (0 down, 90 forward, 180 up, 270 back) ---
const sagBody = (a: number, x: number): [number, number, number] => [x, -Math.cos(rad(a)), Math.sin(rad(a))];
const circles = (aL: number, aR: number, turn: number): Pose => ({
  pelvis: BASES.stand.pelvis,
  chest: { up: [0, 1, 0], fwd: [Math.sin(rad(turn)), 0, Math.cos(rad(turn))] },
  head: { up: [0, 1, 0], fwd: [0, 0, 1] },
  legL: { thigh: [0.1, -1, 0], shank: [0, -1, 0] },
  legR: { thigh: [-0.1, -1, 0], shank: [0, -1, 0] },
  armL: { space: "body", upper: sagBody(aL, 0.12), fore: sagBody(aL, 0.12) },
  armR: { space: "body", upper: sagBody(aR, -0.12), fore: sagBody(aR, -0.12) },
});
const bothArms = [10, 60, 120, 170, 230, 290].map((a) => circles(a, a, 0));
// left arm at angle a, right arm opposite; the chest turns toward the arm passing behind the body
const alternating = [180, 225, 270, 315, 0, 45, 90, 135].map((a) => circles(a, a + 180, -18 * Math.sin(rad(a))));

// --- scapular push-ups: only the chest tilts, shoulders move, hands and pelvis stay ---
const scap = (base: Pose, chestUp: number): Pose => withPose(base, { chest: { up: [0, chestUp, 1], fwd: [0, -1, chestUp] }, head: { up: [0, chestUp + 0.05, 1], fwd: [0, -1, chestUp + 0.05] } });

export const anims: AnimSet = {
  "sl-schneeengel-rolle": {
    ...flow(8, [angel(15), angel(90), angel(155), angel(90)], 2, 0),
    camera: { az: 160, el: 30 },
    spots: ["chestL", "chestR", "shoulderL"],
    props: roller,
  },
  "sl-brustoeffnung-rolle": {
    ...hold(cactus(0), cactus(0.25)),
    camera: { az: 150, el: 28 },
    spots: ["chestL", "chestR", "shoulderL"],
    props: roller,
  },
  "sl-armkreisen": { ...flow(3, bothArms, 2), camera: { az: 50, el: 10 }, spots: ["shoulderL", "shoulderR"] },
  "sl-armkreisen-wechselseitig": { ...flow(4, alternating, 0), camera: { az: 40, el: 10 }, spots: ["shoulderL", "shoulderR", "upperBack"] },
  "sl-schulterblatt-liegestuetz": {
    ...flow(4, [scap(BASES.quadruped, 0.0), scap(BASES.quadruped, 0.4)], 1, 0.2),
    camera: { az: 75, el: 12 },
    spots: ["upperBack", "flankL", "flankR"],
  },
  "sl-schulterblatt-stuetz": {
    ...flow(4, [scap(BASES.plank, 0.15), scap(BASES.plank, 0.5)], 1, 0.2),
    camera: { az: 75, el: 12 },
    spots: ["upperBack", "flankL", "belly"],
  },
};
