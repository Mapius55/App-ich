// Linie: the account and the server. The same Supabase project and the same stored login as Bucket List
// (storage key "ich.auth"): who is logged in there on this device is logged in here, and the other way round.
// - the document (season plan, races, own trainings) is mirrored in public.sport_state, one row per person;
// - what the training platform knows (completed trainings, the coach's plan, recovery) is read from the
//   tables the existing sync fills; nothing here writes to them.
// No React, and nothing runs when this module is loaded: the store imports it on demand (createCloud()).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../../lib/config";
import { normaliseUsername, USERNAME_RE } from "../../lib/types";
import { addDays, isDay } from "./dates";
import { mapDoneRow, mapPlannedRow, mapRecoveryRow } from "./extMap";
import { sanitizeDoc } from "./merge";
import { emptyExt, type Day, type ExtData, type ExtDone, type ExtPlanned, type ExtRecovery, type SportDoc } from "./types";

export interface CloudAccount {
  userId: string;
  username: string | null;
}

/** Why refreshExt answered as it did (for the screen to decide whether its message is worth showing). */
export type RefreshReason = "done" | "recent" | "running" | "throttled" | "error" | "not_connected" | "signed_out" | "offline" | "unreachable";

export interface Cloud {
  account(): Promise<CloudAccount | null>;
  /** Tells every change of who is logged in (and once, shortly after subscribing, who is now). Returns the unsubscribe. */
  onAuth(cb: (a: CloudAccount | null) => void): () => void;
  /** throws an Error with a short German message the UI can show */
  signIn(username: string, password: string): Promise<void>;
  /** Signs out on this device (Bucket List on this device too: it is the same login). */
  signOut(): Promise<void>;
  /** read-only data from the training platform, from `since` (a Day) on; missing tables / no rows → empty lists, never throws for those; throws only when offline/unreachable: Error("offline") */
  fetchExt(since: Day): Promise<ExtData>;
  /** asks the server to fetch from the training platform now; never throws: { ok, message } with a short German message for the UI (null when there is nothing to say) */
  refreshExt(): Promise<{ ok: boolean; message: string | null; reason?: RefreshReason }>;
  /**
   * the stored document; null = none stored yet; "unavailable" = no storage for this account (the table is
   * missing: migration not deployed yet) or not logged in. No answer from the server (no network): throws
   * Error("offline"), like fetchExt.
   */
  pullDoc(): Promise<SportDoc | null | "unavailable">;
  /** stores the document (sanitised); "unavailable" and Error("offline") as for pullDoc */
  pushDoc(doc: SportDoc): Promise<"ok" | "unavailable">;
}

/** Where the Supabase client keeps the login; Bucket List uses the same key (src/lib/supabaseBackend.ts). */
const AUTH_STORAGE_KEY = "ich.auth";
/** PostgREST hands out at most this many rows per request (max_rows on Supabase). */
const PAGE = 1000;
/** A sync asks the training platform a dozen times and its quota is per hour: at most one a minute from here. */
const REFRESH_GAP_MS = 60_000;
// A request on a bad connection can hang for minutes; the store waits for it. After this long it counts as
// no answer (a read is tried again by the client in between, a write is not).
const READ_TIMEOUT_MS = 20_000;
const WRITE_TIMEOUT_MS = 45_000;
/** The server's own sync may take a minute (it waits when the platform asks for a pause). */
const SYNC_TIMEOUT_MS = 90_000;

const OFFLINE_MESSAGE = "Keine Verbindung. Versuch es später nochmal.";
const UNREACHABLE_MESSAGE = "Nolio ist gerade nicht erreichbar. Versuch es später nochmal.";

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);

// ---------- login ----------

// The same mapping as in src/lib/supabaseBackend.ts (toEmail, not exported there; tests/sport-cloud.test.ts
// checks that both send the same address): people log in with a plain username, Supabase Auth wants an
// e-mail address, so each username maps to an address on a reserved domain. No mail is ever sent there.
const toEmail = (username: string) => `${normaliseUsername(username)}@${import.meta.env.VITE_USERNAME_EMAIL_DOMAIN || "nutzer.app-ich.example"}`;

