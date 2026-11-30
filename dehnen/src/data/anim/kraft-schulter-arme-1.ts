// Push-up family (wall, bench, knees, floor, narrow, feet raised, pike) and prone W/T/Y lifts.
import { BASES, flow, withPose } from "../../figure/bases.ts";
import type { AnimSet, Arm, Pose } from "../../figure/pose.ts";

const rad = (d: number) => (d * Math.PI) / 180;
/** Body line rising toward the head by `deg` above horizontal (negative = sloping down toward the head). */
const line = (deg: number): { up: [number, number, number]; fwd: [number, number, number]; back: [number, number, number] } => {
  const s = Math.sin(rad(deg)), c = Math.cos(rad(deg));
  return { up: [0, s, c], fwd: [0, -c, s], back: [0, -s, -c] };
};

/** Push-up in a straight line: feet (or knees) fixed at the anchor, hands fixed at `handZ`, the body tilts around the feet. */
const pushup = (opts: { deg: number; handZ: number; handX: number; elbow: number; down: boolean; knees?: boolean; wallY?: number }): Pose => {
  const l = line(opts.deg);
  const side = opts.elbow;
  const bendL: [number, number, number] = [side, opts.down ? 0.5 : 0, -1];
  const bendR: [number, number, number] = [-side, opts.down ? 0.5 : 0, -1];
  const hl = { wrist: { floor: [opts.handX, opts.handZ] as [number, number] }, bend: bendL };
  const hr = { wrist: { floor: [-opts.handX, opts.handZ] as [number, number] }, bend: bendR };
  const head = { up: [0, line(opts.deg + 8).up[1], line(opts.deg + 8).up[2]] as [number, number, number], fwd: line(opts.deg + 8).fwd };
  const legs = opts.knees
    ? {
        legL: { thigh: l.back, shank: [0.02, 0.0, -1] as [number, number, number], point: 72 },
        legR: { thigh: l.back, shank: [-0.02, 0.0, -1] as [number, number, number], point: 72 },
      }
    : {
        legL: { thigh: [0.04, l.back[1], l.back[2]] as [number, number, number], shank: l.back, point: -60 },
        legR: { thigh: [-0.04, l.back[1], l.back[2]] as [number, number, number], shank: l.back, point: -60 },
      };
  return { pelvis: { up: l.up, fwd: l.fwd }, head, ...legs, armL: hl, armR: hr, anchor: opts.knees ? "kneeL" : "ankleL" };
};

// ---------- floor push-up (and narrow) ----------
const floorUp = (down: boolean, wide = true): Pose =>
  pushup({ deg: down ? 4 : 20, handZ: 1.3, handX: wide ? 0.25 : 0.19, elbow: wide ? 0.75 : 0.2, down });

// ---------- knee push-up ----------
const kneeUp = (down: boolean): Pose => pushup({ deg: down ? 7 : 30, handZ: 0.85, handX: 0.25, elbow: 0.75, down, knees: true });

// ---------- raised hands on a box (45 cm) ----------
const benchUp = (down: boolean): Pose => pushup({ deg: down ? 16 : 36, handZ: 1.1, handX: 0.2, elbow: 0.75, down });

// ---------- feet on a box behind ----------
const feetUp = (down: boolean): Pose => pushup({ deg: down ? -13 : 0, handZ: 1.28, handX: 0.25, elbow: 0.75, down });

// ---------- wall push-up: standing, leaning, hands on the wall ----------
const wallUp = (down: boolean): Pose => {
  const deg = down ? 33 : 20; // lean from vertical
  const s = Math.sin(rad(deg)), c = Math.cos(rad(deg));
  const up: [number, number, number] = [0, c, s];
  const fwd: [number, number, number] = [0, -s, c];
  const back: [number, number, number] = [0, -c, -s];
  const wallZ = 0.95;
  const armL: Arm = { wrist: [0.25, 1.2, wallZ], bend: [0.7, -0.5, -0.5] };
  const armR: Arm = { wrist: [-0.25, 1.2, wallZ], bend: [-0.7, -0.5, -0.5] };
  return {
    pelvis: { up, fwd },
    legL: { thigh: [0.04, back[1], back[2]], shank: back, foot: [0, 0, 1] },
    legR: { thigh: [-0.04, back[1], back[2]], shank: back, foot: [0, 0, 1] },
    armL,
    armR,
    anchor: "ankleL",
  };
};

