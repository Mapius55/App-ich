// A sheet: one short task above the app. A pane of thick glass that floats above the bottom edge on a
// phone and in the middle of a wider window. It closes with its button, the backdrop, Escape, or by
// pulling its head down. If something was typed, those ways out ask first.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

const CloseContext = createContext<() => void>(() => {});
/** inside a sheet: closes it with its animation, without asking (for "Sichern", "Löschen" and the like) */
export const useCloseSheet = () => useContext(CloseContext);

interface SheetProps {
  title: string;
  onClose: () => void;
  /** the one prominent action, top right (e.g. "Sichern") */
  action?: { label: string; onAct: () => void | boolean; disabled?: boolean };
  /** a plain button on the left instead of the close cross (e.g. "Abbrechen") */
  cancelLabel?: string;
  /** something was changed that closing would lose */
  dirty?: boolean;
  children: ReactNode;
}

/** when the last sheet left: one that opens right after it takes its place instead of sliding in again */
let lastGone = -1e9;
/** where the keyboard was when the first sheet of a row of sheets was asked for */
let firstOpener: Element | null = null;
// A second tap meant for a sheet that has just gone must not land on what lay under it.
if (typeof document !== "undefined") {
  document.addEventListener(
    "click",
    (e) => {
      // only the blink after it went: a double tap's second half, not the next thing the person does
      if (performance.now() - lastGone < 110 && !(e.target instanceof Element && e.target.closest(".sheet, .toast"))) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
}
/** from this width a sheet is a panel in the middle and is not pulled down */
const PANEL_WIDTH = 700;

export function Sheet({ title, onClose, action, cancelLabel, dirty, children }: SheetProps) {
  const [closing, setClosing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [swap] = useState(() => performance.now() - lastGone < 400);
  const ref = useRef<HTMLDivElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ y: number; dy: number; t: number; v: number; held: boolean } | null>(null);
  const live = useRef({ dirty: !!dirty, asking });
  live.current = { dirty: !!dirty, asking };

  const going = useRef(false);
  const close = useCallback(() => {
    if (going.current) return;
    going.current = true;
    setClosing(true);
    window.setTimeout(onClose, 250);
  }, [onClose]);

  /** a way out that would lose what was typed asks first */
  const leave = useCallback(() => {
    if (going.current) return;
    if (live.current.dirty) setAsking(true);
    else close();
  }, [close]);

  useEffect(
    () => () => {
      lastGone = performance.now();
    },
    [],
  );

  // where the keyboard was when the sheet was asked for: read while rendering, because the page behind
  // goes inert as the sheet appears and would already have let go of it
  const opener = useRef<Element | null | undefined>(undefined);
  if (opener.current === undefined) {
    const at = document.activeElement;
    // asked for from inside another sheet (edit from the detail, a race from the season list): that sheet
    // is gone by the time this one closes, so it returns to where the first one came from
    if (at?.closest(".sheet")) opener.current = firstOpener;
    else opener.current = firstOpener = at;
  }
  useEffect(() => {
    const previous = opener.current as HTMLElement | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    ref.current?.focus({ preventScroll: true });
    return () => {
      root.style.overflow = overflow;
      // back to where it came from; if that is gone (a sheet that followed another), to the page
      const back = previous?.isConnected && previous !== document.body ? previous : document.querySelector<HTMLElement>("main.screen");
      back?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (live.current.asking) setAsking(false);
        else leave();
      }
      if (e.key !== "Tab" || !ref.current) return;
      // keep the focus inside the sheet (inside the question while it is asked)
      const scope = ref.current.querySelector<HTMLElement>(".sheet__ask") ?? ref.current;
      const items = [...scope.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || !scope.contains(at) || at === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (at === last || !scope.contains(at))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [leave]);

  // the question takes the keyboard; when it is put away, the keyboard is back where it was in the sheet
  const before = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (asking) {
      before.current = document.activeElement as HTMLElement | null;
      keep.current?.focus();
    } else if (before.current) {
      const back = before.current.isConnected && ref.current?.contains(before.current) ? before.current : ref.current;
      before.current = null;
      back?.focus({ preventScroll: true });
    }
  }, [asking]);

  // pull the head down to dismiss (phone layout): far enough, or with a flick
  const onPointerDown = (e: React.PointerEvent) => {
    if (window.innerWidth >= PANEL_WIDTH || e.button !== 0 || (e.target as HTMLElement).closest("button, input, a")) return;
    drag.current = { y: e.clientY, dy: 0, t: e.timeStamp, v: 0, held: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !ref.current) return;
    const dy = Math.max(0, e.clientY - d.y);
    const dt = Math.max(1, e.timeStamp - d.t);
    d.v = 0.6 * d.v + 0.4 * ((dy - d.dy) / dt);
    d.dy = dy;
    d.t = e.timeStamp;
    if (!d.held && dy > 4) {
      d.held = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (!d.held) return;
    ref.current.style.transition = "none";
    ref.current.style.transform = `translateY(${dy}px)`;
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.held || !ref.current) return;
    const gone = d.dy > 110 || (d.dy > 24 && d.v > 0.6);
    ref.current.style.transition = "transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)";
    if (gone && !live.current.dirty) {
      ref.current.style.transform = "translateY(110%)";
      window.setTimeout(onClose, 220);
      return;
    }
    ref.current.style.transform = "";
    if (gone) setAsking(true);
  };

  return (
    <CloseContext.Provider value={close}>
      <div className="sheet-scrim" data-closing={closing} onClick={leave} />
      <div ref={ref} className="sheet glass glass--thick" data-closing={closing} data-enter={swap ? "swap" : undefined} data-asking={asking || undefined} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="sheet__head" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="sheet__grab" />
          <div className="sheet__bar" inert={asking || undefined}>
            {cancelLabel ? (
              <button type="button" className="gbtn gbtn--label" onClick={leave}>
                {cancelLabel}
              </button>
            ) : (
              <button type="button" className="gbtn" onClick={leave} aria-label="Schliessen">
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
                  // a second tap while the sheet is leaving must not save a second time
                  if (going.current) return;
                  if (action.onAct() !== false) close();
                }}
              >
                {action.label}
              </button>
            ) : (
              <span />
            )}
          </div>
        </div>
        <div className="sheet__body" inert={asking || undefined}>
          {children}
        </div>
        {asking && (
          <div className="sheet__ask" role="alertdialog" aria-modal="true" aria-labelledby="sheet-ask-title">
            <p id="sheet-ask-title" className="sheet__ask-title">
              Änderungen verwerfen?
            </p>
            <div className="sheet__ask-row">
              <button ref={keep} type="button" className="btn" onClick={() => setAsking(false)}>
                Weiter bearbeiten
              </button>
              <button type="button" className="btn btn--danger" onClick={close}>
                Verwerfen
              </button>
            </div>
          </div>
        )}
      </div>
    </CloseContext.Provider>
  );
}