const NETWORK_RE = /failed to fetch|fetch failed|networkerror|network request failed|load failed|network connection|internet/i;

interface ErrorLike {
  name?: unknown;
  message?: unknown;
  code?: unknown;
}
/** A request that got no answer (no network, a gateway in between): the login itself may be fine. */
function noAnswer(e: unknown): boolean {
  const err = (e ?? {}) as ErrorLike;
  if (err.name === "AuthRetryableFetchError" || err.name === "FunctionsFetchError" || err.name === "AbortError" || err.name === "TimeoutError") return true;
  return typeof err.message === "string" && NETWORK_RE.test(err.message);
}

/** The request was ended by its own time limit (the functions client hands the reason on as `context`). */
function gaveUp(e: unknown): boolean {
  const cause = (e as { context?: ErrorLike } | null)?.context;
  return cause?.name === "AbortError" || cause?.name === "TimeoutError";
}

/** The login messages of Bucket List (friendlyAuthError in supabaseBackend.ts), always in German. */
function authMessage(e: unknown): string {
  if (noAnswer(e)) return OFFLINE_MESSAGE;
  const m = String((e as ErrorLike | null)?.message ?? "").toLowerCase();
  if (m.includes("invalid login")) return "Benutzername oder Passwort stimmt nicht.";
  if (m.includes("rate limit")) return "Zu viele Versuche. Bitte warte kurz.";
  if (m.includes("email not confirmed")) return "In Supabase ist die E-Mail-Bestätigung noch eingeschaltet (siehe Anleitung im README).";
  return "Die Anmeldung hat gerade nicht geklappt. Versuch es später nochmal.";
}

function toAccount(user: unknown): CloudAccount | null {
  if (!isRec(user) || typeof user.id !== "string" || !user.id) return null;
  const meta = isRec(user.user_metadata) ? user.user_metadata : {};
  return { userId: user.id, username: typeof meta.username === "string" && meta.username ? meta.username : null };
}

/**
 * Who the stored login belongs to, read straight from the device. Only for the moment the client cannot
 * say: with an expired token and no network it answers "nobody" although the login is still there.
 */
function storedAccount(): CloudAccount | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const session: unknown = raw ? JSON.parse(raw) : null;
    return isRec(session) ? toAccount(session.user) : null;
  } catch {
    return null;
  }
}

/** The browser says there is no network (it only ever says so when it is sure). */
const browserOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/** Gives a query its time limit (where the browser can: AbortSignal.timeout). */
function timed<Q extends { abortSignal(signal: AbortSignal): Q }>(query: Q, ms: number): Q {
  return typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? query.abortSignal(AbortSignal.timeout(ms)) : query;
}

// ---------- reading tables ----------

interface Reply {
  data: unknown;
  error: ErrorLike | null;
  count?: number | null;
  status?: number;
}

/** No answer from the database: no network (the client reports status 0) or a server/gateway error. */
function unreachable(error: ErrorLike, status: number | undefined): boolean {
  if (status === 0 || (typeof status === "number" && status >= 500)) return true;
  return !error.code && noAnswer(error);
}

/**
 * All rows of a query in a stable order, page by page. A table, column or right that is not there (the
 * migration is not deployed, the service is not set up) gives no rows; no answer throws Error("offline").
 * An error on a later page (the table got shorter while it was read: the server refuses the range) ends
 * the reading with the rows that came so far.
 */
async function readAll(page: (from: number, to: number, first: boolean) => PromiseLike<Reply>): Promise<unknown[]> {
  const rows: unknown[] = [];
  let total: number | null = null;
  for (;;) {
    let reply: Reply;
    try {
      reply = await page(rows.length, rows.length + PAGE - 1, rows.length === 0);
    } catch (e) {
      if (noAnswer(e)) throw new Error("offline");
      return rows;
    }
    if (reply.error) {
      if (unreachable(reply.error, reply.status)) throw new Error("offline");
      return rows;
    }
    const batch = Array.isArray(reply.data) ? reply.data : [];
    if (!rows.length) total = typeof reply.count === "number" ? reply.count : null;
    rows.push(...batch);
    // a server with a smaller max_rows sends shorter pages; the count says when it is complete
    const complete = total === null ? batch.length < PAGE : rows.length >= total;
    if (!batch.length || complete) return rows;
  }
}

