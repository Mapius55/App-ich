// usePlayer: the running session. It wraps the pure clock in logic/timer.ts, which only knows timestamps,
// so nothing drifts: a sleeping screen, a tab in the background or a reload are caught up exactly.
// The state is mirrored to sessionStorage; a reload of #/session carries on where it was.
import { useCallback, useEffect, useRef, useState } from "react";
import { next, pause, prev, resume, start, tick, toggle, view } from "../logic/timer.ts";
import type { PlayerState, PlayerView } from "../logic/timer.ts";
import { getState } from "../store.ts";
import type { SessionPlan, SessionStep } from "../types.ts";
import { extend } from "./steps.ts";

export const PLAYER_KEY = "kehrwasser.player.v1";

/**
 * If nobody could see the clock for longer than this (app in the background, phone locked, tab closed
 * and restored), the session does not run on by itself: it pauses at the moment it was last seen.
 * Shorter gaps are simply caught up.
 */
export const AWAY_PAUSE_MS = 180_000;

const PAINT_MS = 50;
const HEARTBEAT_MS = 5000;

/** clock = the time ran out and the next step began; user = a tap, a key, or anything else */
export type Cause = "clock" | "user";

export interface PlayerOptions {
  /** every change of the state (step, pause, done) */
  onChange?: (before: PlayerState, after: PlayerState, cause: Cause) => void;
  /** about 20 times a second while running, and once after every change: for progress drawn outside React */
  onFrame?: (view: PlayerView, state: PlayerState) => void;
}

export interface PlayerApi {
  /** null without a plan */
  state: PlayerState | null;
  /** what to show right now */
  view: PlayerView | null;
  toggle: () => void;
  pause: () => void;
  resume: () => void;
  next: () => void;
  prev: () => void;
  /** more (or less) time for the current step; true if the other side of the exercise got the same */
  extend: (seconds: number) => boolean;
  /** ends the session early: pauses, forgets the stored state and returns the final state for the summary */
  stop: () => PlayerState | null;
  /** forgets the stored state (leaving without saving) */
  discard: () => void;
}

// ---------- which plan is this ----------

// The plan that was restored from sessionStorage when the page loaded, and the plans this page has
// started itself. Only for those a stored state is picked up again; a plan that was just set by
// "Starten" always begins at the top, even if it equals an older one.
const bootPlan: SessionPlan | null = getState().session;
const started = new WeakSet<SessionPlan>();

function planKey(plan: SessionPlan): string {
  const parts = plan.steps.map((s) => (s.type === "exercise" ? `e:${s.exercise}:${s.side}:${s.seconds}:${s.index}` : `${s.type === "ready" ? "r" : s.reason}:${s.seconds}:${s.next.exercise}:${s.next.side}`));
  const text = `${plan.source}|${plan.title}|${parts.join("|")}`;
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `${plan.steps.length}.${(h >>> 0).toString(36)}`;
}

// ---------- sessionStorage ----------

interface Saved {
  key: string;
  /** ms, when the running clock was last looked at */
  seen: number;
  state: PlayerState;
}

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function sameStep(a: unknown, b: SessionStep): a is SessionStep {
  if (!isRec(a) || a.type !== b.type || !isNum(a.seconds) || a.seconds < 0) return false;
  if (b.type === "exercise") return a.exercise === b.exercise && a.side === b.side && a.index === b.index && a.of === b.of;
  return isRec(a.next) && a.next.exercise === b.next.exercise && a.next.side === b.next.side && (b.type === "ready" || a.reason === b.reason);
}

