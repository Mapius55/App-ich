// The functional layer: tab bar (phone), sidebar (wide), toolbar buttons, the "Neu" menu, the toast.
// These are the only places that wear Liquid Glass, besides sheets.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { today, weekStart } from "../lib/dates";
import type { Day } from "../lib/types";
import { Icon, type IconName } from "./Icon";

export type Tab = "heute" | "woche" | "jahr" | "form";
export const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "heute", label: "Heute", icon: "boat" },
  { id: "woche", label: "Woche", icon: "week" },
  { id: "jahr", label: "Jahr", icon: "line" },
  { id: "form", label: "Form", icon: "form" },
];

export type SheetState =
  | { kind: "entry"; key: string }
  | { kind: "session"; id?: string; day?: Day }
  | { kind: "race"; id?: string; day?: Day; title?: string; back?: "season" }
  | { kind: "phase"; id?: string; back?: "season" }
  | { kind: "camp"; id?: string; back?: "season" }
  | { kind: "season" }
  | { kind: "profile"; login?: boolean }
  | { kind: "welcome" }
  | null;

export interface UI {
  tab: Tab;
  go: (tab: Tab) => void;
  sheet: SheetState;
  open: (sheet: SheetState) => void;
  /** the Monday the week view shows */
  week: Day;
  setWeek: (monday: Day) => void;
  toast: (message: string, undo?: () => void) => void;
  wide: boolean;
}
export const UIContext = createContext<UI | null>(null);
export function useUI(): UI {
  const ui = useContext(UIContext);
  if (!ui) throw new Error("UIContext fehlt");
  return ui;
}

// ---------- toolbar ----------

/** Floating buttons at the top of a screen. The title fades in once the large title has scrolled away. */
export function Toolbar({ title, left, children }: { title: string; left?: ReactNode; children?: ReactNode }) {
  const { open, wide } = useUI();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 64);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="toolbar" data-scrolled={scrolled} data-lead={left ? undefined : "title"}>
      {left && <div className="toolbar__group">{left}</div>}
      <div className="toolbar__title" aria-hidden="true">
        {wide ? "" : title}
      </div>
      <div className="toolbar__group">
        {children}
        {!wide && (
          <button type="button" className="gbtn glass" aria-label="Profil und Konto" onClick={() => open({ kind: "profile" })}>
            <Icon name="person" />
          </button>
        )}
      </div>
    </div>
  );
}

/** `bare`: no glass of its own, for a button that sits inside a shared capsule */
export function ToolButton({ icon, label, onClick, disabled, bare }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean; bare?: boolean }) {
  return (
    <button type="button" className={bare ? "gbtn" : "gbtn glass"} aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <Icon name={icon} />
    </button>
  );
}

// ---------- the "Neu" menu ----------

const ADD_ITEMS: { icon: IconName; label: string; sub: string; sheet: SheetState }[] = [
  { icon: "wave", label: "Training", sub: "Planen oder nachtragen", sheet: { kind: "session" } },
  { icon: "gate", label: "Rennen", sub: "Ein Tor auf deiner Linie", sheet: { kind: "race" } },
  { icon: "stretch", label: "Phase", sub: "Ein Abschnitt mit Wochenziel", sheet: { kind: "phase" } },
  { icon: "tent", label: "Lager oder Pause", sub: "Tage ausserhalb des Alltags", sheet: { kind: "camp" } },
];