/** A single value of the person's own row; null when there is none or the table is not there. */
async function readOne(query: () => PromiseLike<Reply>): Promise<Rec | null> {
  let reply: Reply;
  try {
    reply = await query();
  } catch (e) {
    if (noAnswer(e)) throw new Error("offline");
    return null;
  }
  if (reply.error) {
    if (unreachable(reply.error, reply.status)) throw new Error("offline");
    return null;
  }
  return isRec(reply.data) ? reply.data : null;
}

// typed as plain strings: the client would otherwise work out a row type from the text, which nothing here uses
const DONE_COLUMNS: string = "id, kind, day, started_at, sport_name, minutes, distance_km, load, rpe, feeling, source, device_name, restricted, raw_name, planned_id";
const PLANNED_COLUMNS: string = "external_id, title, kind, starts_at, ends_at, all_day, notes, location";
const RECOVERY_COLUMNS: string = "day, recovery_score, hrv_ms, resting_hr, sleep_minutes, day_strain";
const counted = (first: boolean) => (first ? { count: "exact" as const } : undefined);
/** order of two texts by code unit (ISO days and times sort by it), nothing before something */
const order = (a: string | null, b: string | null) => ((a ?? "") < (b ?? "") ? -1 : (a ?? "") > (b ?? "") ? 1 : 0);

/**
 * The answer of a write or a single read on public.sport_state: an error that is no answer (no network,
 * the server is down) throws Error("offline"); any other error means there is no storage for this account
 * (the table is not there yet: 42P01 / PGRST205, or no right on it) and gives true.
 */
function noStorage(error: ErrorLike | null, status: number | undefined): boolean {
  if (!error) return false;
  if (unreachable(error, status)) throw new Error("offline");
  return true;
}

// ---------- the cloud ----------

type Refreshed = { ok: boolean; message: string | null; reason: RefreshReason };

