// Small pure helpers of the player: what a step shows, what follows it, how far a gate pole is filled,
// which cue a change of step deserves, "+15 s" that keeps left and right equal, and the short lines
// read from the floor: how to move (hold or repeat) and how to get into position.
import { addTime, tick } from "../logic/timer.ts";
import type { PlayerState } from "../logic/timer.ts";
import type { ExerciseText, SessionPlan, SessionStep, Side } from "../types.ts";

export type ExerciseStep = Extract<SessionStep, { type: "exercise" }>;

export interface Target {
  exercise: string;
  side: Side | null;
}

/** What is on the screen during a step: the exercise itself, or (while getting ready) the one that comes. */
export function targetOf(step: SessionStep): Target {
  return step.type === "exercise" ? { exercise: step.exercise, side: step.side } : step.next;
}

/**
 * The exercise step that follows what is on the screen now ("Danach"):
 * after an exercise the next exercise step, during a pause the one after the exercise it leads into.
 */
export function following(plan: SessionPlan, index: number): ExerciseStep | null {
  const steps = plan.steps;
  let skip = steps[index]?.type === "exercise" ? 0 : 1;
  for (let i = index + 1; i < steps.length; i++) {
    const s = steps[i];
    if (s.type !== "exercise") continue;
    if (skip > 0) {
      skip -= 1;
      continue;
    }
    return s;
  }
  return null;
}

/**
 * 0..1 of one exercise as a whole (both sides and the switch between them): the fill of its gate pole.
 * exerciseIndex is 1-based, inStep the seconds that have passed in the current step.
 */
export function poleFraction(plan: SessionPlan, index: number, inStep: number, exerciseIndex: number): number {
  let first = -1;
  let last = -1;
  plan.steps.forEach((s, i) => {
    if (s.type !== "exercise" || s.index !== exerciseIndex) return;
    if (first === -1) first = i;
    last = i;
  });
  if (first === -1 || index < first) return 0;
  if (index > last) return 1;
  let total = 0;
  let done = 0;
  for (let i = first; i <= last; i++) {
    const seconds = plan.steps[i].seconds;
    total += seconds;
    if (i < index) done += seconds;
    else if (i === index) done += Math.min(seconds, Math.max(0, inStep));
  }
  return total > 0 ? Math.min(1, done / total) : 0;
}

/** start = a hold begins, switch = other side, next = a new exercise, end = the session is over */
export type Cue = "start" | "switch" | "next" | "end";

/** The cue for stepping from `before` into `now`. */
export function cueFor(before: SessionStep | undefined, now: SessionStep): Cue {
  if (now.type === "transition") return now.reason === "switch" ? "switch" : "next";
  if (now.type === "ready") return "next";
  // an exercise begins: after a pause that is the plain start; without a pause the change itself is the news
  if (before && before.type === "exercise") return before.exercise === now.exercise && before.index === now.index ? "switch" : "next";
  return "start";
}

/**
 * "+15 s": extends the current step. On the first side of a one-sided exercise the other side gets
 * the same extra time, so left and right stay equal. `both` says whether that happened.
 */
export function extend(s: PlayerState, seconds: number, now: number): { state: PlayerState; both: boolean } {
  const ticked = tick(s, now);
  const state = addTime(ticked, seconds, now);
  if (state.done || state === ticked) return { state, both: false };
  const cur = state.plan.steps[state.index];
  const added = cur.seconds - ticked.plan.steps[state.index].seconds;
  if (cur.type !== "exercise" || cur.side === null || added <= 0) return { state, both: false };
  const twin = state.plan.steps.findIndex((x, i) => i > state.index && x.type === "exercise" && x.exercise === cur.exercise && x.index === cur.index && x.side !== null && x.side !== cur.side);
  if (twin === -1) return { state, both: false };
  const steps = state.plan.steps.slice();
  steps[twin] = { ...steps[twin], seconds: steps[twin].seconds + added };
  return { state: { ...state, plan: { ...state.plan, steps, seconds: state.plan.seconds + added } }, both: true };
}

/**
 * One short line under the name: hold still or move, and how fast.
 * Stretches and static holds (plank, side plank, wall sit) say "Halten"; everything else repeats at its tempo.
 */
export function modeLabel(e: Pick<ExerciseText, "kind" | "tempo" | "motion">): string {
  if (e.kind === "statisch" || /static hold/i.test(e.motion)) return "Halten";
  if (typeof e.tempo === "number" && Number.isFinite(e.tempo) && e.tempo > 0) return `Langsam wiederholen, ca. ${Math.round(e.tempo)} s pro Wdh.`;
  return "Langsam wiederholen";
}

/** a setup line longer than this is cut at its first "und" */
export const SETUP_MAX = 48;

/**
 * The first step of an exercise shortened to its first clause, to read from the floor while getting into position:
 * "Leg dich auf die rechte Seite, das untere Bein gebeugt, ..." gives "Leg dich auf die rechte Seite".
 */
export function setupLine(text: string, max = SETUP_MAX): string {
  const t = text.trim();
  let line = t.split(/[.;:,](?:\s|$)/)[0]?.trim() ?? "";
  if (line.length > max) {
    const cut = line.search(/\s(?:und|sodass|bis)\s/);
    if (cut > 0) line = line.slice(0, cut);
  }
  line = line.replace(/[\s,;:]+$/, "");
  return line || t;
}
