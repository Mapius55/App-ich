// ProgressRing: a thin ring that fills clockwise from the top. Content (a number, an icon) sits in its centre.
import type { ReactNode } from "react";
import { cx } from "./cx.ts";

export interface ProgressRingProps {
  /** 0 to 1 */
  value: number;
  /** px, default 56 */
  size?: number;
  /** px, default 4 */
  stroke?: number;
  /** accent = progress (default); warm = a highlight such as the streak */
  tone?: "accent" | "warm";
  /** accessible name, e.g. "Diese Woche"; with it the ring is announced as a progress bar, without it it is decorative */
  label?: string;
  /** false = the ring jumps instead of gliding (a countdown that is redrawn every frame); default true */
  animated?: boolean;
  /** centred inside the ring */
  children?: ReactNode;
  className?: string;
}

export function ProgressRing({ value, size = 56, stroke = 4, tone = "accent", label, animated = true, children, className }: ProgressRingProps) {
  const v = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className={cx("kw-ring", `kw-ring--${tone}`, !animated && "kw-ring--still", className)}
      style={{ width: size, height: size }}
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? Math.round(v * 100) : undefined}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
        <circle className="kw-ring__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle className="kw-ring__bar" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ opacity: v > 0 ? 1 : 0 }} />
      </svg>
      {children !== undefined && children !== null && <div className="kw-ring__center">{children}</div>}
    </div>
  );
}