function supabaseCloud(sb: SupabaseClient): Cloud {
  let refreshing: Promise<Refreshed> | null = null;
  /** the last time the server really went to the training platform, and what came of it */
  let lastRun: { at: number; result: Refreshed } | null = null;

  async function account(): Promise<CloudAccount | null> {
    try {
      const { data, error } = await sb.auth.getSession();
      if (data.session) return toAccount(data.session.user);
      return error && noAnswer(error) ? storedAccount() : null;
    } catch (e) {
      return noAnswer(e) ? storedAccount() : null;
    }
  }

  async function refresh(): Promise<Refreshed> {
    const offline: Refreshed = { ok: false, message: OFFLINE_MESSAGE, reason: "offline" };
    const unreachableNow: Refreshed = { ok: false, message: UNREACHABLE_MESSAGE, reason: "unreachable" };
    try {
      if (!(await account())) return { ok: false, message: "Melde dich an, um deine Trainings zu holen.", reason: "signed_out" };
      if (browserOffline()) return offline;
      if (lastRun && Date.now() - lastRun.at < REFRESH_GAP_MS) {
        return lastRun.result.ok ? { ok: true, message: "Gerade eben geholt.", reason: "recent" } : lastRun.result;
      }
      // POST with her login = "sync now" (supabase/functions/nolio)
      const { data, error } = await sb.functions.invoke("nolio", { body: { action: "sync" }, timeout: SYNC_TIMEOUT_MS });
      if (error) return noAnswer(error) && !gaveUp(error) ? offline : unreachableNow;
      let j: unknown = data;
      if (typeof j === "string") {
        try {
          j = JSON.parse(j);
        } catch {
          j = null;
        }
      }
      if (!isRec(j)) return unreachableNow;
      // Nolio belongs to one account (the key holder's): everyone else has nothing to fetch
      if (j.connected !== true) return { ok: false, message: "Mit diesem Konto ist Nolio nicht verbunden.", reason: "not_connected" };
      const said = typeof j.error === "string" && j.error.trim() ? j.error.trim().slice(0, 300) : null;
      // the server did not go to the platform for these two: nothing to remember
      if (j.skipped === "running") return { ok: true, message: "Der Abgleich läuft gerade schon. Gleich ist alles da.", reason: "running" };
      if (j.skipped === "throttled") return { ok: false, message: said ?? "Nolio bittet um eine kurze Pause. Später nochmal.", reason: "throttled" };
      const result: Refreshed =
        j.ok === true ? { ok: true, message: null, reason: "done" } : { ok: false, message: said ?? "Der Abgleich mit Nolio hat nicht geklappt. Versuch es später nochmal.", reason: "error" };
      lastRun = { at: Date.now(), result };
      return result;
    } catch (e) {
      return noAnswer(e) ? offline : unreachableNow;
    }
  }

  return {
    account,

    onAuth(cb) {
      let stopped = false;
      let told: string | undefined;
      let latest = 0;
      const tell = (a: CloudAccount | null) => {
        // token refreshes and a tab coming back report the same login again: only a change is told
        const key = a ? `${a.userId}\n${a.username ?? ""}` : "";
        if (stopped || key === told) return;
        told = key;
        cb(a);
      };
      const { data } = sb.auth.onAuthStateChange((event, session) => {
        // Later, not inside the client's own callback: there a further call to the client (the store
        // pulls the document as soon as it hears of a login) would wait for itself.
        const mine = ++latest;
        setTimeout(() => {
          if (mine !== latest) return; // a newer event is on its way
          if (session) tell(toAccount(session.user));
          else if (event === "SIGNED_OUT") tell(null);
          // "no session" without a network: ask the device (see storedAccount)
          else void account().then((a) => mine === latest && tell(a));
        }, 0);
      });
      return () => {
        stopped = true;
        data.subscription.unsubscribe();
      };
    },

    async signIn(username, password) {
      const u = normaliseUsername(username);
      if (!u || !password) throw new Error("Bitte Benutzername und Passwort eingeben.");
      // a name no account can have: no need to ask the server
      if (!USERNAME_RE.test(u)) throw new Error("Benutzername oder Passwort stimmt nicht.");
      let error: unknown;
      try {
        ({ error } = await sb.auth.signInWithPassword({ email: toEmail(u), password }));
      } catch (e) {
        error = e;
      }
      if (error) throw new Error(authMessage(error));
    },

    async signOut() {
      // "local": this device only. Her other devices stay logged in (the client's default would end every
      // session of the account), and it works without a network.
      try {
        await sb.auth.signOut({ scope: "local" });
      } catch {
        // the login is gone from this device either way
      }
    },

    async fetchExt(since) {
      const from: Day = isDay(since) ? since : "1970-01-01";
      const me = await account();
      if (!me) return { ...emptyExt(), fetchedAt: Date.now() };
      if (browserOffline()) throw new Error("offline");
      const uid = me.userId;
      // An all-day entry starts at local midnight, which in UTC is still the evening before: read one day
      // more and keep what falls on `from` or later.
      const plannedFrom = `${addDays(from, -1)}T00:00:00Z`;
      const [doneRows, plannedRows, recoveryRows, sync] = await Promise.all([
        readAll((a, b, first) =>
          timed(sb.from("nolio_trainings").select(DONE_COLUMNS, counted(first)).eq("user_id", uid).gte("day", from).order("day", { ascending: true }).order("id", { ascending: true }).range(a, b), READ_TIMEOUT_MS),
        ),
        readAll((a, b, first) =>
          timed(
            sb.from("events").select(PLANNED_COLUMNS, counted(first)).eq("user_id", uid).eq("source", "nolio").gte("starts_at", plannedFrom).order("starts_at", { ascending: true }).order("id", { ascending: true }).range(a, b),
            READ_TIMEOUT_MS,
          ),
        ),
        readAll((a, b, first) => timed(sb.from("whoop_days").select(RECOVERY_COLUMNS, counted(first)).eq("user_id", uid).gte("day", from).order("day", { ascending: true }).range(a, b), READ_TIMEOUT_MS)),
        readOne(() => timed(sb.from("nolio_sync").select("last_sync_at").eq("user_id", uid), READ_TIMEOUT_MS).maybeSingle()),
      ]);
      const done = doneRows.map(mapDoneRow).filter((r): r is ExtDone => r !== null);
      const planned = new Map<string, ExtPlanned>();
      for (const row of plannedRows) {
        const p = mapPlannedRow(row);
        if (p && p.day >= from) planned.set(p.id, p);
      }
      const recovery = recoveryRows.map(mapRecoveryRow).filter((r): r is ExtRecovery => r !== null);
      return {
        done: done.sort((a, b) => order(a.day, b.day) || order(a.startedAt, b.startedAt) || order(a.id, b.id)),
        planned: [...planned.values()].sort((a, b) => order(a.day, b.day) || order(a.time, b.time) || order(a.id, b.id)),
        recovery: recovery.sort((a, b) => order(a.day, b.day)),
        fetchedAt: Date.now(),
        lastSyncAt: typeof sync?.last_sync_at === "string" ? sync.last_sync_at : null,
      };
    },

    refreshExt() {
      // two taps are one request
      refreshing ??= refresh().finally(() => {
        refreshing = null;
      });
      return refreshing;
    },

    async pullDoc() {
      const me = await account();
      if (!me) return "unavailable";
      if (browserOffline()) throw new Error("offline");
      let reply: Reply;
      try {
        reply = await timed(sb.from("sport_state").select("doc").eq("user_id", me.userId), READ_TIMEOUT_MS).maybeSingle();
      } catch (e) {
        if (noAnswer(e)) throw new Error("offline");
        return "unavailable";
      }
      if (noStorage(reply.error, reply.status)) return "unavailable";
      return isRec(reply.data) ? sanitizeDoc(reply.data.doc) : null;
    },

    async pushDoc(doc) {
      const me = await account();
      if (!me) return "unavailable";
      if (browserOffline()) throw new Error("offline");
      let reply: Omit<Reply, "data">;
      try {
        reply = await timed(sb.from("sport_state").upsert({ user_id: me.userId, doc: sanitizeDoc(doc) }, { onConflict: "user_id" }), WRITE_TIMEOUT_MS);
      } catch (e) {
        if (noAnswer(e)) throw new Error("offline");
        return "unavailable";
      }
      return noStorage(reply.error, reply.status) ? "unavailable" : "ok";
    },
  };
}

