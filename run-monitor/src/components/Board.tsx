// A time on a yellow board with black figures, like the number board that hangs
// over every gate. Each figure sits in its own cell, so a running clock never jitters.

interface Props {
  /** the text to show, e.g. "96.31" */
  value: string;
  size?: "s" | "m" | "l" | "xl";
  /** grey board for a time that does not exist yet */
  empty?: boolean;
  label?: string;
}

const NARROW = /[.,: ]/;

export function Board({ value, size = "m", empty, label }: Props) {
  // letters (a group's code) have no common width: set them as plain text
  const cells = !/[A-Za-z]/.test(value);
  return (
    <span className={`board board-${size}${empty ? " board-empty" : ""}${cells ? "" : " board-text"}`} role="text" aria-label={label ?? value}>
      {cells
        ? [...value].map((ch, i) => (
            <span key={i} className={NARROW.test(ch) ? "fig fig-narrow" : "fig"} aria-hidden="true">
              {ch}
            </span>
          ))
        : value}
    </span>
  );
}