// ---------- pike push-up ----------
const pikeUp = (down: boolean): Pose => {
  const d = BASES.downDog;
  return withPose(d, {
    chest: down ? { up: [0, -0.95, 0.5], fwd: [0, -0.5, -0.95] } : undefined,
    head: down ? { up: [0, -0.98, 0.3], fwd: [0, -0.3, -0.98] } : d.head,
    armL: { wrist: { floor: [0.2, 0.62] }, bend: down ? [0.8, 0.6, 0] : [0.8, 0.3, 0] },
    armR: { wrist: { floor: [-0.2, 0.62] }, bend: down ? [-0.8, 0.6, 0] : [-0.8, 0.3, 0] },
  });
};

// ---------- prone lifts: W, T, Y ----------
const prone = (_lift: number, armL: Arm, armR: Arm): Pose =>
  withPose(BASES.prone, {
    head: { up: [0, 0.05, 1], fwd: [0, -1, 0.05] },
    armL,
    armR,
  });
const mirror = (a: { upper: [number, number, number]; fore: [number, number, number] }): { upper: [number, number, number]; fore: [number, number, number] } => ({
  upper: [-a.upper[0], a.upper[1], a.upper[2]],
  fore: [-a.fore[0], a.fore[1], a.fore[2]],
});
const wArm = (lift: number) => ({ upper: [0.7, lift * 0.5, -0.7] as [number, number, number], fore: [0.45, lift, 0.85] as [number, number, number] });
const tArm = (lift: number) => ({ upper: [1, lift, 0] as [number, number, number], fore: [1, lift, 0] as [number, number, number] });
const yArm = (lift: number) => ({ upper: [0.65, lift, 0.75] as [number, number, number], fore: [0.65, lift, 0.75] as [number, number, number] });
const lifts = (f: (l: number) => { upper: [number, number, number]; fore: [number, number, number] }, lift: number): Pose =>
  prone(lift, { ...f(lift) }, { ...mirror(f(lift)) });

const pushCam = { az: 75, el: 14 };

export const anims: AnimSet = {
  "ks-liegestuetz-wand": {
    ...flow(4, [wallUp(false), wallUp(true)], 1, 0.3),
    camera: { az: 80, el: 10 },
    spots: ["chestL", "shoulderL", "tricepsL"],
    props: [{ type: "wall", axis: "z", at: 0.97, faces: -1 }],
  },
  "ks-liegestuetz-erhoeht": {
    ...flow(4, [benchUp(false), benchUp(true)], 1, 0.3),
    camera: pushCam,
    spots: ["chestL", "shoulderL", "tricepsL"],
    props: [{ type: "box", at: [0, 1.1], size: [0.5, 0.45, 0.4] }],
  },
  "ks-liegestuetz-knie": {
    ...flow(4, [kneeUp(false), kneeUp(true)], 1, 0.3),
    camera: pushCam,
    spots: ["chestL", "shoulderL", "tricepsL"],
  },
  "ks-liegestuetz": {
    ...flow(4, [floorUp(false), floorUp(true)], 1, 0.3),
    camera: pushCam,
    spots: ["chestL", "shoulderL", "belly"],
  },
  "ks-liegestuetz-eng": {
    ...flow(4, [floorUp(false, false), floorUp(true, false)], 1, 0.3),
    camera: pushCam,
    spots: ["tricepsL", "tricepsR", "chestL"],
  },
  "ks-liegestuetz-fuesse-erhoeht": {
    ...flow(4, [feetUp(false), feetUp(true)], 1, 0.3),
    camera: pushCam,
    spots: ["chestL", "shoulderL", "belly"],
    props: [{ type: "box", at: [0, -0.1], size: [0.5, 0.4, 0.4] }],
  },
  "ks-pike": {
    ...flow(4, [pikeUp(false), pikeUp(true)], 1, 0.3),
    camera: { az: 80, el: 12 },
    spots: ["shoulderL", "shoulderR", "tricepsL"],
  },
  "ks-bauchlage-w": {
    ...flow(5, [lifts(wArm, -0.02), lifts(wArm, 0.45)], 1, 0.4),
    camera: { az: 35, el: 30 },
    spots: ["upperBack", "shoulderBackL", "shoulderBackR"],
  },
  "ks-bauchlage-t": {
    ...flow(5, [lifts(tArm, -0.02), lifts(tArm, 0.45)], 1, 0.4),
    camera: { az: 35, el: 30 },
    spots: ["upperBack", "shoulderBackL", "shoulderBackR"],
  },
  "ks-bauchlage-y": {
    ...flow(5, [lifts(yArm, -0.02), lifts(yArm, 0.45)], 1, 0.4),
    camera: { az: 35, el: 30 },
    spots: ["upperBack", "shoulderBackL", "shoulderBackR"],
  },
};