/** For a build that must never touch the real project (VITE_FORCE_DEMO=1, as in Bucket List): no account, no server. */
function noCloud(): Cloud {
  return {
    account: async () => null,
    onAuth(cb) {
      const t = setTimeout(() => cb(null), 0);
      return () => clearTimeout(t);
    },
    signIn: async () => {
      throw new Error("In dieser Vorschau gibt es kein Konto.");
    },
    signOut: async () => {},
    fetchExt: async () => ({ ...emptyExt(), fetchedAt: Date.now() }),
    refreshExt: async () => ({ ok: false, message: null, reason: "not_connected" }),
    pullDoc: async () => "unavailable",
    pushDoc: async () => "unavailable",
  };
}

let shared: Cloud | undefined;

/**
 * The cloud of this page. Without an argument: one client for the whole page (two clients on the same
 * stored login would get in each other's way), created like Bucket List creates its own (src/lib/backend.ts
 * and supabaseBackend.ts): the public connection details, overridden by VITE_SUPABASE_URL /
 * VITE_SUPABASE_ANON_KEY at build time. `client`: a client to use instead (tests).
 */
export function createCloud(client?: SupabaseClient): Cloud {
  if (client) return supabaseCloud(client);
  if (shared) return shared;
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || SUPABASE_URL;
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || SUPABASE_ANON_KEY;
  if (!url || !key || import.meta.env.VITE_FORCE_DEMO === "1") return (shared = noCloud());
  // persistSession keeps people logged in; the storage key is Bucket List's, so the login is shared
  return (shared = supabaseCloud(createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH_STORAGE_KEY } })));
}
