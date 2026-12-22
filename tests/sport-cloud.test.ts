// Linie's cloud against a hand-rolled Supabase client: who is logged in, reading the training platform's
// tables page by page, the stored document, "fetch now", and what happens when a table is not there yet
// or there is no network. Nothing here reaches a server.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createCloud } from "../src/sport/lib/cloud";
import { emptyDoc, type SportDoc } from "../src/sport/lib/types";
import { SupabaseBackend } from "../src/lib/supabaseBackend";

// ---------- a Supabase client that is none ----------

type Row = Record<string, unknown>;
interface FakeTable {
  rows?: Row[];
  /** the server's max_rows (PostgREST's page cap) */
  maxRows?: number;
  /** every request fails like this */
  error?: { code: string; message: string; status: number };
  /** no answer at all: what the real client reports when fetch rejects */
  network?: boolean;
}
interface Call {
  table: string;
  op: "select" | "upsert";
  columns?: string;
  filters: [op: "eq" | "gte", column: string, value: unknown][];
  order: string[];
  range: [number, number] | null;
  counted: boolean;
  single: boolean;
  /** the request carries a time limit */
  limited?: boolean;
  body?: unknown;
  options?: unknown;
}
type AuthListener = (event: string, session: { user: unknown } | null) => void;

const USER = { id: "u1", user_metadata: { username: "zora" } };
const compare = (a: unknown, b: unknown) => {
  const [x, y] = typeof a === "string" && typeof b === "string" && /T\d\d:/.test(a) && /T\d\d:/.test(b) ? [Date.parse(a), Date.parse(b)] : [a as string, b as string];
  return x < y ? -1 : x > y ? 1 : 0;
};

function fake(
  opts: {
    user?: typeof USER | { id: string; user_metadata?: unknown } | null;
    sessionError?: unknown;
    tables?: Record<string, FakeTable>;
    invoke?: () => Promise<{ data: unknown; error: unknown }> | never;
    /** runs after every table request (to change the tables between two pages) */
    after?: (call: Call) => void;
  } = {},
) {
  let user = opts.user === undefined ? USER : opts.user;
  const tables = opts.tables ?? {};
  const calls: Call[] = [];
  const listeners = new Set<AuthListener>();
  const signIns: { email: string; password: string }[] = [];
  const invoked: { name: string; options: unknown }[] = [];

  const from = (table: string) => {
    const call: Call = { table, op: "select", filters: [], order: [], range: null, counted: false, single: false };
    const run = async () => {
      const reply = await answer();
      opts.after?.(call);
      return reply;
    };
    const answer = async () => {
      calls.push(call);
      const t = tables[table];
      const fail = (error: Row, status: number) => ({ data: null, error, count: null, status });
      if (!t) return fail({ code: "PGRST205", message: `Could not find the table 'public.${table}' in the schema cache`, details: null, hint: null }, 404);
      if (t.network) return fail({ message: "TypeError: Failed to fetch", details: "", hint: "", code: "" }, 0);
      if (t.error) return fail({ code: t.error.code, message: t.error.message, details: null, hint: null }, t.error.status);
      if (call.op === "upsert") {
        const body = call.body as Row;
        t.rows = [...(t.rows ?? []).filter((r) => r.user_id !== body.user_id), JSON.parse(JSON.stringify(body)) as Row];
        return { data: null, error: null, count: null, status: 201 };
      }
      let rows = (t.rows ?? []).filter((r) => call.filters.every(([op, col, v]) => (op === "eq" ? r[col] === v : compare(r[col], v) >= 0)));
      rows = [...rows].sort((a, b) => call.order.reduce((d, col) => d || compare(a[col], b[col]), 0));
      const total = rows.length;
      if (call.single) return { data: rows[0] ?? null, error: null, count: null, status: 200 };
      // PostgREST refuses a range that starts behind the last row
      if (call.range && call.range[0] > 0 && call.range[0] >= total) return fail({ code: "PGRST103", message: "Requested range not satisfiable", details: null, hint: null }, 416);
      if (call.range) rows = rows.slice(call.range[0], Math.min(call.range[1] + 1, call.range[0] + (t.maxRows ?? 1000)));
      return { data: rows, error: null, count: call.counted ? total : null, status: 200 };
    };
    const builder = {
      select(columns?: string, o?: { count?: string }) {
        call.columns = columns;
        call.counted = o?.count === "exact";
        return builder;
      },
      upsert(body: unknown, o?: unknown) {
        call.op = "upsert";
        call.body = body;
        call.options = o;
        return builder;
      },
      eq(column: string, value: unknown) {
        call.filters.push(["eq", column, value]);
        return builder;
      },
      gte(column: string, value: unknown) {
        call.filters.push(["gte", column, value]);
        return builder;
      },
      order(column: string) {
        call.order.push(column);
        return builder;
      },
      range(a: number, b: number) {
        call.range = [a, b];
        return builder;
      },
      maybeSingle() {
        call.single = true;
        return builder;
      },
      abortSignal(signal: AbortSignal) {
        call.limited = signal instanceof AbortSignal;
        return builder;
      },
      then<A, B>(ok: (v: Awaited<ReturnType<typeof run>>) => A, no?: (e: unknown) => B) {
        return run().then(ok, no);
      },
    };
    return builder;
  };

  const client = {
    auth: {
      getSession: async () => ({ data: { session: user && !opts.sessionError ? { user, access_token: "token" } : null }, error: opts.sessionError ?? null }),
      onAuthStateChange(cb: AuthListener) {
        listeners.add(cb);
        return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
      },
      signInWithPassword: async (c: { email: string; password: string }) => {
        signIns.push(c);
        if (c.password === "offline") return { data: {}, error: { name: "AuthRetryableFetchError", message: "Failed to fetch", status: 0 } };
        if (c.password === "kaputt") throw new Error("something inside the client");
        if (c.password !== "richtig") return { data: {}, error: { name: "AuthApiError", message: "Invalid login credentials", status: 400 } };
        user = { id: "u1", user_metadata: { username: c.email.split("@")[0] } };
        return { data: {}, error: null };
      },
      signOut: vi.fn(async (_o?: { scope?: string }) => {
        user = null;
        return { error: null };
      }),
    },
    from,
    functions: {
      invoke: async (name: string, options: unknown) => {
        invoked.push({ name, options });
        return opts.invoke ? opts.invoke() : { data: { connected: true, ok: true, last_sync_at: "2026-12-22T08:00:00.000Z", counts: { trainings: 3, assigned: 0, planned: 2 } }, error: null };
      },
    },
  };
  const emit = (event: string, u: unknown) => {
    for (const l of listeners) l(event, u ? { user: u } : null);
  };
  return { cloud: createCloud(client as unknown as SupabaseClient), client, calls, signIns, invoked, emit, listeners, tables };
}

