// Linie: the frame. Four areas, one sheet at a time, the water underneath.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { weekStart } from "./lib/dates";
import { describeFrame, restoredFrame } from "./lib/hot";
import { actions, useStore, useToday } from "./lib/store";
import { Form } from "./screens/Form";
import { Today } from "./screens/Today";
import { Week } from "./screens/Week";
import { Year } from "./screens/Year";
import { EntrySheet } from "./sheets/EntrySheet";
import { CampSheet, PhaseSheet, SeasonSheet } from "./sheets/PlanSheets";
import { ProfileSheet, WelcomeSheet } from "./sheets/ProfileSheet";
import { RaceSheet } from "./sheets/RaceSheet";
import { SessionSheet } from "./sheets/SessionSheet";
import { Sidebar, TABS, TabBar, Toast, UIContext, type SheetState, type Tab, type UI } from "./ui/Shell";
import { glide } from "./ui/glide";
import { Water } from "./ui/Water";

const ICON = `${import.meta.env.BASE_URL}sport/icon.svg`;
const WIDE = "(min-width: 900px)";

const isTab = (id: unknown): id is Tab => TABS.some((t) => t.id === id);
const tabFromHash = (): Tab => {
  const id = location.hash.replace(/^#\/?/, "");
  return isTab(id) ? id : "heute";
};
const SHEET_KINDS = ["entry", "session", "race", "phase", "camp", "season", "profile"];
/** the sheet that was open before the host reloaded the page (see lib/hot.ts) */
function restoredSheet(): SheetState {
  const s = restoredFrame().sheet as { kind?: unknown; key?: unknown } | null | undefined;
  if (!s || typeof s !== "object" || typeof s.kind !== "string" || !SHEET_KINDS.includes(s.kind)) return null;
  if (s.kind === "entry" && typeof s.key !== "string") return null;
  return s as SheetState;
}

function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/** the soft fade under the floating toolbar, once content scrolls beneath it */
function TopEdge() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const onScroll = () => setOn(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return <div className="edge" data-on={on} aria-hidden="true" />;
}

export default function App() {
  const now = useToday();
  const welcomed = useStore((s) => s.welcomed);
  const account = useStore((s) => s.account);
  const wide = useWide();
  const [tab, setTab] = useState<Tab>(() => {
    const kept = restoredFrame().tab;
    return location.hash.length < 2 && isTab(kept) ? kept : tabFromHash();
  });
  const [sheet, setSheet] = useState<SheetState>(restoredSheet);
  const frame = useRef({ tab, sheet });
  frame.current = { tab, sheet };
  useEffect(() => describeFrame(() => frame.current), []);
  const [week, setWeek] = useState(() => weekStart(now));
  const [toast, setToast] = useState<{ message: string; undo?: () => void; n: number } | null>(null);
  const scrolls = useRef<Partial<Record<Tab, number>>>({});

  // the address keeps the area, so reload and the back button work
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback(
    (next: Tab) => {
      if (next === tab) {
        window.scrollTo({ top: 0, behavior: glide() });
        return;
      }
      scrolls.current[tab] = window.scrollY;
      if (location.hash.replace(/^#\/?/, "") !== next) history.pushState(null, "", `#${next}`);
      setTab(next);
    },
    [tab],
  );

  // each area comes back where it was left; the year view places itself at today the first time
  const firstYear = useRef(true);
  const firstTab = useRef(true);
  useLayoutEffect(() => {
    if (firstTab.current) firstTab.current = false;
    else if (document.activeElement === document.body && !document.querySelector(".sheet")) document.querySelector<HTMLElement>("main.screen")?.focus({ preventScroll: true });
    if (tab === "jahr" && firstYear.current) {
      firstYear.current = false;
      return;
    }
    const target = tab === "woche" ? 0 : (scrolls.current[tab] ?? 0);
    window.scrollTo(0, target);
    if (!target) return;
    // charts and the river take their height a moment after they mount: go on until the place can be reached
    let tries = 0;
    let frame = 0;
    const again = () => {
      if (Math.abs(window.scrollY - target) < 2 || ++tries > 20) return;
      window.scrollTo(0, target);
      frame = requestAnimationFrame(again);
    };
    frame = requestAnimationFrame(again);
    return () => cancelAnimationFrame(frame);
  }, [tab]);

  // first visit: say what this is
  useEffect(() => {
    if (!welcomed) setSheet({ kind: "welcome" });
  }, [welcomed]);

  const showToast = useCallback((message: string, undo?: () => void) => setToast((t) => ({ message, undo, n: (t?.n ?? 0) + 1 })), []);
  const clearToast = useCallback(() => setToast(null), []);

  const ui = useMemo<UI>(() => ({ tab, go, sheet, open: setSheet, week, setWeek, toast: showToast, wide }), [tab, go, sheet, week, showToast, wide]);

  // when the last sheet is gone and what it was opened from went with it (a training deleted from its own
  // sheet), the keyboard is nowhere: it goes to the page
  const hadSheet = useRef(false);
  useEffect(() => {
    if (hadSheet.current && !sheet) {
      const at = document.activeElement;
      if (!at || at === document.body) document.querySelector<HTMLElement>("main.screen")?.focus({ preventScroll: true });
    }
    hadSheet.current = !!sheet;
  }, [sheet]);

  // a sheet may only close itself: by the time its closing animation ends, another one can be open.
  // One that was opened from the season list leads back to it.
  const closer = useCallback((mine: SheetState) => () => setSheet((cur) => (cur !== mine ? cur : mine && "back" in mine && mine.back === "season" ? { kind: "season" } : null)), []);
  const onClose = useMemo(() => closer(sheet), [closer, sheet]);

  return (
    <UIContext.Provider value={ui}>
      <button type="button" className="skip" onClick={() => document.querySelector<HTMLElement>("main.screen")?.focus()}>
        Zum Inhalt
      </button>
      <Water ground={tab === "jahr" ? "bank" : "water"} />
      <TopEdge />
      {/* with a sheet open, the page behind it is out of reach for keyboard and screen reader too */}
      <div className="app" data-wide={wide || undefined} inert={!!sheet || undefined}>
        {wide && <Sidebar account={account?.username ?? null} icon={ICON} />}
        {tab === "heute" && <Today />}
        {tab === "woche" && <Week />}
        {tab === "jahr" && <Year />}
        {tab === "form" && <Form />}
      </div>
      {!wide && <div className="edge edge--bottom" aria-hidden="true" />}
      {!wide && <TabBar inert={!!sheet} />}

      {sheet?.kind === "entry" && <EntrySheet key={sheet.key} entryKey={sheet.key} onClose={onClose} />}
      {sheet?.kind === "session" && <SessionSheet key={sheet.id ?? "neu"} id={sheet.id} day={sheet.day} onClose={onClose} />}
      {sheet?.kind === "race" && <RaceSheet key={sheet.id ?? `neu-${sheet.day ?? ""}`} id={sheet.id} day={sheet.day} title={sheet.title} onClose={onClose} />}
      {sheet?.kind === "phase" && <PhaseSheet key={sheet.id ?? "neu"} id={sheet.id} onClose={onClose} />}
      {sheet?.kind === "camp" && <CampSheet key={sheet.id ?? "neu"} id={sheet.id} onClose={onClose} />}
      {sheet?.kind === "season" && <SeasonSheet onClose={onClose} />}
      {sheet?.kind === "profile" && <ProfileSheet onClose={onClose} />}
      {sheet?.kind === "welcome" && (
        <WelcomeSheet
          icon={ICON}
          onClose={() => {
            actions.startEmpty();
            onClose();
          }}
        />
      )}

      {toast && <Toast key={toast.n} message={toast.message} undo={toast.undo} onDone={clearToast} />}
      {/* always there, so a screen reader hears what changes in it */}
      <div className="vh" role="status">
        {toast?.message}
      </div>
    </UIContext.Provider>
  );
}
