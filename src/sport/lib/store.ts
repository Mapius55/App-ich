// Linie's state: the document lives on the device first. With an account it is also kept on the
// server (merged entry by entry, so two devices do not overwrite each other), and the trainings from
// the training platform are read through that account.
import { useSyncExternalStore } from "react";
import type { Cloud, CloudAccount } from "./cloud";
import { addDays, isDay, today } from "./dates";
import { DEMO_STAMP, demoDoc, demoExt } from "./demo";
import { docEquals, mergeDocs, pruneTombstones, sanitizeDoc } from "./merge";
import { buildEntries, byDay } from "./metrics";
import { emptyDoc, emptyExt, type Camp, type Day, type Entry, type ExtData, type Mark, type Phase, type Profile, type Race, type Session, type SportDoc } from "./types";

/** lokal: only on this device · laden: talking to the server · aktuell · offline · ohne-ablage: account without storage yet */
export type SyncStatus = "lokal" | "laden" | "aktuell" | "offline" | "ohne-ablage";

export interface State {
  doc: SportDoc;
  ext: ExtData;
  /** the invented season is loaded */
  demo: boolean;
  /** the first-run sheet was answered */
  welcomed: boolean;
  account: CloudAccount | null;
  /** false until the account was looked up once */
  accountKnown: boolean;
  /** false where the app runs without a server (a preview file) */
  cloudAvailable: boolean;
  sync: SyncStatus;
  syncAt: number | null;
  /** a short message from the last attempt, in German */
  syncMessage: string | null;
}

const DOC_KEY = "linie.v1";
const EXT_KEY = "linie.ext.v1";
const HISTORY_DAYS = 420;
const OFFLINE_BUILD = import.meta.env.VITE_LINIE_OFFLINE === "1";
/** a build to look at, with no server behind it and inside a frame that allows no downloads: it opens on the invented season */
export const PREVIEW_BUILD = OFFLINE_BUILD;

/** recovery days are kept on the device no longer than the server keeps them */
const RECOVERY_DAYS = 14;

interface Stored {
  doc: unknown;
  demo?: boolean;
  welcomed?: boolean;
  /** the account this document was last kept in (null: never in an account) */
  owner?: string | null;
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: the app keeps working for this visit
  }
}

/** What was kept of the platform's data, row by row: a damaged cache must not stop the app from starting. */
function cleanExt(cached: unknown): ExtData {
  const c = (cached && typeof cached === "object" ? cached : {}) as Partial<Record<keyof ExtData, unknown>>;
  const rows = <T extends { day: Day }>(list: unknown, ok: (row: Record<string, unknown>) => boolean): T[] =>
    Array.isArray(list) ? (list.filter((row) => row && typeof row === "object" && isDay((row as { day?: unknown }).day) && ok(row as Record<string, unknown>)) as T[]) : [];
  const withId = (row: Record<string, unknown>) => typeof row.id === "string" && row.id !== "";
  const oldest = addDays(today(), -RECOVERY_DAYS);
  return {
    done: rows<ExtData["done"][number]>(c.done, (r) => withId(r) && typeof r.minutes === "number"),
    planned: rows<ExtData["planned"][number]>(c.planned, (r) => withId(r) && typeof r.title === "string"),
    recovery: rows<ExtData["recovery"][number]>(c.recovery, () => true).filter((r) => r.day >= oldest),
    fetchedAt: typeof c.fetchedAt === "number" ? c.fetchedAt : 0,
    lastSyncAt: typeof c.lastSyncAt === "string" ? c.lastSyncAt : null,
  };
}

function initial(): State {
  const stored = read<Stored>(DOC_KEY);
  const base: State = {
    // removals older than three months need not be carried along any more, with or without an account
    doc: stored ? pruneTombstones(sanitizeDoc(stored.doc), Date.now()) : emptyDoc(),
    ext: emptyExt(),
    demo: !!stored?.demo,
    welcomed: !!stored?.welcomed,
    account: null,
    accountKnown: OFFLINE_BUILD,
    cloudAvailable: !OFFLINE_BUILD,
    sync: "lokal",
    syncAt: null,
    syncMessage: null,
  };
  let wantsDemo = PREVIEW_BUILD;
  try {
    wantsDemo ||= new URLSearchParams(location.search).get("demo") === "1";
  } catch {
    // no location (tests)
  }
  if (base.demo) base.ext = demoExt(today());
  else if (wantsDemo && !base.welcomed) return { ...base, doc: demoDoc(today()), ext: demoExt(today()), demo: true, welcomed: true };
  else {
    const cached = read<unknown>(EXT_KEY);
    if (cached) base.ext = cleanExt(cached);
  }
  return base;
}

