// A sheet: one short task above the app. A pane of thick glass that floats above the bottom edge on a
// phone and in the middle of a wide window. Closes with the button, the backdrop, Escape, or by
// pulling the grabber down.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

const CloseContext = createContext<() => void>(() => {});
/** inside a sheet: closes it with its animation */
export const useCloseSheet = () => useContext(CloseContext);

interface SheetProps {
  title: string;
  onClose: () => void;
  /** the one prominent action, top right (e.g. "Sichern") */
  action?: { label: string; onAct: () => void | boolean; disabled?: boolean };
  /** a plain button on the left instead of the close cross (e.g. "Abbrechen") */
  cancelLabel?: string;
  children: ReactNode;
}

export function Sheet({ title, onClose, action, cancelLabel, children }: SheetProps) {
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);

  const close = useCallback(() => {
    setClosing(true);
    window.setTimeout(onClose, 250);
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
      if (e.key !== "Tab" || !ref.current) return;
      // keep the focus inside the sheet
      const items = [...ref.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [close]);

  // pull down on the grabber to dismiss
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !ref.current) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    drag.current.dy = dy;
    ref.current.style.transition = "none";
    ref.current.style.transform = `translateY(${dy}px)`;
  };
  const onPointerUp = () => {
    if (!drag.current || !ref.current) return;
    const { dy } = drag.current;
    drag.current = null;
    ref.current.style.transition = "transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)";
    if (dy > 110) {
      ref.current.style.transform = "translateY(110%)";
      window.setTimeout(onClose, 220);
    } else ref.current.style.transform = "";
  };

  return (
    <CloseContext.Provider value={close}>
      <div className="sheet-scrim" data-closing={closing} onClick={close} />
      <div ref={ref} className="sheet glass glass--thick" data-closing={closing} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="sheet__grab" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} />
        <div className="sheet__bar">
          {cancelLabel ? (
            <button type="button" className="gbtn gbtn--label" onClick={close}>
              {cancelLabel}
            </button>
          ) : (
            <button type="button" className="gbtn" onClick={close} aria-label="Schliessen">
              <Icon name="close" />
            </button>
          )}
          <h2 className="sheet__title">{title}</h2>
          {action ? (
            <button
              type="button"
              className="gbtn gbtn--label gbtn--prominent"
              disabled={action.disabled}
              onClick={() => {
                if (action.onAct() !== false) close();
              }}
            >
              {action.label}
            </button>
          ) : (
            <span />
          )}
        </div>
        <div className="sheet__body">{children}</div>
      </div>
    </CloseContext.Provider>
  );
}
