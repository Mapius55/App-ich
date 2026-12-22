// When Linie runs inside a host that can reload the page under the person (a published preview that
// gets a new version), the host offers `claude.hot`: the page hands it a snapshot of what would be
// lost (the open area, the open sheet, what is typed into it) and gets it back after the reload.
// Everywhere else this file does nothing. Saved entries are not part of it: they live in the store.

interface Hot {
  snapshot?(read: () => unknown): void;
  ready?(start: (data: unknown) => void): void;
  data?: unknown;
}

interface Kept {
  tab?: string;
  sheet?: unknown;
  drafts?: Record<string, unknown>;
}

const hot: Hot | undefined = (globalThis as { claude?: { hot?: Hot } }).claude?.hot;
let restored: Kept = {};
const drafts: Record<string, unknown> = {};
let frame: () => { tab?: string; sheet?: unknown } = () => ({});

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Start the app once the host has handed back what it kept (at once where there is no host). */
export function boot(start: () => void) {
  const begin = (data: unknown) => {
    if (isRecord(data)) restored = { tab: typeof data.tab === "string" ? data.tab : undefined, sheet: data.sheet, drafts: isRecord(data.drafts) ? data.drafts : undefined };
    try {
      hot?.snapshot?.(() => ({ ...frame(), drafts: { ...drafts } }));
    } catch {
      // no snapshots: a reload starts fresh
    }
    start();
  };
  if (hot?.ready) hot.ready(begin);
  else begin(hot?.data ?? {});
}

/** the app tells where it is, for the snapshot */
export const describeFrame = (read: typeof frame) => {
  frame = read;
};
export const restoredFrame = (): { tab?: string; sheet?: unknown } => ({ tab: restored.tab, sheet: restored.sheet });

/** a form's values as they were before the reload, once; else what `fresh` makes */
export function draftFor<T extends object>(key: string, fresh: () => T): T {
  const kept = restored.drafts?.[key];
  if (restored.drafts) delete restored.drafts[key];
  const base = fresh();
  return isRecord(kept) ? { ...base, ...(kept as Partial<T>) } : base;
}
export const keepDraft = (key: string, value: unknown) => {
  drafts[key] = value;
};
export const dropDraft = (key: string) => {
  delete drafts[key];
};
