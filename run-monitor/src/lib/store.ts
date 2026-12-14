// The state of the app and everything that changes it.
// Screens read with useApp() and call the functions below.

import { useSyncExternalStore } from "react";
import { CloudError, type Cloud } from "./cloud";
import { MAX_UPLOAD_BYTES } from "./config";
import { db, keepStorage } from "./db";
import { syncOnce } from "./sync";
import { uid, type Group, type Run, type Session } from "./types";

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "error";
}

export interface State {
  ready: boolean;
  /** all runs on the device; the ones marked as deleted are filtered out by visibleRuns() */
  runs: Run[];
  session: Session | null;
  groups: Group[];
  /** new runs are shared with this group */
  activeGroupId: string | null;
  autoUpload: boolean;
  /** upload or download in progress, 0..1 by run id */
  progress: Record<string, number>;
  syncing: boolean;
  online: boolean;
  syncError: string | null;
  lastAthlete: string;
  toast: Toast | null;
  /** false when the app was built without a cloud */
  hasCloud: boolean;
  /** runs ticked in the list for a comparison; null when nobody is choosing */
  compareSel: string[] | null;
}

let state: State = {
  ready: false,
  runs: [],
  session: null,
  groups: [],
  activeGroupId: null,
  autoUpload: true,
  progress: {},
  syncing: false,
  online: typeof navigator === "undefined" ? true : navigator.onLine,
  syncError: null,
  lastAthlete: "",
  toast: null,
  hasCloud: false,
  compareSel: null,
};

const listeners = new Set<() => void>();
let cloud: Cloud | null = null;

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Read a piece of the state. The selector must return something stored, not a new object. */
export function useApp<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

export const getState = () => state;

const byNewest = (a: Run, b: Run) => b.recordedAt.localeCompare(a.recordedAt);

export const visibleRuns = (runs: Run[]) => runs.filter((r) => !r.deleted).sort(byNewest);

export function canEdit(run: Run, session: Session | null): boolean {
  return run.ownerId == null || run.ownerId === session?.userId;
}

export function ownerName(run: Run, s: Pick<State, "groups" | "session">): string {
  if (run.ownerId == null) return "";
  if (run.ownerId === s.session?.userId) return s.session.name;
  for (const g of s.groups) {
    const m = g.members.find((x) => x.userId === run.ownerId);
    if (m) return m.name;
  }
  return "";
}

export function setCompareSel(sel: string[] | null) {
  set({ compareSel: sel });
}

// ---------- messages ----------

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string, tone: Toast["tone"] = "info") {
  clearTimeout(toastTimer);
  const t = { id: Date.now(), text, tone };
  set({ toast: t });
  toastTimer = setTimeout(() => {
    if (state.toast?.id === t.id) set({ toast: null });
  }, tone === "error" ? 6000 : 3200);
}

const say = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ---------- runs ----------

async function put(run: Run): Promise<void> {
  const i = state.runs.findIndex((r) => r.id === run.id);
  const runs = i < 0 ? [...state.runs, run] : state.runs.map((r) => (r.id === run.id ? run : r));
  set({ runs });
  await db.putRun(run);
}

async function drop(id: string): Promise<void> {
  set({ runs: state.runs.filter((r) => r.id !== id) });
  await db.deleteRun(id);
  await db.deleteVideo(id);
}

export interface NewRun {
  athlete: string;
  recordedAt: string;
  durationMs: number;
  startMs: number | null;
  finishMs: number | null;
  marks: Run["marks"];
  mime: string;
  thumb: string | null;
}

/** Stores a fresh film on the device. From here the upload takes care of itself. */
export async function createRun(input: NewRun, blob: Blob): Promise<Run> {
  const run: Run = {
    ...input,
    id: uid(),
    ownerId: state.session?.userId ?? null,
    groupId: state.session ? state.activeGroupId : null,
    note: "",
    sizeBytes: blob.size,
    videoPath: null,
    updatedAt: new Date().toISOString(),
    hasVideo: true,
    dirty: true,
    pushed: false,
    remoteAt: null,
    upload: blob.size > MAX_UPLOAD_BYTES ? "toobig" : "none",
  };
  // the film first: a run without its film would be worth nothing
  await db.putVideo(run.id, blob);
  await put(run);
  if (input.athlete && input.athlete !== state.lastAthlete) {
    set({ lastAthlete: input.athlete });
    void db.set("lastAthlete", input.athlete);
  }
  requestSync();
  return run;
}

export async function updateRun(id: string, change: (r: Run) => Run): Promise<void> {
  const run = state.runs.find((r) => r.id === id);
  if (!run) return;
  const next = change(run);
  if (next === run) return;
  await put({ ...next, dirty: true, updatedAt: new Date().toISOString() });
  requestSync();
}

