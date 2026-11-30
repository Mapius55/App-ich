// The animated figure: a silent, looping drawing of one exercise ("the short video"), and a still for lists.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createGlFigure, type GlFigure } from "./gl.ts";
import type { Side } from "../types.ts";
import { stageOf } from "./registry.ts";
import { fitStage, frame, paint, PALETTE, svgBody, viewOf, type Palette, type Rgb } from "./render.ts";

let themed: Palette | null = null;

/** The figure's colours from the page's CSS tokens (--fig-*), read once; the built-in palette where a token is missing. */
function palette(): Palette {
  if (themed) return themed;
  if (typeof document === "undefined") return PALETTE;
  const css = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: Rgb): Rgb => {
    const v = css.getPropertyValue(name).trim();
    const m = /^#([0-9a-f]{6})$/i.exec(v);
    if (!m) return fallback;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  themed = {
    skin: read("--fig-skin", PALETTE.skin),
    top: read("--fig-top", PALETTE.top),
    shorts: read("--fig-shorts", PALETTE.shorts),
    hair: read("--fig-hair", PALETTE.hair),
    mat: read("--fig-mat", PALETTE.mat),
    matEdge: read("--fig-mat-edge", PALETTE.matEdge),
    shadow: read("--fig-shadow", PALETTE.shadow),
    spot: read("--fig-spot", PALETTE.spot),
    prop: read("--fig-prop", PALETTE.prop),
    propDark: read("--fig-prop-dark", PALETTE.propDark),
    blade: read("--fig-blade", PALETTE.blade),
    wall: read("--fig-wall", PALETTE.wall),
  };
  return themed;
}

export interface FigureProps {
  /** exercise id */
  exercise: string;
  /** which side is the target; "L" is how the exercise is authored, "R" mirrors it. Default "L". */
  side?: Side | null;
  /** false freezes the loop on the main pose. Default true. */
  playing?: boolean;
  /** show the glow where the stretch should be felt. Default true. */
  spots?: boolean;
  /** let the person turn the view by dragging sideways. Default false. */
  rotatable?: boolean;
  /** width / height of the stage. Default 1 (square). The figure always fills the width of its parent. */
  ratio?: number;
  className?: string;
  style?: CSSProperties;
  /** accessible description, e.g. the exercise name */
  label?: string;
}

