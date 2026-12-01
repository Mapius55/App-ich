// The figure in real 3D (WebGL 2 with a depth buffer): every point of the body hides what lies behind it,
// so nothing shows through the body. The body is built from the same spheres as before (body.ts), joined by
// tangent cones, lit softly, with a darker contour at the silhouette like a drawn line. The muscles that work
// or stretch are painted red straight onto the surface. Floor, mat and shadow stay 2D underneath (render.ts).
import { bodyBlobs, spotAt, spotAxis, type Part } from "./body.ts";
import type { SpotName } from "./pose.ts";
import { boxCorners, cam, PALETTE, propBlobs, type Fit, type Palette, type Rgb, type Stage, type View } from "./render.ts";
import { sample, type Skeleton } from "./solve.ts";
import { add, madd, mul, type Vec } from "./vec.ts";

const VS = `#version 300 es
in vec3 aPos;
in vec3 aNor;
in vec4 iA;
in vec4 iB;
in vec3 iCol;
in float iMask;
uniform int uMode; // 0 sphere, 1 cone, 2 plain triangles (boxes)
uniform vec3 uRight, uUp, uToCam;
uniform vec3 uFit;
uniform vec2 uSize;
uniform vec2 uDepth;
uniform vec3 uPlainCol;
uniform float uGrow;
out vec3 vNor;
out vec3 vPos;
out vec3 vCol;
flat out int vMask;
void main() {
  vec3 p;
  vec3 n;
  vec3 col = iCol;
  vMask = int(iMask + 0.5);
  if (uMode == 0) {
    p = iA.xyz + aPos * (iA.w + uGrow);
    n = aPos;
  } else if (uMode == 1) {
    vec3 ax = iB.xyz - iA.xyz;
    float L = length(ax);
    vec3 d = L > 1e-5 ? ax / L : vec3(0.0, 1.0, 0.0);
    vec3 t = abs(d.y) < 0.9 ? normalize(cross(d, vec3(0.0, 1.0, 0.0))) : normalize(cross(d, vec3(1.0, 0.0, 0.0)));
    vec3 b = cross(d, t);
    float sn = clamp((iA.w - iB.w) / max(L, 1e-5), -0.98, 0.98);
    float cs = sqrt(1.0 - sn * sn);
    vec3 radial = t * aPos.x + b * aPos.y;
    vec3 c = mix(iA.xyz + d * iA.w * sn, iB.xyz + d * iB.w * sn, aPos.z);
    float r = mix(iA.w, iB.w, aPos.z) * cs + uGrow;
    p = c + radial * r;
    n = normalize(radial * cs + d * sn);
  } else {
    p = aPos;
    n = aNor;
    col = uPlainCol;
    vMask = 0;
  }
  vPos = p;
  vNor = n;
  vCol = col;
  float x = uFit.y + dot(p, uRight) * uFit.x;
  float y = uFit.z - dot(p, uUp) * uFit.x;
  float z = (dot(p, uToCam) - uDepth.x) / (uDepth.y - uDepth.x);
  gl_Position = vec4(x / uSize.x * 2.0 - 1.0, 1.0 - y / uSize.y * 2.0, 1.0 - 2.0 * z, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vNor;
in vec3 vPos;
in vec3 vCol;
flat in int vMask;
uniform vec3 uToCam;
uniform vec3 uLight;
uniform int uSpots;
uniform vec4 uSpotA[8];
uniform vec4 uSpotB[8];
uniform int uSpotMask[8];
uniform vec3 uSpotCol;
uniform float uSpotAlpha;
uniform float uMuscle;
uniform float uOutline;
out vec4 o;
void main() {
  vec3 n = normalize(vNor);
  float facing = dot(n, uToCam);
  if (uOutline > 0.5) {
    if (facing > 0.0) discard;
    o = vec4(vCol * 0.32, 1.0);
    return;
  }
  vec3 col = vCol;
  float m = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uSpots) break;
    // a spot paints only the parts it belongs to: a glow at the hip leaves a hand resting there alone
    if ((vMask & uSpotMask[i]) == 0) continue;
    vec3 a = uSpotA[i].xyz;
    vec3 b = uSpotB[i].xyz;
    float r = uSpotA[i].w;
    vec3 ab = b - a;
    float t = clamp(dot(vPos - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float d = length(vPos - (a + ab * t));
    m = max(m, 1.0 - smoothstep(r * 0.5, r, d));
  }
  col = mix(col, uSpotCol, m * uSpotAlpha * uMuscle);
  float diff = max(dot(n, uLight), 0.0);
  float hemi = 0.5 + 0.5 * n.y;
  vec3 lit = col * (0.36 + 0.34 * hemi + 0.5 * diff);
  vec3 h = normalize(uLight + uToCam);
  lit += vec3(0.07) * pow(max(dot(n, h), 0.0), 28.0);
  float rim = 1.0 - abs(facing);
  lit *= 1.0 - 0.25 * smoothstep(0.7, 1.0, rim);
  o = vec4(lit, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
  return sh;
}

/** a unit sphere (positions = normals) */
function sphereMesh(rings = 18, segs = 30): Float32Array {
  const out: number[] = [];
  const pt = (i: number, j: number) => {
    const th = (i / rings) * Math.PI;
    const ph = (j / segs) * Math.PI * 2;
    return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
  };
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < segs; j++) {
      const a = pt(i, j);
      const b = pt(i + 1, j);
      const c = pt(i + 1, j + 1);
      const d = pt(i, j + 1);
      out.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  return new Float32Array(out);
}

/** a unit open cylinder: x, y on the circle, z from 0 to 1 */
function coneMesh(segs = 30): Float32Array {
  const out: number[] = [];
  for (let j = 0; j < segs; j++) {
    const a0 = (j / segs) * Math.PI * 2;
    const a1 = ((j + 1) / segs) * Math.PI * 2;
    const p = (a: number, z: number) => [Math.cos(a), Math.sin(a), z];
    out.push(...p(a0, 0), ...p(a0, 1), ...p(a1, 1), ...p(a0, 0), ...p(a1, 1), ...p(a1, 0));
  }
  return new Float32Array(out);
}

const PART: Record<Part, keyof Palette> = { skin: "skin", top: "top", shorts: "shorts", hair: "hair" };
const norm255 = (c: Rgb): [number, number, number] => [c[0] / 255, c[1] / 255, c[2] / 255];

interface Instances {
  spheres: number[];
  cones: number[];
}

/** muscle shapes that sit on a limb or the trunk: shaded, but without a contour line of their own */
const DETAIL = /^(quad|vastusLat|hams|adductor|tibialis|calf|vmo|kneecap|biceps|thumb|glute|lat|blade|oblique|trap|ear)/;

// Which parts a glow may paint, as bits: the trunk and legs, each arm, the neck. Hands, head and props get none.
const BODY = 1;
const ARM_L = 2;
const ARM_R = 4;
const NECK = 8;

/** the paint bits of a body part */
function maskOf(id: string): number {
  if (/^(hand|thumb|head|hair|ear)/.test(id)) return 0;
  if (id === "neck") return NECK;
  if (/^(sleeve|upperArm|biceps|forearm)/.test(id)) return id.endsWith("L") ? ARM_L : ARM_R;
  return BODY;
}

/** the bits a glow paints: arm muscles only their arm, the shoulder its arm and the trunk, the neck the neck and the trunk */
function spotMask(name: SpotName): number {
  if (name === "neckBack" || name === "neckFront") return BODY | NECK;
  const side = name.slice(-1);
  const base = name.slice(0, -1);
  const arm = side === "L" ? ARM_L : side === "R" ? ARM_R : 0;
  switch (base) {
    case "triceps":
    case "biceps":
    case "forearm":
    case "wrist":
      return arm || BODY;
    case "shoulder":
    case "shoulderBack":
      return BODY | arm;
    case "neckSide":
      return BODY | NECK;
  }
  return BODY;
}

/** floats per instance: centre A + radius, centre B + radius, colour, paint bits */
const STRIDE = 12;

function push(inst: Instances, s: readonly { c: Vec; r: number }[], col: [number, number, number], allPairs: boolean, mask = 0, open = false) {
  // an open part leaves out the sphere at its end, so it ends in a clean round edge (the hem of the shorts, the sleeves)
  s.forEach((q, i) => {
    if (open && i === s.length - 1) return;
    inst.spheres.push(q.c[0], q.c[1], q.c[2], q.r, 0, 0, 0, 0, col[0], col[1], col[2], mask);
  });
  const pair = (a: { c: Vec; r: number }, b: { c: Vec; r: number }) => inst.cones.push(a.c[0], a.c[1], a.c[2], a.r, b.c[0], b.c[1], b.c[2], b.r, col[0], col[1], col[2], mask);
  if (allPairs) {
    for (let i = 0; i < s.length; i++)
      for (let j = i + 1; j < s.length; j++) {
        const d = Math.hypot(s[i].c[0] - s[j].c[0], s[i].c[1] - s[j].c[1], s[i].c[2] - s[j].c[2]);
        // a cone between two spheres that mostly overlap adds only creases
        if (d > 0.45 * (s[i].r + s[j].r)) pair(s[i], s[j]);
      }
  } else for (let i = 0; i + 1 < s.length; i++) pair(s[i], s[i + 1]);
}

/** the face: eyes and brows as small dark shapes on the head (the depth buffer hides them from behind) */
function face(sk: Skeleton, inst: Instances, col: [number, number, number]) {
  const hb = sk.headB;
  for (const sg of [1, -1]) {
    const eye = add(add(madd(sk.p.head, hb.fwd, 0.083), mul(hb.left, 0.034 * sg)), mul(hb.up, 0.004));
    inst.spheres.push(eye[0], eye[1], eye[2], 0.011, 0, 0, 0, 0, col[0] * 0.6, col[1] * 0.6, col[2] * 0.6, 0);
    const b0 = add(add(madd(sk.p.head, hb.fwd, 0.078), mul(hb.left, 0.05 * sg)), mul(hb.up, 0.028));
    const b1 = add(add(madd(sk.p.head, hb.fwd, 0.09), mul(hb.left, 0.018 * sg)), mul(hb.up, 0.032));
    inst.cones.push(b0[0], b0[1], b0[2], 0.006, b1[0], b1[1], b1[2], 0.007, col[0], col[1], col[2], 0);
  }
}

export interface GlFigure {
  draw(st: Stage, seconds: number, view: View, fit: Fit, w: number, h: number, dpr: number, opts?: { spots?: boolean; palette?: Palette }): void;
  dispose(): void;
}

/** A 3D renderer on a canvas, or null where WebGL 2 is not available (then the 2D drawing is used). */
export function createGlFigure(canvas: HTMLCanvasElement | OffscreenCanvas): GlFigure | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true }) as WebGL2RenderingContext | null;
  } catch {
    gl = null;
  }
  if (!gl || gl.isContextLost()) return null;
  const g = gl;
  let prog: WebGLProgram;
  try {
    prog = g.createProgram()!;
    const vs = compile(g, g.VERTEX_SHADER, VS);
    const fs = compile(g, g.FRAGMENT_SHADER, FS);
    g.attachShader(prog, vs);
    g.attachShader(prog, fs);
    // marked for deletion now, freed together with the program
    g.deleteShader(vs);
    g.deleteShader(fs);
    g.bindAttribLocation(prog, 0, "aPos");
    g.bindAttribLocation(prog, 1, "aNor");
    g.bindAttribLocation(prog, 2, "iA");
    g.bindAttribLocation(prog, 3, "iB");
    g.bindAttribLocation(prog, 4, "iCol");
    g.bindAttribLocation(prog, 5, "iMask");
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(prog) ?? "link");
  } catch {
    return null;
  }
  const U = (n: string) => g.getUniformLocation(prog, n);
  const u = {
    mode: U("uMode"), right: U("uRight"), up: U("uUp"), toCam: U("uToCam"), fit: U("uFit"), size: U("uSize"), depth: U("uDepth"), plain: U("uPlainCol"),
    light: U("uLight"), grow: U("uGrow"), outline: U("uOutline"), spots: U("uSpots"), spotA: U("uSpotA"), spotB: U("uSpotB"), spotCol: U("uSpotCol"), spotAlpha: U("uSpotAlpha"), spotMask: U("uSpotMask"), muscle: U("uMuscle"),
  };

  const sphere = sphereMesh();
  const cone = coneMesh();
  const meshBuf = (data: Float32Array) => {
    const b = g.createBuffer()!;
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
    return b;
  };
  const sphereBuf = meshBuf(sphere);
  const coneBuf = meshBuf(cone);
  const instBuf = g.createBuffer()!;
  const boxBuf = g.createBuffer()!;
  const vao = g.createVertexArray()!;

  const bindMesh = (buf: WebGLBuffer, withNormals: boolean) => {
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    if (withNormals) {
      g.enableVertexAttribArray(0);
      g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0);
      g.enableVertexAttribArray(1);
      g.vertexAttribPointer(1, 3, g.FLOAT, false, 24, 12);
    } else {
      g.enableVertexAttribArray(0);
      g.vertexAttribPointer(0, 3, g.FLOAT, false, 12, 0);
      g.disableVertexAttribArray(1);
      g.vertexAttrib3f(1, 0, 1, 0);
    }
  };
  const bindInstances = (data: Float32Array) => {
    g.bindBuffer(g.ARRAY_BUFFER, instBuf);
    g.bufferData(g.ARRAY_BUFFER, data, g.DYNAMIC_DRAW);
    const stride = STRIDE * 4;
    g.enableVertexAttribArray(2);
    g.vertexAttribPointer(2, 4, g.FLOAT, false, stride, 0);
    g.vertexAttribDivisor(2, 1);
    g.enableVertexAttribArray(3);
    g.vertexAttribPointer(3, 4, g.FLOAT, false, stride, 16);
    g.vertexAttribDivisor(3, 1);
    g.enableVertexAttribArray(4);
    g.vertexAttribPointer(4, 3, g.FLOAT, false, stride, 32);
    g.vertexAttribDivisor(4, 1);
    g.enableVertexAttribArray(5);
    g.vertexAttribPointer(5, 1, g.FLOAT, false, stride, 44);
    g.vertexAttribDivisor(5, 1);
  };
  const noInstances = () => {
    for (const i of [2, 3, 4, 5]) {
      g.disableVertexAttribArray(i);
      g.vertexAttribDivisor(i, 0);
    }
    g.vertexAttrib4f(2, 0, 0, 0, 0);
    g.vertexAttrib4f(3, 0, 0, 0, 0);
    g.vertexAttrib3f(4, 0, 0, 0);
    g.vertexAttrib1f(5, 0);
  };

  return {
    draw(st, seconds, view, fit, w, h, dpr, opts = {}) {
      const pal = opts.palette ?? PALETTE;
      const W = Math.max(1, Math.round(w * dpr));
      const H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== W) canvas.width = W;
      if (canvas.height !== H) canvas.height = H;
      g.viewport(0, 0, W, H);
      g.clearColor(0, 0, 0, 0);
      g.clearDepth(1);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.enable(g.DEPTH_TEST);
      g.depthFunc(g.LEQUAL);
      g.disable(g.CULL_FACE);
      g.useProgram(prog);
      g.bindVertexArray(vao);

      const c = cam(view);
      const { sk, holding } = sample(st.tl, seconds);
      const breath = holding ? 0.5 + 0.5 * Math.sin((seconds / 4.6) * Math.PI * 2) : 0.5;
      const inst: Instances = { spheres: [], cones: [] };
      const detail: Instances = { spheres: [], cones: [] };
      for (const b of bodyBlobs(sk, breath)) push(DETAIL.test(b.id) ? detail : inst, b.s, norm255(pal[PART[b.part]]), b.s.length > 3 && !/^(hand|foot|calf|upperArm|forearm|thighLow|shank)/.test(b.id), maskOf(b.id), b.open);
      face(sk, inst, norm255(pal.hair));
      for (const pb of propBlobs(st.tl.props, sk)) push(inst, pb.s, norm255(pal[pb.kind]), false);

      // depth range from everything drawn
      let z0 = Infinity;
      let z1 = -Infinity;
      for (const s of st.cloud) {
        const z = s.c[0] * c.toCam[0] + s.c[1] * c.toCam[1] + s.c[2] * c.toCam[2];
        z0 = Math.min(z0, z - s.r - 0.3);
        z1 = Math.max(z1, z + s.r + 0.3);
      }
      g.uniform3fv(u.right, c.right);
      g.uniform3fv(u.up, c.up);
      g.uniform3fv(u.toCam, c.toCam);
      g.uniform3f(u.fit, fit.scale, fit.cx, fit.cy);
      g.uniform2f(u.size, w, h);
      g.uniform2f(u.depth, z0, z1);
      // the light comes from above, a little from the front and the camera's left
      const L = [c.up[0] * 0.75 + c.toCam[0] * 0.5 - c.right[0] * 0.4, c.up[1] * 0.75 + c.toCam[1] * 0.5 - c.right[1] * 0.4, c.up[2] * 0.75 + c.toCam[2] * 0.5 - c.right[2] * 0.4];
      const ll = Math.hypot(L[0], L[1], L[2]);
      g.uniform3f(u.light, L[0] / ll, L[1] / ll, L[2] / ll);

      // muscles
      const spots = opts.spots !== false ? ((st.anim.spots ?? []) as SpotName[]).slice(0, 8) : [];
      const A = new Float32Array(32);
      const B = new Float32Array(32);
      const M = new Int32Array(8);
      spots.forEach((name, i) => {
        M[i] = spotMask(name);
        const s = spotAt(sk, name);
        const ax = spotAxis(sk, name);
        const half = ax ? ax.half + s.r * 0.25 : 0;
        const a = ax ? madd(s.c, ax.axis, -half) : s.c;
        const b = ax ? madd(s.c, ax.axis, half) : s.c;
        A.set([a[0], a[1], a[2], s.r * 1.15], i * 4);
        B.set([b[0], b[1], b[2], 0], i * 4);
      });
      g.uniform1i(u.spots, spots.length);
      g.uniform4fv(u.spotA, A);
      g.uniform4fv(u.spotB, B);
      g.uniform1iv(u.spotMask, M);
      g.uniform3fv(u.spotCol, norm255(pal.spot));
      g.uniform1f(u.spotAlpha, 0.85 + 0.1 * Math.sin((seconds / 2.6) * Math.PI * 2));
      g.uniform1f(u.muscle, 1);

      // the body, then the same body a hair larger with only its back faces: that leaves a drawn contour line
      // around the silhouette and wherever one part lies in front of another
      const line = Math.max(0.0035, 1.1 / Math.max(1, fit.scale));
      const all: Instances = { spheres: [...inst.spheres, ...detail.spheres], cones: [...inst.cones, ...detail.cones] };
      for (const pass of [0, 1]) {
        const set = pass ? inst : all;
        g.uniform1f(u.outline, pass);
        g.uniform1f(u.grow, pass ? line : 0);
        bindMesh(sphereBuf, false);
        bindInstances(new Float32Array(set.spheres));
        g.uniform1i(u.mode, 0);
        g.drawArraysInstanced(g.TRIANGLES, 0, sphere.length / 3, set.spheres.length / STRIDE);
        bindMesh(coneBuf, false);
        bindInstances(new Float32Array(set.cones));
        g.uniform1i(u.mode, 1);
        g.drawArraysInstanced(g.TRIANGLES, 0, cone.length / 3, set.cones.length / STRIDE);
      }
      g.uniform1f(u.outline, 0);
      g.uniform1f(u.grow, 0);

      // boxes (chair, bench, step, block)
      const tri: number[] = [];
      for (const p of st.tl.props) {
        if (p.type !== "box") continue;
        const q = boxCorners(p);
        const quad = (i: number[], n: Vec) => {
          for (const k of [0, 1, 2, 0, 2, 3]) tri.push(q[i[k]][0], q[i[k]][1], q[i[k]][2], n[0], n[1], n[2]);
        };
        const nrm = (a: Vec, b: Vec): Vec => {
          const d: Vec = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
          const l = Math.hypot(d[0], d[1], d[2]) || 1;
          return [d[0] / l, d[1] / l, d[2] / l];
        };
        quad([4, 5, 6, 7], [0, 1, 0]);
        quad([0, 1, 5, 4], nrm(q[0], q[3]));
        quad([1, 2, 6, 5], nrm(q[1], q[0]));
        quad([2, 3, 7, 6], nrm(q[3], q[0]));
        quad([3, 0, 4, 7], nrm(q[0], q[1]));
      }
      if (tri.length) {
        noInstances();
        g.bindBuffer(g.ARRAY_BUFFER, boxBuf);
        g.bufferData(g.ARRAY_BUFFER, new Float32Array(tri), g.DYNAMIC_DRAW);
        bindMesh(boxBuf, true);
        g.uniform1i(u.mode, 2);
        g.uniform1f(u.muscle, 0);
        g.uniform3fv(u.plain, norm255(pal.propDark));
        g.drawArrays(g.TRIANGLES, 0, tri.length / 6);
      }
      g.bindVertexArray(null);
    },
    dispose() {
      g.deleteBuffer(sphereBuf);
      g.deleteBuffer(coneBuf);
      g.deleteBuffer(instBuf);
      g.deleteBuffer(boxBuf);
      g.deleteVertexArray(vao);
      g.deleteProgram(prog);
      // A canvas that stays on the page (the side switched, the same figure draws again) keeps its context:
      // a context once lost cannot be had again, and the figure would fall back to the flat drawing.
      if (typeof HTMLCanvasElement !== "undefined" && canvas instanceof HTMLCanvasElement && canvas.isConnected) return;
      try {
        (g.getExtension("WEBGL_lose_context") as { loseContext(): void } | null)?.loseContext();
      } catch {
        // nothing to do
      }
    },
  };
}