export async function removeRun(id: string): Promise<void> {
  const run = state.runs.find((r) => r.id === id);
  if (!run) return;
  if (run.pushed || run.upload === "uploading") {
    // the cloud still has it: keep a note until it is gone there too
    await put({ ...run, deleted: true, dirty: true, hasVideo: false });
    await db.deleteVideo(id);
    requestSync();
  } else {
    await drop(id);
  }
}

/** Ask for the upload of one film (when automatic upload is off, or after an error). */
export async function queueUpload(id: string): Promise<void> {
  const run = state.runs.find((r) => r.id === id);
  if (!run || !run.hasVideo || run.videoPath) return;
  await put({ ...run, upload: "queued" });
  requestSync();
}

/** Free the space on this device; the film stays in the cloud. */
export async function forgetLocalVideo(id: string): Promise<void> {
  const run = state.runs.find((r) => r.id === id);
  if (!run || !run.videoPath) return;
  await db.deleteVideo(id);
  await put({ ...run, hasVideo: false });
}

function setProgress(id: string, fraction: number | null) {
  const progress = { ...state.progress };
  if (fraction == null) delete progress[id];
  else progress[id] = fraction;
  set({ progress });
}

/** Fetch a film from the cloud onto this device. */
export async function downloadVideo(id: string): Promise<Blob | null> {
  const run = state.runs.find((r) => r.id === id);
  if (!run) return null;
  if (run.hasVideo) return (await db.getVideo(id)) ?? null;
  if (!run.videoPath || !cloud) return null;
  if (id in state.progress) return null;
  setProgress(id, 0);
  try {
    const url = await cloud.videoUrl(run.videoPath);
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new CloudError("Das Video lässt sich nicht laden.", true);
    const total = Number(res.headers.get("content-length")) || run.sizeBytes || 0;
    const reader = res.body.getReader();
    const parts: BlobPart[] = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.byteLength;
      if (total) setProgress(id, Math.min(0.99, got / total));
    }
    const blob = new Blob(parts, { type: run.mime || "video/mp4" });
    await db.putVideo(id, blob);
    const now = state.runs.find((r) => r.id === id);
    if (now) await put({ ...now, hasVideo: true });
    return blob;
  } catch (e) {
    toast(e instanceof CloudError ? e.message : "Das Video lässt sich nicht laden.", "error");
    return null;
  } finally {
    setProgress(id, null);
  }
}

export interface VideoSource {
  url: string;
  /** call when the player is gone */
  release(): void;
}

/** Something a <video> can play: the file on the device, else a link into the cloud. */
export async function videoSource(run: Run): Promise<VideoSource | null> {
  if (run.hasVideo) {
    const blob = await db.getVideo(run.id);
    if (blob) {
      const url = URL.createObjectURL(blob);
      return { url, release: () => URL.revokeObjectURL(url) };
    }
  }
  if (run.videoPath && cloud && state.session) {
    try {
      return { url: await cloud.videoUrl(run.videoPath), release: () => undefined };
    } catch {
      return null;
    }
  }
  return null;
}

export const localVideo = (id: string) => db.getVideo(id);

// ---------- sync ----------

let running = false;
let again = false;
let debounce: ReturnType<typeof setTimeout> | undefined;

export function requestSync(delay = 400) {
  if (!cloud || !state.session) return;
  clearTimeout(debounce);
  debounce = setTimeout(() => void syncNow(), delay);
}

export async function syncNow(): Promise<void> {
  if (!cloud || !state.session) return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  set({ syncing: true });
  try {
    const me = state.session;
    await refreshGroups().catch(() => undefined);
    const report = await syncOnce({
      cloud,
      me,
      groupIds: new Set(state.groups.map((g) => g.id)),
      runs: () => state.runs,
      put,
      drop,
      video: (id) => db.getVideo(id),
      autoUpload: state.autoUpload,
      maxUploadBytes: MAX_UPLOAD_BYTES,
      progress: setProgress,
    });
    set({ syncError: report.error });
  } catch (e) {
    set({ syncError: say(e) });
  } finally {
    running = false;
    set({ syncing: false });
    if (again) {
      again = false;
      requestSync(200);
    }
  }
}

// ---------- account ----------

async function enter(session: Session) {
  set({ session });
  await db.set("session", session);
  await refreshGroups().catch(() => undefined);
  requestSync(0);
}

export async function signUp(username: string, password: string, name: string): Promise<void> {
  if (!cloud) throw new CloudError("Diese App ist ohne Cloud gebaut.");
  await enter(await cloud.signUp(username, password, name));
}

export async function signIn(username: string, password: string): Promise<void> {
  if (!cloud) throw new CloudError("Diese App ist ohne Cloud gebaut.");
  await enter(await cloud.signIn(username, password));
}

async function leaveAccount() {
  // what only points into the cloud goes; films that lie on this device stay
  for (const r of state.runs) if (r.pushed && !r.hasVideo) await drop(r.id);
  set({ session: null, groups: [], activeGroupId: null, syncError: null, progress: {} });
  await db.del("session");
  await db.del("groups");
  await db.del("activeGroupId");
}

