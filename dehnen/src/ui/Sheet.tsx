// Sheet: a bottom sheet over a dimmed backdrop. Closes with Escape, a tap outside or its close button;
// keeps the focus inside while open and gives it back afterwards.
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./Button.tsx";
import { cx } from "./cx.ts";

export interface SheetProps {
  open: boolean;
  /** called for Escape, a tap on the backdrop and the close button; set open to false in it */
  onClose: () => void;
  /** heading of the sheet and its accessible name */
  title?: ReactNode;
  /** accessible name when there is no visible title */
  label?: string;
  /** stays at the bottom of the sheet: its actions */
  footer?: ReactNode;
  /** show the close button in the head (default true) */
  closeButton?: boolean;
  className?: string;
  children?: ReactNode;
}

const EXIT_MS = 220;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// the app behind an open sheet is inert; counted, so that two sheets do not trip over each other
let openSheets = 0;
function setAppInert(on: boolean): void {
  openSheets = Math.max(0, openSheets + (on ? 1 : -1));
  const root = document.getElementById("root");
  if (!root) return;
  if (openSheets > 0) root.setAttribute("inert", "");
  else root.removeAttribute("inert");
}

export function Sheet({ open, onClose, title, label, footer, closeButton = true, className, children }: SheetProps) {
  const [present, setPresent] = useState(open);
  const [closing, setClosing] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // stay mounted for the short way out
  useEffect(() => {
    if (open) {
      setPresent(true);
      setClosing(false);
      return;
    }
    if (!present) return;
    setClosing(true);
    const t = window.setTimeout(() => {
      setPresent(false);
      setClosing(false);
    }, EXIT_MS);
    return () => window.clearTimeout(t);
    // only a change of `open` starts or ends the way out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // focus goes into the sheet and returns to where it was
  useEffect(() => {
    if (!present) return;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setAppInert(true);
    panel.current?.focus({ preventScroll: true });
    return () => {
      setAppInert(false);
      if (before && before.isConnected) before.focus({ preventScroll: true });
    };
  }, [present]);

  if (!present || typeof document === "undefined") return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const el = panel.current;
    if (!el) return;
    const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) {
      e.preventDefault();
      return;
    }
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === el)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const hasTitle = title !== undefined && title !== null;
  return createPortal(
    <div className={cx("kw-sheet-root", closing && "is-closing")} onKeyDown={onKeyDown}>
      <div className="kw-sheet__backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={panel} className={cx("kw-sheet", className)} role="dialog" aria-modal="true" aria-labelledby={hasTitle ? titleId : undefined} aria-label={hasTitle ? undefined : label} tabIndex={-1}>
        <span className="kw-sheet__grip" aria-hidden="true" />
        {(hasTitle || closeButton) && (
          <div className="kw-sheet__head">
            {hasTitle ? (
              <h2 id={titleId} className="kw-sheet__title kw-display">
                {title}
              </h2>
            ) : (
              <span />
            )}
            {closeButton && <IconButton icon="close" label="Schliessen" onClick={onClose} />}
          </div>
        )}
        <div className="kw-sheet__body">{children}</div>
        {footer !== undefined && footer !== null && <div className="kw-sheet__foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