let state: State = initial();
let owner: string | null = read<Stored>(DOC_KEY)?.owner ?? null;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  const docChanged = patch.doc !== undefined && patch.doc !== state.doc;
  state = { ...state, ...patch };
  if (docChanged || patch.demo !== undefined || patch.welcomed !== undefined) {
    write(DOC_KEY, { doc: state.doc, demo: state.demo, welcomed: state.welcomed, owner } satisfies Stored);
  }
  if (patch.ext !== undefined && !state.demo) write(EXT_KEY, state.ext);
  for (const l of listeners) l();
}

export const getState = () => state;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

// ---------- derived, kept until doc, ext or the day change ----------

let memo: { doc: SportDoc; ext: ExtData; day: Day; entries: Entry[]; map: Map<Day, Entry[]> } | null = null;
function derived(now: Day) {
  if (!memo || memo.doc !== state.doc || memo.ext !== state.ext || memo.day !== now) {
    const entries = buildEntries(state.doc, state.ext, now);
    memo = { doc: state.doc, ext: state.ext, day: now, entries, map: byDay(entries) };
  }
  return memo;
}
export const useEntries = (now: Day): Entry[] => useSyncExternalStore(subscribe, () => derived(now).entries);
export const useDayMap = (now: Day): Map<Day, Entry[]> => useSyncExternalStore(subscribe, () => derived(now).map);

// ---------- the day (changes at midnight and when the app comes back) ----------

let currentDay = today();
const dayListeners = new Set<() => void>();
function checkDay() {
  const d = today();
  if (d !== currentDay) {
    currentDay = d;
    for (const l of dayListeners) l();
  }
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkDay();
      void actions.refreshIfStale();
    }
  });
  setInterval(checkDay, 60_000);
}
export const useToday = (): Day =>
  useSyncExternalStore(
    (l) => {
      dayListeners.add(l);
      return () => dayListeners.delete(l);
    },
    () => currentDay,
  );

// ---------- editing ----------

type Collections = { sessions: Session; races: Race; phases: Phase; camps: Camp; marks: Mark };
type Draft<T> = Omit<T, "updatedAt" | "id"> & { id?: string };

export const newId = (): string => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

function put<K extends keyof Collections>(key: K, draft: Draft<Collections[K]>): string {
  const id = draft.id ?? newId();
  const item = { ...draft, id, updatedAt: Date.now() } as unknown as Collections[K];
  const list = state.doc[key] as Collections[K][];
  const next = list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? item : x)) : [...list, item];
  set({ doc: { ...state.doc, [key]: next } });
  schedulePush();
  return id;
}

function drop<K extends keyof Collections>(key: K, id: string) {
  const list = state.doc[key] as Collections[K][];
  const old = list.find((x) => x.id === id);
  if (!old) return;
  // a tombstone, so the removal reaches the other devices
  const stone = { ...old, deleted: true, updatedAt: Date.now() };
  set({ doc: { ...state.doc, [key]: list.map((x) => (x.id === id ? stone : x)) } });
  schedulePush();
}

/** Put a removed entry back (undo). */
function restore<K extends keyof Collections>(key: K, id: string) {
  const list = state.doc[key] as Collections[K][];
  const old = list.find((x) => x.id === id);
  if (!old) return;
  const back = { ...old, updatedAt: Date.now() };
  delete back.deleted;
  set({ doc: { ...state.doc, [key]: list.map((x) => (x.id === id ? back : x)) } });
  schedulePush();
}

// ---------- the server ----------

let cloudPromise: Promise<Cloud | null> | null = null;
function cloud(): Promise<Cloud | null> {
  if (OFFLINE_BUILD) return Promise.resolve(null);
  cloudPromise ??= import("./cloud").then(
    (m) => m.createCloud(),
    () => null,
  );
  return cloudPromise;
}

