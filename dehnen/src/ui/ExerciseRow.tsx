// ExerciseRow: one exercise in a list. Still picture, name, a quiet meta line and a trailing slot.
// The main part is a link (href), a button (onClick) or plain; the trailing slot stays outside of it,
// so it may hold its own buttons (favourite, remove, drag handle).
import type { ReactNode } from "react";
import { exerciseMeta } from "../data/index.ts";
import type { ExerciseText, Side } from "../types.ts";
import { cx } from "./cx.ts";
import { Thumb } from "./Thumb.tsx";

export interface ExerciseRowProps {
  exercise: ExerciseText;
  /** own name line (default: exercise.name) */
  name?: ReactNode;
  /** the quiet second line (default: exerciseMeta(exercise), e.g. "Dehnen · Kniend · beide Seiten"); null hides it */
  meta?: ReactNode;
  /** makes the row a link, e.g. href(exercisePath(exercise.id)) */
  href?: string;
  /** makes the row a button (ignored when href is given) */
  onClick?: () => void;
  /** before the picture: a position number, a checkbox, a drag handle */
  leading?: ReactNode;
  /** after the text: seconds, a chevron icon, an IconButton */
  trailing?: ReactNode;
  /** which side the picture shows; default "L" */
  side?: Side | null;
  /** greyed out (hidden exercises, finished steps) */
  dimmed?: boolean;
  /** marks the row as the current one (player queue, selection) */
  selected?: boolean;
  className?: string;
}

export function ExerciseRow({ exercise, name, meta, href, onClick, leading, trailing, side, dimmed, selected, className }: ExerciseRowProps) {
  const line = meta === undefined ? exerciseMeta(exercise) : meta;
  const inner = (
    <>
      <Thumb exercise={exercise.id} side={side} size={56} className="kw-exrow__thumb" />
      <span className="kw-exrow__text">
        <span className="kw-exrow__name">{name ?? exercise.name}</span>
        {line !== null && line !== false && line !== "" && <span className="kw-exrow__meta">{line}</span>}
      </span>
    </>
  );
  return (
    <div className={cx("kw-exrow", dimmed && "is-dimmed", selected && "is-selected", className)}>
      {leading !== undefined && leading !== null && <div className="kw-exrow__lead">{leading}</div>}
      {href !== undefined ? (
        <a className="kw-exrow__main" href={href} aria-current={selected ? "true" : undefined}>
          {inner}
        </a>
      ) : onClick ? (
        <button type="button" className="kw-exrow__main" onClick={onClick} aria-current={selected ? "true" : undefined}>
          {inner}
        </button>
      ) : (
        <div className="kw-exrow__main">{inner}</div>
      )}
      {trailing !== undefined && trailing !== null && <div className="kw-exrow__trail">{trailing}</div>}
    </div>
  );
}