const tick = () => new Promise((r) => setTimeout(r, 5));
const MISSING = { code: "42P01", message: 'relation "public.sport_state" does not exist', status: 404 };
const DENIED = { code: "42501", message: "permission denied for table sport_state", status: 403 };
const DOWN = { code: "PGRST002", message: "Could not query the database for the schema cache. Retrying.", status: 503 };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

// ---------- who is logged in ----------

describe("cloud: account", () => {
  it("is the login of the stored session, with the username it was created with", async () => {
    expect(await fake().cloud.account()).toEqual({ userId: "u1", username: "zora" });
    expect(await fake({ user: { id: "u2", user_metadata: { username: 7 } } }).cloud.account()).toEqual({ userId: "u2", username: null });
    expect(await fake({ user: { id: "u3" } }).cloud.account()).toEqual({ userId: "u3", username: null });
    expect(await fake({ user: null }).cloud.account()).toBeNull();
  });

  it("without a network the login on the device still counts (the client cannot renew the token and says nobody)", async () => {
    const noNetwork = { name: "AuthRetryableFetchError", message: "Failed to fetch", status: 0 };
    expect(await fake({ sessionError: noNetwork }).cloud.account()).toBeNull(); // nothing stored on this device
    const store: Record<string, string> = { "ich.auth": JSON.stringify({ access_token: "old", user: { id: "u9", user_metadata: { username: "zora" } } }) };
    vi.stubGlobal("localStorage", { getItem: (k: string) => store[k] ?? null });
    expect(await fake({ sessionError: noNetwork }).cloud.account()).toEqual({ userId: "u9", username: "zora" });
    // any other reason for "no session" is no session
    expect(await fake({ sessionError: { name: "AuthApiError", message: "Invalid Refresh Token", status: 400 } }).cloud.account()).toBeNull();
    expect(await fake({ user: null }).cloud.account()).toBeNull();
    store["ich.auth"] = "{kaputt";
    expect(await fake({ sessionError: noNetwork }).cloud.account()).toBeNull();
  });

  it("onAuth tells who is logged in now and every change, never the same login twice, and stops", async () => {
    const f = fake();
    const heard: unknown[] = [];
    const stop = f.cloud.onAuth((a) => heard.push(a));
    f.emit("INITIAL_SESSION", USER);
    expect(heard).toEqual([]); // told later, never inside the client's own callback
    await tick();
    expect(heard).toEqual([{ userId: "u1", username: "zora" }]);
    f.emit("TOKEN_REFRESHED", USER);
    f.emit("SIGNED_IN", USER); // the tab came back
    await tick();
    expect(heard).toHaveLength(1);
    f.emit("SIGNED_OUT", null);
    await tick();
    f.emit("SIGNED_IN", { id: "u2", user_metadata: { username: "mia" } });
    await tick();
    expect(heard).toEqual([{ userId: "u1", username: "zora" }, null, { userId: "u2", username: "mia" }]);
    stop();
    expect(f.listeners.size).toBe(0);
    f.emit("SIGNED_OUT", null);
    await tick();
    expect(heard).toHaveLength(3);
  });

  it("onAuth: only the last of several events at once is told", async () => {
    const f = fake();
    const heard: unknown[] = [];
    f.cloud.onAuth((a) => heard.push(a));
    f.emit("SIGNED_OUT", null);
    f.emit("SIGNED_IN", USER);
    await tick();
    expect(heard).toEqual([{ userId: "u1", username: "zora" }]);
  });
});