/** The stored state, if it belongs to this plan and is whole. The seconds of a step may differ ("+15 s"). */
function readSaved(plan: SessionPlan): Saved | null {
  let raw: unknown;
  try {
    const text = window.sessionStorage.getItem(PLAYER_KEY);
    raw = text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
  if (!isRec(raw) || raw.key !== planKey(plan) || !isNum(raw.seen) || !isRec(raw.state)) return null;
  const s = raw.state;
  if (!isRec(s.plan) || !Array.isArray(s.plan.steps) || s.plan.steps.length !== plan.steps.length) return null;
  const steps: SessionStep[] = [];
  for (let i = 0; i < plan.steps.length; i++) {
    const step: unknown = s.plan.steps[i];
    if (!sameStep(step, plan.steps[i])) return null;
    steps.push({ ...plan.steps[i], seconds: step.seconds });
  }
  if (!isNum(s.index) || !Number.isInteger(s.index) || s.index < 0 || s.index >= steps.length) return null;
  if (!isNum(s.startedAt) || !(s.pausedAt === null || isNum(s.pausedAt)) || s.done === true) return null;
  const spent: Record<number, number> = {};
  if (isRec(s.spent)) {
    for (const [k, v] of Object.entries(s.spent)) {
      const i = Number(k);
      if (Number.isInteger(i) && i >= 0 && i < steps.length && isNum(v) && v > 0) spent[i] = v;
    }
  }
  let seconds = 0;
  for (const step of steps) seconds += step.seconds;
  return {
    key: raw.key,
    seen: raw.seen,
    state: { plan: { source: plan.source, title: plan.title, steps, seconds }, index: s.index, startedAt: s.startedAt, pausedAt: s.pausedAt, done: false, spent },
  };
}

function save(key: string, state: PlayerState, seen: number): void {
  try {
    window.sessionStorage.setItem(PLAYER_KEY, JSON.stringify({ key, seen, state }));
  } catch {
    // storage full or blocked: the session still runs from memory
  }
}

function clearSaved(): void {
  try {
    window.sessionStorage.removeItem(PLAYER_KEY);
  } catch {
    // nothing to clear
  }
}

function initial(plan: SessionPlan | null): PlayerState | null {
  if (!plan || plan.steps.length === 0) return null;
  const now = Date.now();
  if (plan === bootPlan || started.has(plan)) {
    const saved = readSaved(plan);
    if (saved) {
      const s = saved.state;
      if (s.pausedAt === null && now - saved.seen > AWAY_PAUSE_MS) return pause(s, Math.max(saved.seen, s.startedAt));
      return s;
    }
  }
  return start(plan, now);
}

// ---------- the hook ----------

/** Runs the plan that is in the store when the screen opens. Later changes of `plan` are ignored: the session keeps its own copy. */
export function usePlayer(plan: SessionPlan | null, options: PlayerOptions = {}): PlayerApi {
  const [state, setState] = useState<PlayerState | null>(() => initial(plan));
  const [, setBeat] = useState(0);
  const ref = useRef(state);
  const opts = useRef(options);
  opts.current = options;
  const key = useRef(plan ? planKey(plan) : "");
  const firstPlan = useRef(plan);
  /** true once the stored state must not come back (finished, stopped, discarded) */
  const gone = useRef(false);
  const seen = useRef(Date.now());

  const apply = useCallback((after: PlayerState, cause: Cause) => {
    const before = ref.current;
    if (!before || after === before) return;
    ref.current = after;
    if (after.done) {
      gone.current = true;
      clearSaved();
    } else if (!gone.current) save(key.current, after, Date.now());
    setState(after);
    opts.current.onChange?.(before, after, cause);
  }, []);

  // the stored copy: written on mount, paused when the screen is left in the middle of a session
  useEffect(() => {
    const p = firstPlan.current;
    const k = key.current;
    if (p && ref.current && !ref.current.done) {
      started.add(p);
      if (!gone.current) save(k, ref.current, Date.now());
    }
    return () => {
      const s = ref.current;
      if (!s || s.done || gone.current) return;
      const now = Date.now();
      save(k, pause(s, now), now);
    };
  }, []);

  const running = state !== null && !state.done && state.pausedAt === null;

  // the clock
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let lastPaint = 0;
    let lastSave = Date.now();
    let beat = "";
    seen.current = Date.now();

    const step = (): void => {
      const s = ref.current;
      if (!s || s.done || s.pausedAt !== null) return;
      const now = Date.now();
      if (now - seen.current > AWAY_PAUSE_MS) {
        const at = Math.max(seen.current, s.startedAt);
        seen.current = now;
        apply(pause(s, at), "user");
        return;
      }
      seen.current = now;
      const t = tick(s, now);
      if (t !== s) apply(t, "clock");
      if (t.done) return;
      if (now - lastPaint >= PAINT_MS || t !== s) {
        lastPaint = now;
        const v = view(t, now);
        opts.current.onFrame?.(v, t);
        const b = `${t.index}:${v.remaining}`;
        if (b !== beat) {
          beat = b;
          setBeat((n) => n + 1);
        }
      }
      if (now - lastSave >= HEARTBEAT_MS) {
        lastSave = now;
        if (!gone.current) save(key.current, t, now);
      }
    };
    const frame = (): void => {
      raf = requestAnimationFrame(frame);
      step();
    };
    const onVisible = (): void => {
      if (document.visibilityState === "visible") step();
    };

    raf = requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, [running, apply]);

  // progress drawn outside React is brought up to date after every change (also while paused)
  useEffect(() => {
    const s = ref.current;
    if (s && !s.done) opts.current.onFrame?.(view(s, Date.now()), s);
  }, [state]);

  const act = useCallback(
    (fn: (s: PlayerState, now: number) => PlayerState) => {
      const s = ref.current;
      if (!s || s.done) return;
      apply(fn(s, Date.now()), "user");
    },
    [apply],
  );

  const doToggle = useCallback(() => act(toggle), [act]);
  const doPause = useCallback(() => act(pause), [act]);
  const doResume = useCallback(() => act(resume), [act]);
  const doNext = useCallback(() => act(next), [act]);
  const doPrev = useCallback(() => act(prev), [act]);

  const doExtend = useCallback(
    (seconds: number): boolean => {
      const s = ref.current;
      if (!s || s.done) return false;
      const r = extend(s, seconds, Date.now());
      apply(r.state, "user");
      return r.both;
    },
    [apply],
  );

  const stop = useCallback((): PlayerState | null => {
    const s = ref.current;
    if (!s) return null;
    const p = s.done ? s : pause(s, Date.now());
    gone.current = true;
    clearSaved();
    ref.current = p;
    setState(p);
    return p;
  }, []);

  const discard = useCallback(() => {
    gone.current = true;
    clearSaved();
  }, []);

  return {
    state,
    view: state ? view(state, Date.now()) : null,
    toggle: doToggle,
    pause: doPause,
    resume: doResume,
    next: doNext,
    prev: doPrev,
    extend: doExtend,
    stop,
    discard,
  };
}
