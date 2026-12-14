// What gets tapped while one film is being recorded, and how to take a tap back.

import { uid, type Mark, type MarkType } from "./types";

type Step = { k: "start" } | { k: "finish" } | { k: "mark"; id: string };

export interface Take {
  startMs: number | null;
  finishMs: number | null;
  marks: Mark[];
  /** the taps in the order they happened, for undo */
  log: Step[];
}

export const emptyTake: Take = { startMs: null, finishMs: null, marks: [], log: [] };

export type TakeAction =
  | { type: "reset" }
  | { type: "start"; t: number }
  | { type: "finish"; t: number }
  | { type: "mark"; mark: MarkType; t: number; id?: string }
  | { type: "remove"; id: string }
  | { type: "undo" };

export function takeReducer(s: Take, a: TakeAction): Take {
  switch (a.type) {
    case "reset":
      return emptyTake;
    case "start":
      if (s.startMs != null) return s;
      return { ...s, startMs: Math.round(a.t), log: [...s.log, { k: "start" }] };
    case "finish":
      if (s.startMs == null || s.finishMs != null || a.t <= s.startMs) return s;
      return { ...s, finishMs: Math.round(a.t), log: [...s.log, { k: "finish" }] };
    case "mark": {
      // penalties and splits belong to a run that is under way
      if (s.startMs == null) return s;
      if (a.mark === "split" && s.finishMs != null) return s;
      const id = a.id ?? uid();
      return {
        ...s,
        marks: [...s.marks, { id, type: a.mark, t: Math.round(a.t) }],
        log: [...s.log, { k: "mark", id }],
      };
    }
    case "remove":
      return {
        ...s,
        marks: s.marks.filter((m) => m.id !== a.id),
        log: s.log.filter((x) => !(x.k === "mark" && x.id === a.id)),
      };
    case "undo": {
      const last = s.log[s.log.length - 1];
      if (!last) return s;
      const log = s.log.slice(0, -1);
      if (last.k === "finish") return { ...s, finishMs: null, log };
      if (last.k === "mark") return { ...s, marks: s.marks.filter((m) => m.id !== last.id), log };
      // taking back the start takes everything after it along
      return emptyTake;
    }
  }
}

/** What the undo button would take back, in words. */
export function undoLabel(s: Take): string | null {
  const last = s.log[s.log.length - 1];
  if (!last) return null;
  if (last.k === "start") return "Start";
  if (last.k === "finish") return "Ziel";
  const m = s.marks.find((x) => x.id === last.id);
  return m ? (m.type === "split" ? "Zwischenzeit" : m.type === "pen2" ? "+2" : "+50") : null;
}