export async function signOut(): Promise<void> {
  await cloud?.signOut();
  await leaveAccount();
}

export async function rename(name: string): Promise<void> {
  if (!cloud || !state.session) return;
  await cloud.rename(name);
  const session = { ...state.session, name: name.trim() };
  set({ session });
  await db.set("session", session);
  await refreshGroups().catch(() => undefined);
}

export async function deleteAccount(): Promise<void> {
  if (!cloud || !state.session) return;
  const me = state.session.userId;
  await cloud.deleteAccount();
  // nothing of this account is in the cloud any more
  for (const r of state.runs) {
    if (r.ownerId !== me) continue;
    if (r.hasVideo && !r.deleted)
      await put({ ...r, ownerId: null, groupId: null, pushed: false, remoteAt: null, videoPath: null, dirty: true, upload: "none" });
    else await drop(r.id);
  }
  await leaveAccount();
}

// ---------- groups ----------

export async function refreshGroups(): Promise<void> {
  if (!cloud || !state.session) return;
  const groups = await cloud.listGroups();
  const active = groups.some((g) => g.id === state.activeGroupId) ? state.activeGroupId : (groups[0]?.id ?? null);
  set({ groups, activeGroupId: active });
  await db.set("groups", groups);
  await db.set("activeGroupId", active);
}

async function entered(group: Group) {
  await refreshGroups().catch(() => undefined);
  await setActiveGroup(group.id);
  requestSync(0);
}

export async function createGroup(name: string): Promise<Group> {
  if (!cloud) throw new CloudError("Diese App ist ohne Cloud gebaut.");
  const g = await cloud.createGroup(name);
  await entered(g);
  return g;
}

export async function joinGroup(code: string): Promise<Group> {
  if (!cloud) throw new CloudError("Diese App ist ohne Cloud gebaut.");
  const g = await cloud.joinGroup(code);
  await entered(g);
  return g;
}

export async function leaveGroup(groupId: string): Promise<void> {
  if (!cloud) return;
  await cloud.leaveGroup(groupId);
  await refreshGroups().catch(() => undefined);
  requestSync(0);
}

export async function removeMember(groupId: string, userId: string): Promise<void> {
  if (!cloud) return;
  await cloud.removeMember(groupId, userId);
  await refreshGroups().catch(() => undefined);
  requestSync(0);
}

export async function setActiveGroup(id: string | null): Promise<void> {
  set({ activeGroupId: id });
  await db.set("activeGroupId", id);
}

export async function setAutoUpload(on: boolean): Promise<void> {
  set({ autoUpload: on });
  await db.set("autoUpload", on);
  if (on) requestSync(0);
}

/** Share a run with a group, or take it back (null). */
export function shareRun(id: string, groupId: string | null): Promise<void> {
  return updateRun(id, (r) => (r.groupId === groupId ? r : { ...r, groupId }));
}

// ---------- start ----------

let started = false;

export async function init(theCloud: Cloud | null): Promise<void> {
  if (started) return;
  started = true;
  cloud = theCloud;
  set({ hasCloud: !!cloud });
  try {
    const [runs, session, groups, activeGroupId, autoUpload, lastAthlete] = await Promise.all([
      db.allRuns(),
      db.get<Session>("session"),
      db.get<Group[]>("groups"),
      db.get<string | null>("activeGroupId"),
      db.get<boolean>("autoUpload"),
      db.get<string>("lastAthlete"),
    ]);
    set({
      // an upload that was cut off by closing the app starts over
      runs: runs.map((r) => (r.upload === "uploading" ? { ...r, upload: "none" as const } : r)),
      session: cloud ? (session ?? null) : null,
      groups: groups ?? [],
      activeGroupId: activeGroupId ?? null,
      autoUpload: autoUpload ?? true,
      lastAthlete: lastAthlete ?? "",
      ready: true,
    });
  } catch (e) {
    set({ ready: true });
    toast(`Der Speicher dieses Geräts lässt sich nicht öffnen: ${say(e)}`, "error");
  }
  void keepStorage();

  window.addEventListener("online", () => {
    set({ online: true });
    requestSync(0);
  });
  window.addEventListener("offline", () => set({ online: false }));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") requestSync(0);
  });
  setInterval(() => {
    if (document.visibilityState === "visible" && navigator.onLine) requestSync(0);
  }, 45_000);

  if (!cloud) return;
  cloud.onSessionChange((s) => {
    if (!s && state.session) void leaveAccount();
    else if (s && state.session && s.userId === state.session.userId) set({ session: s });
  });
  try {
    // the stored sign-in is shown at once; here it is checked against the cloud
    const s = await cloud.session();
    if (s) await enter(s);
    else if (state.session) await leaveAccount();
  } catch {
    /* offline: carry on with what the device knows */
  }
}
