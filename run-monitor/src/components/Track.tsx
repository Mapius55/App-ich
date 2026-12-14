// A run laid out along its time, from the start line to the finish, the way it
// lies along the river. Splits are ticks, a touched gate is a red and white
// pole where it happened, and the penalty seconds are added at the end in the
// same stripes, so a 50 is as long as it hurts.

import { result } from "../lib/marks";
import type { Run } from "../lib/types";

interface Props {
  run: Pick<Run, "startMs" | "finishMs" | "marks" | "durationMs">;
  /** milliseconds that fill the whole width; runs in one list share it so their lengths compare */
  scaleMs: number;
}

export function RunLine({ run, scaleMs }: Props) {
  const r = result(run);
  if (run.startMs == null) return <div className="line line-none">Start noch nicht gesetzt</div>;
  const start = run.startMs;
  const end = run.finishMs ?? Math.max(run.durationMs, ...run.marks.map((m) => m.t), start);
  const pct = (ms: number) => `${Math.max(0, Math.min(100, (ms / scaleMs) * 100))}%`;
  const runWidth = end - start;
  return (
    <div className="line" aria-hidden="true">
      <span className={`line-run${run.finishMs == null ? " line-open" : ""}`} style={{ width: pct(runWidth) }} />
      <span className="line-start" />
      {r.splits.map((s) => (
        <span key={s.id} className="line-split" style={{ left: pct(s.ms) }} />
      ))}
      {run.marks
        .filter((m) => m.type !== "split")
        .map((m) => (
          <span
            key={m.id}
            className={`line-pole ${m.type === "pen50" ? "line-pole-50" : ""}`}
            style={{ left: pct(Math.max(0, Math.min(runWidth, m.t - start))) }}
          />
        ))}
      {run.finishMs != null && <span className="line-finish" style={{ left: pct(runWidth) }} />}
      {run.finishMs != null && r.penaltySec > 0 && (
        <span className="line-penalty" style={{ left: pct(runWidth), width: pct(r.penaltySec * 1000) }} />
      )}
    </div>
  );
}

interface ScrubProps {
  /** length of the bar in milliseconds */
  from: number;
  to: number;
  /** playhead */
  at: number;
  onSeek: (ms: number) => void;
  lanes: {
    /** shifts this run's marks onto the bar's clock */
    offset: number;
    run: Pick<Run, "startMs" | "finishMs" | "marks">;
    label?: string;
  }[];
}

/** The bar under a film: drag to move through it, with every mark where it happened. */
export function Scrub({ from, to, at, onSeek, lanes }: ScrubProps) {
  const span = Math.max(1, to - from);
  const pct = (ms: number) => `${Math.max(0, Math.min(100, ((ms - from) / span) * 100))}%`;

  const seek = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
    onSeek(from + f * span);
  };

  return (
    <div
      className="scrub"
      role="slider"
      aria-label="Position im Video"
      aria-valuemin={Math.round(from / 1000)}
      aria-valuemax={Math.round(to / 1000)}
      aria-valuenow={Math.round(at / 1000)}
      tabIndex={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        seek(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons || e.pointerType === "touch") if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onSeek(Math.max(from, at - 1000));
        if (e.key === "ArrowRight") onSeek(Math.min(to, at + 1000));
      }}
    >
      {lanes.map((lane, i) => {
        const { run, offset } = lane;
        const on = (t: number) => pct(t - offset);
        return (
          <div className="scrub-lane" key={i}>
            {lane.label && <span className="scrub-label">{lane.label}</span>}
            <span className="scrub-rail" />
            {run.startMs != null && (
              <span
                className="scrub-run"
                style={{
                  left: on(run.startMs),
                  right: run.finishMs != null ? `calc(100% - ${on(run.finishMs)})` : 0,
                }}
              />
            )}
            {run.startMs != null && <span className="scrub-start" style={{ left: on(run.startMs) }} />}
            {run.marks.map((m) => (
              <span
                key={m.id}
                className={m.type === "split" ? "scrub-split" : `scrub-pole${m.type === "pen50" ? " scrub-pole-50" : ""}`}
                style={{ left: on(m.t) }}
              />
            ))}
            {run.finishMs != null && <span className="scrub-finish" style={{ left: on(run.finishMs) }} />}
          </div>
        );
      })}
      <span className="scrub-head" style={{ left: pct(at) }} />
    </div>
  );
}