let pushTimer: ReturnType<typeof setTimeout> | undefined;
function schedulePush() {
  // the invented season never goes to an account
  if (!state.account || state.demo) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void syncDoc(), 1200);
}

let syncing: Promise<void> | null = null;
/** pull, merge entry by entry, push what is new */
function syncDoc(): Promise<void> {
  syncing ??= (async () => {
    const c = await cloud();
    if (!c || !state.account || state.demo) return;
    // whoever is signed in when the answer arrives: only the account that asked may take it
    const uid = state.account.userId;
    const same = () => state.account?.userId === uid && !state.demo;
    try {
      const remote = await c.pullDoc();
      if (!same()) return;
      if (remote === "unavailable") {
        set({ sync: "ohne-ablage" });
        return;
      }
      const local = state.doc;
      const next = pruneTombstones(remote ? mergeDocs(local, remote) : local, Date.now());
      if (!docEquals(next, state.doc)) set({ doc: next });
      const sent = state.doc;
      if (!remote || !docEquals(next, remote)) {
        const pushed = await c.pushDoc(next);
        if (!same()) return;
        if (pushed === "unavailable") {
          set({ sync: "ohne-ablage" });
          return;
        }
      }
      // an edit made while the request was on its way goes out with the next one
      if (state.doc !== sent) schedulePush();
      set({ sync: "aktuell", syncAt: Date.now(), syncMessage: null });
    } catch {
      if (same()) set({ sync: "offline" });
    }
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}

async function loadExt() {
  const c = await cloud();
  if (!c || !state.account) return;
  const uid = state.account.userId;
  const ext = await c.fetchExt(addDays(today(), -HISTORY_DAYS));
  if (state.account?.userId === uid && !state.demo) set({ ext });
}

/** The invented entries leave, also the marks on invented trainings (p-demo-…). What the person made stays, and so does a profile they wrote. */
const stripDemo = (doc: SportDoc): SportDoc => {
  const keep = <T extends { id: string }>(list: T[]) => list.filter((x) => !/^(?:[pd]-)?demo-/.test(x.id));
  const own = doc.profile.updatedAt > DEMO_STAMP;
  return { ...doc, sessions: keep(doc.sessions), races: keep(doc.races), phases: keep(doc.phases), camps: keep(doc.camps), marks: keep(doc.marks), profile: own ? doc.profile : { updatedAt: 0 } };
};

/** the plan of another account, set aside on this device until that account signs in here again */
const shelf = (userId: string) => `${DOC_KEY}.${userId}`;

async function onAccount(account: CloudAccount | null) {
  const was = state.account;
  if (!account) {
    if (was) {
      // signed out: the platform's data leaves this device, the own plan stays
      try {
        localStorage.removeItem(EXT_KEY);
      } catch {
        // nothing to remove
      }
      set({ account: null, accountKnown: true, ext: state.demo ? state.ext : emptyExt(), sync: "lokal", syncAt: null });
    } else set({ accountKnown: true });
    return;
  }
  if (was?.userId === account.userId) {
    set({ account, accountKnown: true });
    return;
  }
  const patch: Partial<State> = { account, accountKnown: true, welcomed: true, sync: "laden" };
  if (state.demo) Object.assign(patch, { demo: false, doc: stripDemo(state.doc), ext: emptyExt() });
  // a plan that was kept in another account stays with that account: it is set aside, this one starts from its own
  if (owner && owner !== account.userId) {
    write(shelf(owner), patch.doc ?? state.doc);
    Object.assign(patch, { doc: emptyDoc(), ext: emptyExt() });
  }
  const aside = read<unknown>(shelf(account.userId));
  if (aside) {
    patch.doc = mergeDocs(patch.doc ?? state.doc, sanitizeDoc(aside));
    try {
      localStorage.removeItem(shelf(account.userId));
    } catch {
      // stays until next time
    }
  }
  owner = account.userId;
  set({ ...patch, doc: patch.doc ?? { ...state.doc } });
  await actions.refresh();
}

export const actions = {
  saveSession: (s: Draft<Session>) => put("sessions", s),
  saveRace: (r: Draft<Race>) => put("races", r),
  savePhase: (p: Draft<Phase>) => put("phases", p),
  saveCamp: (c: Draft<Camp>) => put("camps", c),
  /** the person's own note on an entry from the training platform */
  saveMark: (m: Draft<Mark> & { id: string }) => put("marks", m),
  removeSession: (id: string) => drop("sessions", id),
  removeRace: (id: string) => drop("races", id),
  removePhase: (id: string) => drop("phases", id),
  removeCamp: (id: string) => drop("camps", id),
  removeMark: (id: string) => drop("marks", id),
  restore,

  saveProfile(patch: Partial<Omit<Profile, "updatedAt">>) {
    set({ doc: { ...state.doc, profile: { ...state.doc.profile, ...patch, updatedAt: Date.now() } } });
    schedulePush();
  },

  /** the document as a file to keep */
  exportJson(): string {
    return JSON.stringify({ app: "linie", exportedAt: new Date().toISOString(), doc: state.doc }, null, 2);
  },
  /** take in a file written by exportJson: entries are merged, the newer one wins. Returns how many entries the file held. */
  importJson(text: string): number {
    const raw = JSON.parse(text) as { doc?: unknown };
    const incoming = sanitizeDoc(raw && typeof raw === "object" && "doc" in raw ? raw.doc : raw);
    const live = <T extends { deleted?: boolean }>(list: T[]) => list.filter((x) => !x.deleted).length;
    const count = live(incoming.sessions) + live(incoming.races) + live(incoming.phases) + live(incoming.camps) + live(incoming.marks);
    if (!count && !incoming.profile.updatedAt) throw new Error("In dieser Datei ist keine Linie-Planung.");
    set({ doc: mergeDocs(state.doc, incoming), welcomed: true });
    schedulePush();
    return count;
  },

  /** the invented season joins what is there: nothing of the person's own is replaced. Not with an account, whose plan it would mix into. */
  startDemo() {
    if (state.account) return;
    const demo = demoDoc(today());
    const doc = mergeDocs(state.doc, demo);
    set({ doc: state.doc.profile.updatedAt > DEMO_STAMP ? { ...doc, profile: state.doc.profile } : doc, ext: demoExt(today()), demo: true, welcomed: true });
  },
  startEmpty() {
    set({ welcomed: true });
  },
  endDemo() {
    set({ demo: false, doc: stripDemo(state.doc), ext: emptyExt() });
  },

  /** throws an Error with a German message */
  async signIn(username: string, password: string) {
    const c = await cloud();
    if (!c) throw new Error("In dieser Vorschau gibt es kein Konto.");
    await c.signIn(username, password);
    await onAccount(await c.account());
  },
  async signOut() {
    const c = await cloud();
    await c?.signOut();
    await onAccount(null);
  },

  /** read the platform's trainings and bring the document in line with the server */
  async refresh() {
    if (!state.account) return;
    set({ sync: "laden" });
    // the two do not depend on each other: the plan is brought in line even when the trainings cannot be read
    let read = true;
    try {
      await loadExt();
    } catch {
      read = false;
    }
    await syncDoc();
    if (!read) set({ sync: "offline" });
    else if (state.sync === "laden") set({ sync: "aktuell", syncAt: Date.now() });
  },
  async refreshIfStale() {
    if (state.account && state.sync !== "laden" && Date.now() - (state.syncAt ?? 0) > 5 * 60_000) await actions.refresh();
  },
  /** ask the server to fetch from the training platform now, then read the result */
  async fetchFromPlatform() {
    const c = await cloud();
    if (!c || !state.account) return;
    set({ sync: "laden", syncMessage: null });
    const r = await c.refreshExt();
    await actions.refresh();
    set({ syncMessage: r.message });
  },
};

// ---------- start ----------

if (typeof window !== "undefined" && !OFFLINE_BUILD) {
  void cloud().then(async (c) => {
    if (!c) {
      set({ accountKnown: true, cloudAvailable: false });
      return;
    }
    c.onAuth((a) => void onAccount(a));
    window.addEventListener("online", () => void actions.refresh());
    try {
      await onAccount(await c.account());
    } catch {
      set({ accountKnown: true });
    }
  });
}