function AddMenu({ anchor, onClose }: { anchor: DOMRect; onClose: () => void }) {
  const { open, tab, week } = useUI();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") {
        if (e.key === "Tab") e.preventDefault();
        return onClose();
      }
      // a menu is walked with the arrow keys
      const items = [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
      const at = items.indexOf(document.activeElement as HTMLElement);
      const to = e.key === "ArrowDown" ? (at + 1) % items.length : e.key === "ArrowUp" ? (at - 1 + items.length) % items.length : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1;
      if (to < 0) return;
      e.preventDefault();
      items[to]?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  // grows out of its button, towards the side of the window that has room
  const below = anchor.top < window.innerHeight / 2;
  const leftHalf = anchor.left + anchor.width / 2 < window.innerWidth / 2;
  const style: React.CSSProperties = {
    ...(below ? { top: anchor.bottom + 8 } : { bottom: window.innerHeight - anchor.top + 10 }),
    ...(leftHalf ? { left: Math.max(12, anchor.left) } : { right: Math.max(12, window.innerWidth - anchor.right) }),
    // what fits between the button and the window's edge; the list scrolls if that is less than it needs
    maxHeight: Math.max(120, below ? window.innerHeight - anchor.bottom - 20 : anchor.top - 22),
    ["--origin" as string]: `${below ? "top" : "bottom"} ${leftHalf ? "left" : "right"}`,
  };
  return (
    <>
      <div className="menu-scrim" onClick={onClose} />
      <div ref={ref} className="menu glass glass--thick" role="menu" aria-label="Neu" style={style}>
        {ADD_ITEMS.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            className="menu__item"
            onClick={() => {
              onClose();
              // from the week view, a new training lands in the week that is shown
              open(item.sheet?.kind === "session" && tab === "woche" && week !== weekStart(today()) ? { kind: "session", day: week } : item.sheet);
            }}
          >
            <Icon name={item.icon} />
            <span>
              {item.label}
              <span className="menu__sub">{item.sub}</span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

function useAddMenu() {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const toggle = (e: React.MouseEvent<HTMLElement>) => {
    // read the place now: the event's target is gone by the time the state updater runs
    const box = e.currentTarget.getBoundingClientRect();
    opener.current = e.currentTarget;
    setAnchor((a) => (a ? null : box));
  };
  // the keyboard goes back to the button the menu came from; a sheet opened from the menu returns there too
  const close = useCallback(() => {
    setAnchor(null);
    opener.current?.focus({ preventScroll: true });
  }, []);
  const menu = anchor ? <AddMenu anchor={anchor} onClose={close} /> : null;
  return { open: !!anchor, toggle, menu };
}

// ---------- tab bar (phone) ----------

export function TabBar({ inert }: { inert?: boolean }) {
  const { tab, go } = useUI();
  const index = TABS.findIndex((t) => t.id === tab);
  const [moving, setMoving] = useState(false);
  const add = useAddMenu();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setMoving(true);
    const t = window.setTimeout(() => setMoving(false), 520);
    return () => window.clearTimeout(t);
  }, [tab]);
  return (
    <>
      {add.menu}
      <div inert={inert || undefined} className="tabbar-wrap">
        <nav className="tabbar glass" aria-label="Bereiche" data-moving={moving} style={{ "--tabs": TABS.length, "--index": index } as React.CSSProperties}>
          <span className="tabbar__lens" />
          {TABS.map((t) => (
            <button key={t.id} type="button" className="tab" aria-current={t.id === tab ? "page" : undefined} onClick={() => go(t.id)}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
        <button type="button" className="tabbar-add glass" aria-label="Neu" aria-haspopup="menu" aria-expanded={add.open} onClick={add.toggle}>
          <Icon name="plus" />
        </button>
      </div>
    </>
  );
}

// ---------- sidebar (wide) ----------

export function Sidebar({ account, icon }: { account: string | null; icon: string }) {
  const { tab, go, open } = useUI();
  const add = useAddMenu();
  return (
    <>
      {add.menu}
      <nav className="sidebar glass" aria-label="Bereiche">
        <div className="sidebar__brand">
          <img src={icon} alt="" />
          Linie
        </div>
        {TABS.map((t) => (
          <button key={t.id} type="button" className="side-item" aria-current={t.id === tab ? "page" : undefined} onClick={() => go(t.id)}>
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
        <div className="sidebar__space" />
        <button type="button" className="sidebar__add" aria-haspopup="menu" aria-expanded={add.open} onClick={add.toggle}>
          <Icon name="plus" />
          Neu
        </button>
        <button type="button" className="side-item" onClick={() => open({ kind: "season" })}>
          <Icon name="list" />
          Saison
        </button>
        <button type="button" className="side-item" onClick={() => open({ kind: "profile" })}>
          <Icon name="person" />
          {account ?? "Profil und Konto"}
        </button>
      </nav>
    </>
  );
}

// ---------- toast ----------

export function Toast({ message, undo, onDone }: { message: string; undo?: () => void; onDone: () => void }) {
  // it waits while a finger, the pointer or the keyboard is on it: nobody loses "Widerrufen" to the clock
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const t = window.setTimeout(onDone, undo ? 10000 : 3200);
    return () => window.clearTimeout(t);
  }, [message, undo, onDone, held]);
  return (
    <div className="toast glass glass--thick" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <span>{message}</span>
      {undo ? (
        <button
          type="button"
          onClick={() => {
            undo();
            onDone();
            // the button goes with the toast: the keyboard moves to the page, not to nowhere
            if (!document.querySelector(".sheet")) document.querySelector<HTMLElement>("main.screen")?.focus({ preventScroll: true });
          }}
        >
          Widerrufen
        </button>
      ) : (
        <span style={{ width: 10 }} />
      )}
    </div>
  );
}
