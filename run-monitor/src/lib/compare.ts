// Two runs on one clock. Both films are lined up at an anchor (the start, a
// split or the finish) and then driven by a single time T, counted from that anchor.

import { result } from "./marks";
import type { Run } from "./types";

/** "start", "finish", or the number of a split (1, 2, …) */
export type Anchor = "start" | "finish" | number;

type Timed = Pick<Run, "startMs" | "finishMs" | "marks" | "durationMs">;

/** Position of the anchor in the run's video, or null if the run has no such mark. */
export function anchorMs(run: Timed, anchor: Anchor): number | null {
  if (anchor === "start") return run.startMs;
  if (anchor === "finish") return run.finishMs != null && run.startMs != null ? run.finishMs : null;
  const s = result(run).splits[anchor - 1];
  return s && run.startMs != null ? run.startMs + s.ms : null;
}

/** The anchors both runs can be lined up at. "start" is always offered. */
export function sharedAnchors(a: Timed, b: Timed): Anchor[] {
  const out: Anchor[] = ["start"];
  const n = Math.min(result(a).splits.length, result(b).splits.length);
  for (let i = 1; i <= n; i++) out.push(i);
  if (anchorMs(a, "finish") != null && anchorMs(b, "finish") != null) out.push("finish");
  return out;
}

export interface Pairing {
  /** anchor position in each video; a run without the mark lines up at its first frame */
  offA: number;
  offB: number;
  /** range of the shared clock T, in milliseconds around the anchor */
  from: number;
  to: number;
}

export function pair(a: Timed, b: Timed, anchor: Anchor, nudgeB = 0): Pairing {
  const offA = anchorMs(a, anchor) ?? 0;
  const offB = (anchorMs(b, anchor) ?? 0) + nudgeB;
  return {
    offA,
    offB,
    from: -Math.max(offA, offB),
    to: Math.max(a.durationMs - offA, b.durationMs - offB),
  };
}

/** Where a video stands at shared time T, held at its first or last frame outside its length. */
export function videoTime(off: number, durationMs: number, T: number): { t: number; inside: boolean } {
  const raw = off + T;
  if (raw < 0) return { t: 0, inside: false };
  if (raw > durationMs) return { t: durationMs, inside: false };
  return { t: raw, inside: true };
}

export interface DeltaRow {
  label: string;
  a: number | null;
  b: number | null;
  /** b minus a; positive means B is slower */
  delta: number | null;
}

/** Split by split, then run time and total: where B gains or loses against A. */
export function deltas(a: Timed, b: Timed): DeltaRow[] {
  const ra = result(a);
  const rb = result(b);
  const rows: DeltaRow[] = [];
  const n = Math.max(ra.splits.length, rb.splits.length);
  const diff = (x: number | null, y: number | null) => (x == null || y == null ? null : y - x);
  for (let i = 0; i < n; i++) {
    const x = ra.splits[i]?.ms ?? null;
    const y = rb.splits[i]?.ms ?? null;
    rows.push({ label: `Zwischenzeit ${i + 1}`, a: x, b: y, delta: diff(x, y) });
  }
  rows.push({ label: "Laufzeit", a: ra.runMs, b: rb.runMs, delta: diff(ra.runMs, rb.runMs) });
  if (ra.penaltySec || rb.penaltySec)
    rows.push({ label: "Total", a: ra.totalMs, b: rb.totalMs, delta: diff(ra.totalMs, rb.totalMs) });
  return rows;
}

export function anchorLabel(anchor: Anchor): string {
  return anchor === "start" ? "Start" : anchor === "finish" ? "Ziel" : `Zwischenzeit ${anchor}`;
}
