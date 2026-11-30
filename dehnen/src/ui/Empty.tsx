// Empty: a quiet empty state. An icon, one line that says what is (not) here, optionally a sentence and an action.
import type { ReactNode } from "react";
import { cx } from "./cx.ts";
import { Icon } from "./icons.tsx";
import type { IconName } from "./icons.tsx";

export interface EmptyProps {
  icon?: IconName;
  title: ReactNode;
  /** one or two calm sentences */
  children?: ReactNode;
  /** a button or link under the text */
  action?: ReactNode;
  /** less padding, left aligned: for use inside a section or on a surface */
  compact?: boolean;
  className?: string;
}

export function Empty({ icon, title, children, action, compact, className }: EmptyProps) {
  return (
    <div className={cx("kw-empty", compact && "kw-empty--compact", className)}>
      {icon && (
        <span className="kw-empty__icon" aria-hidden="true">
          <Icon name={icon} size={compact ? 20 : 26} />
        </span>
      )}
      <p className="kw-empty__title">{title}</p>
      {children !== undefined && children !== null && <p className="kw-empty__text">{children}</p>}
      {action !== undefined && action !== null && <div className="kw-empty__action">{action}</div>}
    </div>
  );
}