describe("cloud: signIn and signOut", () => {
  it("logs in with the username's internal address", async () => {
    const f = fake({ user: null });
    await f.cloud.signIn("  Zora ", "richtig");
    expect(f.signIns).toEqual([{ email: "zora@nutzer.app-ich.example", password: "richtig" }]);
    expect(await f.cloud.account()).toEqual({ userId: "u1", username: "zora" });
  });

  it("throws short German messages", async () => {
    const f = fake({ user: null });
    await expect(f.cloud.signIn("zora", "falsch")).rejects.toThrow("Benutzername oder Passwort stimmt nicht.");
    await expect(f.cloud.signIn("zora", "offline")).rejects.toThrow("Keine Verbindung. Versuch es später nochmal.");
    await expect(f.cloud.signIn("zora", "kaputt")).rejects.toThrow("Die Anmeldung hat gerade nicht geklappt. Versuch es später nochmal.");
    expect(f.signIns).toHaveLength(3);
    // nothing to ask the server for
    await expect(f.cloud.signIn("", "richtig")).rejects.toThrow("Bitte Benutzername und Passwort eingeben.");
    await expect(f.cloud.signIn("zora", "")).rejects.toThrow("Bitte Benutzername und Passwort eingeben.");
    await expect(f.cloud.signIn("zora@example.org", "richtig")).rejects.toThrow("Benutzername oder Passwort stimmt nicht.");
    await expect(f.cloud.signIn("zo", "richtig")).rejects.toThrow("Benutzername oder Passwort stimmt nicht.");
    expect(f.signIns).toHaveLength(3);
  });

  it("sends the same address as Bucket List for the same username (one account, two apps)", async () => {
    const sent: { url: string; email: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (!url.includes("/auth/v1/token")) return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
        sent.push({ url, email: (JSON.parse(String(init?.body)) as { email?: unknown }).email });
        return new Response(JSON.stringify({ code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }),
    );
    const url = "https://example.supabase.co";
    const linie = createCloud(createClient(url, "anon-key", { auth: { persistSession: false, autoRefreshToken: false } }));
    const bucketList = new SupabaseBackend(url, "anon-key");
    await expect(linie.signIn(" Zora.K ", "geheim-1234")).rejects.toThrow("Benutzername oder Passwort stimmt nicht.");
    await expect(bucketList.signIn(" Zora.K ", "geheim-1234")).rejects.toThrow("Benutzername oder Passwort stimmt nicht.");
    expect(sent).toHaveLength(2);
    expect(sent[0].email).toBe("zora.k@nutzer.app-ich.example");
    expect(sent[1].email).toBe(sent[0].email);
    expect(sent.every((s) => s.url.startsWith(`${url}/auth/v1/token`))).toBe(true);
  });

  it("signs out on this device only, and never throws", async () => {
    const f = fake();
    await f.cloud.signOut();
    expect(f.client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(await f.cloud.account()).toBeNull();
    f.client.auth.signOut.mockRejectedValueOnce(new Error("kaputt"));
    await expect(f.cloud.signOut()).resolves.toBeUndefined();
  });
});

// ---------- the training platform's tables ----------

const doneRow = (i: number, over: Row = {}): Row => ({
  user_id: "u1",
  id: `trn_${String(i).padStart(5, "0")}`,
  kind: "training",
  day: `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`,
  started_at: null,
  sport_name: "Canoë-kayak",
  minutes: 60 + (i % 30),
  distance_km: "8.500",
  load: "55.0",
  rpe: 6,
  feeling: 4,
  source: "polar",
  device_name: null,
  restricted: false,
  raw_name: `Einheit ${i}`,
  planned_id: null,
  ...over,
});
const plannedRow = (id: string, startsAt: string, over: Row = {}): Row => ({ user_id: "u1", id: `ev-${id}`, external_id: id, source: "nolio", title: `Plan ${id}`, kind: "block", starts_at: startsAt, ends_at: null, all_day: true, notes: null, location: null, ...over });

describe("cloud: fetchExt", () => {
  it("reads her trainings, the plan, recovery and the time of the last sync", async () => {
    const f = fake({
      tables: {
        nolio_trainings: {
          rows: [
            doneRow(1, { id: "trn_b", day: "2026-12-20", started_at: "2026-12-20T15:00:00+00:00" }),
            doneRow(2, { id: "trn_a", day: "2026-12-20", started_at: "2026-12-20T08:30:00+00:00", planned_id: "ptrn_1" }),
            doneRow(3, { id: "trn_old", day: "2025-10-30" }),
            doneRow(4, { id: "trn_strava", day: "2026-12-21", source: "strava", restricted: true, minutes: null }),
            doneRow(5, { id: "trn_other", day: "2026-12-21", user_id: "u2" }),
            { id: "kaputt" },
          ],
        },
        events: {
          rows: [
            plannedRow("ptrn_2", "2026-12-23T17:15:00+00:00", { all_day: false, ends_at: "2026-12-23T18:45:00+00:00", notes: "Geplant: 1 Std 30\n\nTechnik" }),
            plannedRow("ptrn_1", "2026-12-22T23:00:00+00:00", { notes: "Tageszeit: morgens" }),
            plannedRow("pcmp_1", "2027-06-11T22:00:00+00:00", { kind: "termin", notes: "A-Wettkampf (Hauptziel)\nStart: 09:30", location: "Hüningen" }),
            plannedRow("own", "2026-12-23T10:00:00+00:00", { source: "person", external_id: null }),
            plannedRow("ptrn_other", "2026-12-23T10:00:00+00:00", { user_id: "u2" }),
          ],
        },
        whoop_days: { rows: [{ user_id: "u1", day: "2026-12-21", recovery_score: 71, hrv_ms: "64.5", resting_hr: 48, sleep_minutes: 452, day_strain: "12.4" }, { user_id: "u1", day: "2026-12-20", recovery_score: 55 }] },
        nolio_sync: { rows: [{ user_id: "u1", last_sync_at: "2026-12-22T06:17:03.000Z" }, { user_id: "u2", last_sync_at: "2020-01-01T00:00:00.000Z" }] },
      },
    });
    const before = Date.now();
    const ext = await f.cloud.fetchExt("2025-10-31");
    expect(ext.done.map((d) => d.id)).toEqual(["trn_a", "trn_b", "trn_strava"]);
    expect(ext.done[0]).toMatchObject({ day: "2026-12-20", minutes: 62, distanceKm: 8.5, load: 55, title: "Einheit 2", plannedId: "ptrn_1", restricted: false });
    expect(ext.done[2]).toMatchObject({ restricted: true, minutes: null, title: null, sportName: "Canoë-kayak" });
    expect(ext.planned.map((p) => [p.id, p.kind, p.day, p.time, p.moment, p.minutes])).toEqual([
      ["ptrn_1", "training", "2026-12-23", null, "morgen", null],
      ["ptrn_2", "training", "2026-12-23", "18:15", null, 90],
      ["pcmp_1", "competition", "2027-06-12", "09:30", null, null],
    ]);
    expect(ext.planned[1].description).toBe("Technik");
    expect(ext.planned[2].location).toBe("Hüningen");
    expect(ext.recovery).toEqual([
      { day: "2026-12-20", recovery: 55, hrvMs: null, restingHr: null, sleepMin: null, strain: null },
      { day: "2026-12-21", recovery: 71, hrvMs: 64.5, restingHr: 48, sleepMin: 452, strain: 12.4 },
    ]);
    expect(ext.lastSyncAt).toBe("2026-12-22T06:17:03.000Z");
    expect(ext.fetchedAt).toBeGreaterThanOrEqual(before);
    // every read asks for her rows only and gives up after a while, the plan only for what the sync wrote
    expect(f.calls).toHaveLength(4);
    for (const c of f.calls) expect(c.filters).toContainEqual(["eq", "user_id", "u1"]);
    for (const c of f.calls) expect(c.limited, c.table).toBe(true);
    expect(f.calls.find((c) => c.table === "events")!.filters).toContainEqual(["eq", "source", "nolio"]);
    expect(f.calls.find((c) => c.table === "nolio_trainings")!.filters).toContainEqual(["gte", "day", "2025-10-31"]);
  });

  it("pages through more than a thousand rows", async () => {
    const f = fake({ tables: { nolio_trainings: { rows: Array.from({ length: 2300 }, (_, i) => doneRow(i)) } } });
    const ext = await f.cloud.fetchExt("2026-01-01");
    expect(ext.done).toHaveLength(2300);
    expect(new Set(ext.done.map((d) => d.id)).size).toBe(2300);
    const pages = f.calls.filter((c) => c.table === "nolio_trainings");
    expect(pages.map((c) => c.range)).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
    expect(pages.map((c) => c.counted)).toEqual([true, false, false]);
    for (const c of pages) expect(c.order).toEqual(["day", "id"]); // a stable order, or pages would overlap
    // sorted by day
    expect(ext.done.every((d, i) => i === 0 || ext.done[i - 1].day <= d.day)).toBe(true);
  });

  it("reads everything from a server with smaller pages, and stops after exactly full ones", async () => {
    const small = fake({ tables: { nolio_trainings: { rows: Array.from({ length: 1100 }, (_, i) => doneRow(i)), maxRows: 400 } } });
    expect((await small.cloud.fetchExt("2026-01-01")).done).toHaveLength(1100);
    expect(small.calls.filter((c) => c.table === "nolio_trainings").map((c) => c.range![0])).toEqual([0, 400, 800]);
    const exact = fake({ tables: { nolio_trainings: { rows: Array.from({ length: 2000 }, (_, i) => doneRow(i)) } } });
    expect((await exact.cloud.fetchExt("2026-01-01")).done).toHaveLength(2000);
    expect(exact.calls.filter((c) => c.table === "nolio_trainings")).toHaveLength(2);
  });

  it("keeps what it has read when the table gets shorter between two pages", async () => {
    const f = fake({
      tables: { nolio_trainings: { rows: Array.from({ length: 1500 }, (_, i) => doneRow(i)) } },
      after: (call) => {
        // the sync removed trainings while the first page was on its way
        if (call.table === "nolio_trainings" && call.range?.[0] === 0) f.tables.nolio_trainings.rows = f.tables.nolio_trainings.rows!.slice(0, 900);
      },
    });
    expect((await f.cloud.fetchExt("2026-01-01")).done).toHaveLength(1000);
    expect(f.calls.filter((c) => c.table === "nolio_trainings").map((c) => c.range![0])).toEqual([0, 1000]);
  });

  it("the plan from `since` on: an all-day entry of that day starts the evening before in UTC", async () => {
    const f = fake({
      tables: {
        events: {
          rows: [
            plannedRow("before", "2026-12-20T23:00:00+00:00"), // all day on 21 December
            plannedRow("on", "2026-12-21T23:00:00+00:00"), // all day on 22 December
            plannedRow("late", "2026-12-21T22:30:00+00:00", { all_day: false }), // 21 December, 23:30
            plannedRow("after", "2026-12-23T06:00:00+00:00", { all_day: false }),
          ],
        },
      },
    });
    const ext = await f.cloud.fetchExt("2026-12-22");
    expect(ext.planned.map((p) => [p.id, p.day])).toEqual([["on", "2026-12-22"], ["after", "2026-12-23"]]);
    expect(f.calls.find((c) => c.table === "events")!.filters).toContainEqual(["gte", "starts_at", "2026-12-21T00:00:00Z"]);
  });

  it("tables that are not there, or that she may not read, are empty lists", async () => {
    const none = await fake().cloud.fetchExt("2026-01-01"); // no table at all
    expect(none).toMatchObject({ done: [], planned: [], recovery: [], lastSyncAt: null });
    const f = fake({
      tables: {
        nolio_trainings: { error: { code: "42P01", message: 'relation "public.nolio_trainings" does not exist', status: 404 } },
        events: { error: { code: "42703", message: "column events.external_id does not exist", status: 400 } },
        whoop_days: { error: { code: "42501", message: "permission denied for table whoop_days", status: 403 } },
        nolio_sync: { rows: [] },
      },
    });
    expect(await f.cloud.fetchExt("2026-01-01")).toMatchObject({ done: [], planned: [], recovery: [], lastSyncAt: null });
    // one table missing does not take the others with it
    const part = fake({ tables: { nolio_trainings: { rows: [doneRow(1)] }, nolio_sync: { rows: [{ user_id: "u1", last_sync_at: null }] } } });
    expect(await part.cloud.fetchExt("2026-01-01")).toMatchObject({ done: [{ id: "trn_00001" }], planned: [], recovery: [], lastSyncAt: null });
  });

  it("throws offline when there is no answer, whichever table it hits", async () => {
    for (const table of ["nolio_trainings", "events", "whoop_days", "nolio_sync"]) {
      const tables: Record<string, FakeTable> = { nolio_trainings: { rows: [doneRow(1)] }, events: { rows: [] }, whoop_days: { rows: [] }, nolio_sync: { rows: [] } };
      tables[table] = { network: true };
      await expect(fake({ tables }).cloud.fetchExt("2026-01-01"), table).rejects.toThrow(/^offline$/);
      tables[table] = { error: DOWN };
      await expect(fake({ tables }).cloud.fetchExt("2026-01-01"), table).rejects.toThrow(/^offline$/);
    }
    // the browser knows it is offline: no request at all
    vi.stubGlobal("navigator", { onLine: false });
    const f = fake({ tables: { nolio_trainings: { rows: [doneRow(1)] } } });
    await expect(f.cloud.fetchExt("2026-01-01")).rejects.toThrow(/^offline$/);
    expect(f.calls).toHaveLength(0);
  });

  it("asks nothing without a login, and takes any `since`", async () => {
    const out = fake({ user: null, tables: { nolio_trainings: { rows: [doneRow(1)] } } });
    expect(await out.cloud.fetchExt("2026-01-01")).toMatchObject({ done: [], planned: [], recovery: [], lastSyncAt: null });
    expect(out.calls).toHaveLength(0);
    const f = fake({ tables: { nolio_trainings: { rows: [doneRow(1)] } } });
    expect((await f.cloud.fetchExt("irgendwann")).done).toHaveLength(1);
    expect(f.calls.find((c) => c.table === "nolio_trainings")!.filters).toContainEqual(["gte", "day", "1970-01-01"]);
  });
});

// ---------- the stored document ----------

describe("cloud: pullDoc and pushDoc", () => {
  const doc: SportDoc = { ...emptyDoc(), profile: { name: "Zora", updatedAt: 5 }, sessions: [{ id: "s1", updatedAt: 10, day: "2026-12-22", sport: "slalom-ww", status: "geplant" }] };

  it("is unavailable while the table is not deployed, or she has no right on it, or nobody is logged in", async () => {
    for (const tables of [{}, { sport_state: { error: MISSING } }, { sport_state: { error: DENIED } }, { sport_state: { error: { code: "PGRST205", message: "Could not find the table 'public.sport_state' in the schema cache", status: 404 } } }] as Record<string, FakeTable>[]) {
      const f = fake({ tables });
      expect(await f.cloud.pullDoc()).toBe("unavailable");
      expect(await f.cloud.pushDoc(doc)).toBe("unavailable");
      expect(f.calls).toHaveLength(2);
    }
    const out = fake({ user: null, tables: { sport_state: { rows: [] } } });
    expect(await out.cloud.pullDoc()).toBe("unavailable");
    expect(await out.cloud.pushDoc(doc)).toBe("unavailable");
    expect(out.calls).toHaveLength(0);
  });

  it("no row yet is null; a stored row comes back as a valid document", async () => {
    const f = fake({ tables: { sport_state: { rows: [{ user_id: "u2", doc: { profile: { name: "Mia", updatedAt: 1 } } }] } } });
    expect(await f.cloud.pullDoc()).toBeNull();
    f.tables.sport_state.rows!.push({ user_id: "u1", doc: { v: 1, profile: { name: "  Zora ", updatedAt: 5 }, sessions: [{ id: "s1", updatedAt: 10, day: "2026-12-22", sport: "slalom-ww", status: "geplant", rpe: 99 }, { id: "kaputt" }], races: "x" } });
    expect(await f.cloud.pullDoc()).toEqual(doc);
    expect(f.calls[1]).toMatchObject({ table: "sport_state", columns: "doc", single: true, filters: [["eq", "user_id", "u1"]], limited: true });
    // the default of the column, an empty object, is an empty document
    f.tables.sport_state.rows = [{ user_id: "u1", doc: {} }];
    expect(await f.cloud.pullDoc()).toEqual(emptyDoc());
  });

  it("stores the document in her row and gets it back", async () => {
    const f = fake({ tables: { sport_state: { rows: [] } } });
    expect(await f.cloud.pushDoc(doc)).toBe("ok");
    expect(f.calls[0]).toMatchObject({ table: "sport_state", op: "upsert", body: { user_id: "u1", doc }, options: { onConflict: "user_id" }, limited: true });
    expect(await f.cloud.pullDoc()).toEqual(doc);
    // a second push replaces it, and nothing invalid ever goes to the server
    const messy = { ...doc, sessions: [...doc.sessions, { id: "kaputt" }], marks: [{ id: "ptrn_1", updatedAt: 3, rpe: 42, note: "  Wind " }] } as unknown as SportDoc;
    expect(await f.cloud.pushDoc(messy)).toBe("ok");
    expect(f.tables.sport_state.rows).toHaveLength(1);
    expect(await f.cloud.pullDoc()).toEqual({ ...doc, marks: [{ id: "ptrn_1", updatedAt: 3, note: "Wind" }] });
  });

  it("throws offline when there is no answer", async () => {
    for (const state of [{ network: true }, { error: DOWN }] as FakeTable[]) {
      const f = fake({ tables: { sport_state: state } });
      await expect(f.cloud.pullDoc()).rejects.toThrow(/^offline$/);
      await expect(f.cloud.pushDoc(doc)).rejects.toThrow(/^offline$/);
    }
    vi.stubGlobal("navigator", { onLine: false });
    const f = fake({ tables: { sport_state: { rows: [] } } });
    await expect(f.cloud.pullDoc()).rejects.toThrow(/^offline$/);
    await expect(f.cloud.pushDoc(doc)).rejects.toThrow(/^offline$/);
    expect(f.calls).toHaveLength(0);
  });
});

// ---------- "fetch now" ----------

describe("cloud: refreshExt", () => {
  const answer = (data: unknown) => async () => ({ data, error: null });

  it("asks the server to sync now, with her login", async () => {
    const f = fake();
    expect(await f.cloud.refreshExt()).toEqual({ ok: true, message: null, reason: "done" });
    expect(f.invoked).toEqual([{ name: "nolio", options: { body: { action: "sync" }, timeout: 90_000 } }]);
  });

  it("puts the server's answers into words", async () => {
    const say = async (data: unknown) => fake({ invoke: answer(data) }).cloud.refreshExt();
    expect(await say({ connected: false, reason: "not_owner" })).toEqual({ ok: false, message: "Mit diesem Konto ist Nolio nicht verbunden.", reason: "not_connected" });
    expect(await say({ connected: false, reason: "not_configured" })).toMatchObject({ ok: false, reason: "not_connected" });
    expect(await say({ connected: true, ok: false, skipped: "running" })).toEqual({ ok: true, message: "Der Abgleich läuft gerade schon. Gleich ist alles da.", reason: "running" });
    expect(await say({ connected: true, ok: false, skipped: "throttled", error: "Nolio-Limit erreicht. Nächster Versuch ab 14:05 Uhr." })).toEqual({ ok: false, message: "Nolio-Limit erreicht. Nächster Versuch ab 14:05 Uhr.", reason: "throttled" });
    expect(await say({ connected: true, ok: false, skipped: "throttled", error: null })).toEqual({ ok: false, message: "Nolio bittet um eine kurze Pause. Später nochmal.", reason: "throttled" });
    expect(await say({ connected: true, ok: false, error: "Nolio ist gerade nicht erreichbar. Nächster Versuch beim nächsten Abgleich." })).toEqual({ ok: false, message: "Nolio ist gerade nicht erreichbar. Nächster Versuch beim nächsten Abgleich.", reason: "error" });
    expect(await say({ connected: true, ok: false })).toMatchObject({ ok: false, reason: "error", message: "Der Abgleich mit Nolio hat nicht geklappt. Versuch es später nochmal." });
    // the function may answer with text instead of an object
    expect(await say(JSON.stringify({ connected: true, ok: true }))).toEqual({ ok: true, message: null, reason: "done" });
    for (const junk of [null, "ok", 5, []]) expect(await say(junk)).toMatchObject({ ok: false, reason: "unreachable" });
  });

  it("never throws: not deployed, no network, a broken client, nobody logged in", async () => {
    const http = async () => ({ data: null, error: { name: "FunctionsHttpError", message: "Edge Function returned a non-2xx status code" } });
    expect(await fake({ invoke: http }).cloud.refreshExt()).toEqual({ ok: false, message: "Nolio ist gerade nicht erreichbar. Versuch es später nochmal.", reason: "unreachable" });
    const net = async () => ({ data: null, error: { name: "FunctionsFetchError", message: "Failed to send a request to the Edge Function" } });
    expect(await fake({ invoke: net }).cloud.refreshExt()).toEqual({ ok: false, message: "Keine Verbindung. Versuch es später nochmal.", reason: "offline" });
    // its own time limit ran out: the server may still be at it, the network is not the problem
    const slow = async () => ({ data: null, error: { name: "FunctionsFetchError", message: "Failed to send a request to the Edge Function", context: { name: "AbortError", message: "This operation was aborted" } } });
    expect(await fake({ invoke: slow }).cloud.refreshExt()).toMatchObject({ ok: false, reason: "unreachable" });
    const boom = () => {
      throw new Error("kaputt");
    };
    expect(await fake({ invoke: boom }).cloud.refreshExt()).toMatchObject({ ok: false, reason: "unreachable" });
    const out = fake({ user: null });
    expect(await out.cloud.refreshExt()).toEqual({ ok: false, message: "Melde dich an, um deine Trainings zu holen.", reason: "signed_out" });
    expect(out.invoked).toHaveLength(0);
    vi.stubGlobal("navigator", { onLine: false });
    const off = fake();
    expect(await off.cloud.refreshExt()).toMatchObject({ ok: false, reason: "offline" });
    expect(off.invoked).toHaveLength(0);
  });

  it("goes to the training platform at most once a minute", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-22T10:00:00Z"));
    const f = fake();
    // two taps at once are one request
    const [a, b] = await Promise.all([f.cloud.refreshExt(), f.cloud.refreshExt()]);
    expect(a).toEqual({ ok: true, message: null, reason: "done" });
    expect(b).toEqual(a);
    expect(f.invoked).toHaveLength(1);
    vi.setSystemTime(new Date("2026-12-22T10:00:40Z"));
    expect(await f.cloud.refreshExt()).toEqual({ ok: true, message: "Gerade eben geholt.", reason: "recent" });
    expect(f.invoked).toHaveLength(1);
    vi.setSystemTime(new Date("2026-12-22T10:01:01Z"));
    expect(await f.cloud.refreshExt()).toMatchObject({ reason: "done" });
    expect(f.invoked).toHaveLength(2);
  });

  it("a sync that failed is not asked again within the minute, and says the same; what never reached the platform may be tried again at once", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-22T10:00:00Z"));
    const failed = fake({ invoke: answer({ connected: true, ok: false, error: "Nolio lehnt den Schlüssel ab." }) });
    const first = await failed.cloud.refreshExt();
    expect(first).toEqual({ ok: false, message: "Nolio lehnt den Schlüssel ab.", reason: "error" });
    expect(await failed.cloud.refreshExt()).toEqual(first);
    expect(failed.invoked).toHaveLength(1);
    for (const data of [{ connected: false, reason: "not_owner" }, { connected: true, ok: false, skipped: "running" }, { connected: true, ok: false, skipped: "throttled" }]) {
      const f = fake({ invoke: answer(data) });
      await f.cloud.refreshExt();
      await f.cloud.refreshExt();
      expect(f.invoked, JSON.stringify(data)).toHaveLength(2);
    }
  });
});

