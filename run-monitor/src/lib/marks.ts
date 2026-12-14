// What a run amounts to, and the small edits to its marks.
// Everything here is pure: it takes a run and returns a new one.

import { PENALTY_SECONDS, uid, type Mark, type MarkType, type Run } from "./types";

export interface SplitTime {
  id: string;
  /** 1, 2, 3 … in the order they were passed */
  n: number;
  /** milliseconds since the start */
  ms: number;
}

export interface Result {
  /** finish minus start, null until both are set */
  runMs: number | null;
  penaltySec: number;
  /** run time plus penalties, null until the run is finished */
  totalMs: number | null;
  splits: SplitTime[];
  touches: number;
  misses: number;
}

export function result(run: Pick<Run, "startMs" | "finishMs" | "marks">): Result {
  const { startMs, finishMs, marks } = run;
  const finished = startMs != null && finishMs != null && finishMs > startMs;
  const runMs = finished ? finishMs - startMs : null;
  let touches = 0;
  let misses = 0;
  for (const m of marks) {
    if (m.type === "pen2") touches++;
    else if (m.type === "pen50") misses++;
  }
  const penaltySec = touches * PENALTY_SECONDS.pen2 + misses * PENALTY_SECONDS.pen50;
  const splits: SplitTime[] =
    startMs == null
      ? []
      : marks
          .filter((m) => m.type === "split" && m.t > startMs && (finishMs == null || m.t < finishMs))
          .sort((a, b) => a.t - b.t)
          .map((m, i) => ({ id: m.id, n: i + 1, ms: m.t - startMs }));
  return {
    runMs,
    penaltySec,
    totalMs: runMs == null ? null : runMs + penaltySec * 1000,
    splits,
    touches,
    misses,
  };
}

const stamp = <T extends object>(run: T): T => ({ ...run, updatedAt: new Date().toISOString(), dirty: true });

const sorted = (marks: Mark[]) => [...marks].sort((a, b) => a.t - b.t);

export function addMark<R extends Pick<Run, "marks">>(run: R, type: MarkType, t: number, id = uid()): R {
  return stamp({ ...run, marks: sorted([...run.marks, { id, type, t: Math.round(t) }]) });
}

export function removeMark<R extends Pick<Run, "marks">>(run: R, id: string): R {
  return stamp({ ...run, marks: run.marks.filter((m) => m.id !== id) });
}

export function setGate<R extends Pick<Run, "marks">>(run: R, id: string, gate: number | undefined): R {
  return stamp({
    ...run,
    marks: run.marks.map((m) => {
      if (m.id !== id) return m;
      const { gate: _old, ...rest } = m;
      return gate == null ? rest : { ...rest, gate };
    }),
  });
}

export function setStart<R extends Pick<Run, "startMs" | "finishMs">>(run: R, t: number | null): R {
  const startMs = t == null ? null : Math.round(t);
  // a finish that would now lie before the start cannot stand
  const finishMs = startMs != null && run.finishMs != null && run.finishMs <= startMs ? null : run.finishMs;
  return stamp({ ...run, startMs, finishMs });
}

export function setFinish<R extends Pick<Run, "startMs" | "finishMs">>(run: R, t: number | null): R {
  if (t == null) return stamp({ ...run, finishMs: null });
  if (run.startMs == null || t <= run.startMs) return run;
  return stamp({ ...run, finishMs: Math.round(t) });
}

/** One line of the list under the film: every moment of a run in order. */
export interface Moment {
  key: string;
  kind: "start" | "finish" | MarkType;
  /** position in the video */
  t: number;
  /** time since the start, null when there is no start yet */
  sinceStart: number | null;
  label: string;
  markId?: string;
  gate?: number;
}

export function moments(run: Pick<Run, "startMs" | "finishMs" | "marks">): Moment[] {
  const out: Moment[] = [];
  const rel = (t: number) => (run.startMs == null ? null : t - run.startMs);
  if (run.startMs != null) out.push({ key: "start", kind: "start", t: run.startMs, sinceStart: 0, label: "Start" });
  let n = 0;
  for (const m of sorted(run.marks)) {
    const label = m.type === "split" ? `Zwischenzeit ${++n}` : m.type === "pen2" ? "Berührung" : "Tor ausgelassen";
    out.push({ key: m.id, kind: m.type, t: m.t, sinceStart: rel(m.t), label, markId: m.id, gate: m.gate });
  }
  if (run.finishMs != null)
    out.push({ key: "finish", kind: "finish", t: run.finishMs, sinceStart: rel(run.finishMs), label: "Ziel" });
  return out.sort((a, b) => a.t - b.t);
}

/** "2 Berührungen, 1 Tor ausgelassen", or "" for a clean run. */
export function penaltyWords(r: Pick<Result, "touches" | "misses">): string {
  const parts: string[] = [];
  if (r.touches) parts.push(`${r.touches} ${r.touches === 1 ? "Berührung" : "Berührungen"}`);
  if (r.misses) parts.push(`${r.misses} ${r.misses === 1 ? "Tor" : "Tore"} ausgelassen`);
  return parts.join(", ");
}