/** The looping, silent animation of one exercise (a canvas). No sound, no video element: nothing here can interrupt music. */
export function Figure({ exercise, side, playing = true, spots = true, rotatable = false, ratio = 1, className, style, label }: FigureProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const st = useMemo(() => stageOf(exercise, side), [exercise, side]);
  const live = useRef({ playing, spots, turn: 0 });
  live.current.playing = playing;
  live.current.spots = spots;

  useEffect(() => {
    live.current.turn = 0;
  }, [exercise, side]);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv || !st) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    // the body in 3D (nothing shows through it); the 2D drawing only where WebGL 2 is missing
    const gl: GlFigure | null = glCanvas.current ? createGlFigure(glCanvas.current) : null;
    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let visible = true;
    let t = st.mainTime;
    let last = 0;
    let lastDraw = -1;
    let drawnKey = "";

    const size = () => {
      const r = el.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      dpr = Math.min(3, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      drawnKey = "";
    };

    const draw = (time: number) => {
      const view = viewOf(st.anim.camera);
      view.az += live.current.turn;
      const key = `${time.toFixed(3)}|${view.az.toFixed(1)}|${live.current.spots}|${w}x${h}`;
      if (key === drawnKey) return;
      drawnKey = key;
      const fit = fitStage(st, view, w, h);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const pal = palette();
      if (gl) {
        paint(ctx, frame(st, time, view, fit, { palette: pal, underlay: true }));
        gl.draw(st, time, view, fit, w, h, dpr, { spots: live.current.spots, palette: pal });
      } else paint(ctx, frame(st, time, view, fit, { spots: live.current.spots, palette: pal }));
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.visibilityState !== "visible") {
        last = 0;
        return;
      }
      if (live.current.playing) {
        if (last) t += Math.min(0.1, (now - last) / 1000);
        last = now;
        // about 30 pictures a second are plenty for slow movement and spare the battery
        if (now - lastDraw < 30) return;
        lastDraw = now;
        draw(t);
      } else {
        last = 0;
        t = st.mainTime;
        draw(st.mainTime);
      }
    };

    size();
    draw(t);
    raf = requestAnimationFrame(loop);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : null;
    ro?.observe(el);
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((e) => (visible = e[e.length - 1].isIntersecting)) : null;
    io?.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      gl?.dispose();
    };
  }, [st]);

  // turning the view by dragging sideways
  useEffect(() => {
    const el = box.current;
    if (!el || !rotatable) return;
    let startX = 0;
    let startTurn = 0;
    let active = false;
    const down = (e: PointerEvent) => {
      active = true;
      startX = e.clientX;
      startTurn = live.current.turn;
    };
    const move = (e: PointerEvent) => {
      if (!active) return;
      live.current.turn = startTurn + (e.clientX - startX) * 0.6;
    };
    const up = () => (active = false);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [rotatable]);

  return (
    <div
      ref={box}
      className={className}
      role="img"
      aria-label={label ?? exercise}
      style={{ position: "relative", width: "100%", aspectRatio: String(ratio), touchAction: rotatable ? "pan-y" : undefined, cursor: rotatable ? "grab" : undefined, ...style }}
    >
      {st ? <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} /> : null}
      {st ? <canvas ref={glCanvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", pointerEvents: "none" }} /> : null}
    </div>
  );
}

export interface FigureStillProps {
  exercise: string;
  side?: Side | null;
  ratio?: number;
  className?: string;
  style?: CSSProperties;
  label?: string;
}

const stills = new Map<string, string>();
const images = new Map<string, string>();

// one shared 3D renderer for all stills, working through a queue a few pictures per frame
let stillGl: { gl: GlFigure; glc: HTMLCanvasElement; out: HTMLCanvasElement } | null | undefined;
const queue: { key: string; exercise: string; side: Side | null | undefined; W: number; H: number; done: (src: string) => void }[] = [];
let pumping = false;

function renderStill(job: (typeof queue)[number]): string | null {
  if (stillGl === undefined) {
    const glc = document.createElement("canvas");
    const gl = createGlFigure(glc);
    stillGl = gl ? { gl, glc, out: document.createElement("canvas") } : null;
  }
  if (!stillGl) return null;
  const st = stageOf(job.exercise, job.side);
  if (!st) return null;
  const dpr = 2;
  const view = viewOf(st.anim.camera);
  const fit = fitStage(st, view, job.W, job.H, 0.06);
  const pal = palette();
  const { gl, glc, out } = stillGl;
  out.width = job.W * dpr;
  out.height = job.H * dpr;
  const ctx = out.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paint(ctx, frame(st, st.mainTime, view, fit, { palette: pal, underlay: true }));
  gl.draw(st, st.mainTime, view, fit, job.W, job.H, dpr, { spots: false, palette: pal });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(glc, 0, 0);
  return out.toDataURL("image/png");
}

function pump() {
  if (pumping) return;
  pumping = true;
  const step = () => {
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 12) {
      const job = queue.shift()!;
      if (images.has(job.key)) {
        job.done(images.get(job.key)!);
        continue;
      }
      const src = renderStill(job);
      if (src) {
        images.set(job.key, src);
        job.done(src);
      }
    }
    if (queue.length) requestAnimationFrame(step);
    else pumping = false;
  };
  requestAnimationFrame(step);
}

/** A still picture of the main pose: drawn in 3D as soon as there is a moment, a quick 2D drawing until then. */
export function FigureStill({ exercise, side, ratio = 1, className, style, label }: FigureStillProps) {
  const W = 160;
  const H = Math.round(W / ratio);
  const key = `${exercise}|${side === "R" ? "R" : "L"}|${H}`;
  const [src, setSrc] = useState<string | undefined>(() => images.get(key));
  useEffect(() => {
    const hit = images.get(key);
    if (hit) {
      setSrc(hit);
      return;
    }
    setSrc(undefined);
    let alive = true;
    queue.push({ key, exercise, side, W, H, done: (s) => alive && setSrc(s) });
    pump();
    return () => {
      alive = false;
    };
  }, [key, exercise, side, W, H]);
  if (src) return <img className={className} src={src} alt={label ?? exercise} style={{ width: "100%", aspectRatio: String(ratio), display: "block", ...style }} />;
  let inner = stills.get(key);
  if (inner === undefined) {
    const st = stageOf(exercise, side);
    if (st) {
      const view = viewOf(st.anim.camera);
      inner = svgBody(frame(st, st.mainTime, view, fitStage(st, view, W, H, 0.06), { spots: false, palette: palette() }), `k${key.replace(/[^a-zA-Z0-9]/g, "_")}`);
    } else inner = "";
    stills.set(key, inner);
  }
  return (
    <svg
      className={className}
      role="img"
      aria-label={label ?? exercise}
      viewBox={`0 0 ${W} ${H}`}
      style={{ width: "100%", aspectRatio: String(ratio), display: "block", ...style }}
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}