// ---------- the real client, with the network stubbed: what actually goes over the wire ----------

describe("cloud over the real Supabase client", () => {
  const URL_ = "https://example.supabase.co";
  type Wire = { method: string; path: string; prefer: string | null; auth: string | null; apikey: string | null; body: string | null };
  const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
  const session = () => ({
    access_token: "aaa.bbb.ccc",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "rrr",
    user: { id: "u1", aud: "authenticated", email: "zora@nutzer.app-ich.example", user_metadata: { username: "zora" }, app_metadata: {}, created_at: "2026-01-01T00:00:00Z" },
  });

  /** A logged-in cloud; `rest` answers the table and function requests (a thrown TypeError is "no network"). */
  async function wired(rest: (path: string, w: Wire) => Response) {
    const wire: Wire[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const h = new Headers(init?.headers);
        const path = decodeURIComponent(String(input).replace(URL_, ""));
        const w: Wire = { method: init?.method ?? "GET", path, prefer: h.get("prefer"), auth: h.get("authorization"), apikey: h.get("apikey"), body: typeof init?.body === "string" ? init.body : null };
        wire.push(w);
        if (path.startsWith("/auth/v1/token")) return json(session());
        // as fetch does: a request whose signal has fired fails with the signal's reason
        if (init?.signal?.aborted) throw init.signal.reason;
        return rest(path, w);
      }),
    );
    const cloud = createCloud(createClient(URL_, "anon-key", { auth: { persistSession: false, autoRefreshToken: false } }));
    await cloud.signIn("zora", "geheim-1234");
    wire.length = 0;
    return { cloud, wire };
  }

  it("reads the four tables with her login, her rows only, in a stable order, counted", async () => {
    const { cloud, wire } = await wired((path) => {
      if (path.startsWith("/rest/v1/nolio_trainings")) return json([{ id: "trn_1", kind: "training", day: "2026-12-20", minutes: 60, distance_km: 8.5, restricted: false }], 200, { "Content-Range": "0-0/1" });
      if (path.startsWith("/rest/v1/nolio_sync")) return json([{ last_sync_at: "2026-12-22T06:17:03+00:00" }]);
      if (path.startsWith("/rest/v1/whoop_days")) return json({ code: "42501", details: null, hint: null, message: "permission denied for table whoop_days" }, 403);
      return json({ code: "PGRST205", details: null, hint: null, message: "Could not find the table 'public.events' in the schema cache" }, 404);
    });
    expect(await cloud.account()).toEqual({ userId: "u1", username: "zora" });
    const ext = await cloud.fetchExt("2026-01-01");
    expect(ext).toMatchObject({ done: [{ id: "trn_1", day: "2026-12-20", minutes: 60, distanceKm: 8.5 }], planned: [], recovery: [], lastSyncAt: "2026-12-22T06:17:03+00:00" });
    expect(wire.map((w) => `${w.method} ${w.path}`).sort()).toEqual([
      "GET /rest/v1/events?select=external_id,title,kind,starts_at,ends_at,all_day,notes,location&user_id=eq.u1&source=eq.nolio&starts_at=gte.2025-12-31T00:00:00Z&order=starts_at.asc,id.asc&offset=0&limit=1000",
      "GET /rest/v1/nolio_sync?select=last_sync_at&user_id=eq.u1",
      "GET /rest/v1/nolio_trainings?select=id,kind,day,started_at,sport_name,minutes,distance_km,load,rpe,feeling,source,device_name,restricted,raw_name,planned_id&user_id=eq.u1&day=gte.2026-01-01&order=day.asc,id.asc&offset=0&limit=1000",
      "GET /rest/v1/whoop_days?select=day,recovery_score,hrv_ms,resting_hr,sleep_minutes,day_strain&user_id=eq.u1&day=gte.2026-01-01&order=day.asc&offset=0&limit=1000",
    ]);
    for (const w of wire) expect(w).toMatchObject({ auth: "Bearer aaa.bbb.ccc", apikey: "anon-key" });
    expect(wire.filter((w) => w.prefer === "count=exact")).toHaveLength(3);
  });

  it("the document: one row, written as an upsert on her id; a missing table is unavailable", async () => {
    let stored: unknown = null;
    const { cloud, wire } = await wired((path, w) => {
      if (w.method === "POST") {
        stored = (JSON.parse(w.body!) as { doc: unknown }).doc;
        return new Response(null, { status: 201 });
      }
      return json(stored ? [{ doc: stored }] : []);
    });
    expect(await cloud.pullDoc()).toBeNull();
    const doc: SportDoc = { ...emptyDoc(), races: [{ id: "r1", updatedAt: 7, title: "SM", day: "2027-06-12", priority: "A" }] };
    expect(await cloud.pushDoc(doc)).toBe("ok");
    expect(await cloud.pullDoc()).toEqual(doc);
    expect(wire.map((w) => `${w.method} ${w.path} ${w.prefer ?? ""}`.trim())).toEqual([
      "GET /rest/v1/sport_state?select=doc&user_id=eq.u1",
      "POST /rest/v1/sport_state?on_conflict=user_id resolution=merge-duplicates",
      "GET /rest/v1/sport_state?select=doc&user_id=eq.u1",
    ]);
    expect(JSON.parse(wire[1].body!)).toEqual({ user_id: "u1", doc });

    const missing = await wired(() => json({ code: "PGRST205", details: null, hint: null, message: "Could not find the table 'public.sport_state' in the schema cache" }, 404));
    expect(await missing.cloud.pullDoc()).toBe("unavailable");
    expect(await missing.cloud.pushDoc(doc)).toBe("unavailable");
    const old = await wired(() => json({ code: "42P01", details: null, hint: null, message: 'relation "public.sport_state" does not exist' }, 404));
    expect(await old.cloud.pullDoc()).toBe("unavailable");
    const tooBig = await wired(() => json({ code: "23514", details: null, hint: null, message: 'new row for relation "sport_state" violates check constraint "sport_state_doc_check"' }, 400));
    expect(await tooBig.cloud.pushDoc(doc)).toBe("unavailable");
  });

  it("no network is offline (the client tries a read again a few times first)", async () => {
    const { cloud, wire } = await wired(() => {
      throw new TypeError("Failed to fetch");
    });
    vi.useFakeTimers();
    const outcomes = Promise.allSettled([cloud.fetchExt("2026-01-01"), cloud.pullDoc(), cloud.pushDoc(emptyDoc())]);
    await vi.advanceTimersByTimeAsync(60_000);
    const results = await outcomes;
    for (const r of results) expect(r).toMatchObject({ status: "rejected", reason: { message: "offline" } });
    expect(wire.length).toBeGreaterThanOrEqual(6);
  });

  it("a request that hangs is given up (here: by the request's own signal) and counts as offline", async () => {
    const { cloud, wire } = await wired(() => json([]));
    // the time limit of every request has run out before it is sent
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => AbortSignal.abort(new DOMException("The operation timed out.", "TimeoutError")));
    await expect(cloud.pullDoc()).rejects.toThrow(/^offline$/);
    await expect(cloud.pushDoc(emptyDoc())).rejects.toThrow(/^offline$/);
    await expect(cloud.fetchExt("2026-01-01")).rejects.toThrow(/^offline$/);
    expect(timeout.mock.calls.map((c) => c[0])).toEqual([20_000, 45_000, 20_000, 20_000, 20_000, 20_000]);
    expect(wire).toHaveLength(6); // given up at once: a request that ran out of time is not tried again
    timeout.mockRestore();
  });

  it("fetch now: a POST to the nolio function with her login", async () => {
    const { cloud, wire } = await wired((path) => (path === "/functions/v1/nolio" ? json({ connected: true, ok: true, last_sync_at: "2026-12-22T10:00:00.000Z", counts: { trainings: 4, assigned: 0, planned: 9 } }) : json([])));
    expect(await cloud.refreshExt()).toEqual({ ok: true, message: null, reason: "done" });
    expect(wire).toEqual([{ method: "POST", path: "/functions/v1/nolio", prefer: null, auth: "Bearer aaa.bbb.ccc", apikey: "anon-key", body: JSON.stringify({ action: "sync" }) }]);

    const notDeployed = await wired(() => json({ error: "not found" }, 404));
    expect(await notDeployed.cloud.refreshExt()).toMatchObject({ ok: false, reason: "unreachable" });
    const noNetwork = await wired(() => {
      throw new TypeError("Failed to fetch");
    });
    expect(await noNetwork.cloud.refreshExt()).toMatchObject({ ok: false, reason: "offline", message: "Keine Verbindung. Versuch es später nochmal." });
  });
});

