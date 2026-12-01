// Section: a small uppercase label and the content that belongs to it. The rhythm of every screen.
import { useId } from "react";
import type { ReactNode } from "react";
import { cx } from "./cx.ts";

export interface SectionProps {
  /** the small uppercase label above the content */
  label: ReactNode;
  /** trailing in the label row: a count, a link, a small ghost button */
  action?: ReactNode;
  /** colour of the label: default faint; accent for the main block of a screen; warm for a highlight */
  tone?: "default" | "accent" | "warm";
  className?: string;
  children?: ReactNode;
}

export function Section({ label, action, tone = "default", className, children }: SectionProps) {
  const id = useId();
  return (
    <section className={cx("kw-section", className)} aria-labelledby={id}>
      <div className="kw-section__head">
        <h2 id={id} className={cx("kw-label", tone !== "default" && `kw-label--${tone}`)}>
          {label}
        </h2>
        {action !== undefined && action !== null && action !== false && <div className="kw-section__action">{action}</div>}
      </div>
      {children}
    </section>
  );
}