// ---------- the page's own cloud ----------

describe("createCloud", () => {
  it("is one cloud per page and asks the server nothing by being created", async () => {
    const fetched = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    vi.stubGlobal("fetch", fetched);
    vi.resetModules();
    const fresh = await import("../src/sport/lib/cloud");
    const cloud = fresh.createCloud();
    expect(fresh.createCloud()).toBe(cloud);
    expect(await cloud.account()).toBeNull(); // nothing stored in a test
    expect(await cloud.pullDoc()).toBe("unavailable");
    expect(fetched).not.toHaveBeenCalled();
  });

  it("is no cloud at all in a build that must not touch the real project (VITE_FORCE_DEMO=1)", async () => {
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    vi.stubEnv("VITE_FORCE_DEMO", "1");
    vi.resetModules();
    const fresh = await import("../src/sport/lib/cloud");
    const cloud = fresh.createCloud();
    expect(await cloud.account()).toBeNull();
    await expect(cloud.signIn("zora", "geheim-1234")).rejects.toThrow("In dieser Vorschau gibt es kein Konto.");
    await expect(cloud.signOut()).resolves.toBeUndefined();
    expect(await cloud.fetchExt("2026-01-01")).toMatchObject({ done: [], planned: [], recovery: [], lastSyncAt: null });
    expect(await cloud.refreshExt()).toMatchObject({ ok: false, message: null });
    expect(await cloud.pullDoc()).toBe("unavailable");
    expect(await cloud.pushDoc(emptyDoc())).toBe("unavailable");
    const heard: unknown[] = [];
    cloud.onAuth((a) => heard.push(a));
    await tick();
    expect(heard).toEqual([null]);
    expect(fetched).not.toHaveBeenCalled();
  });
});
