// The cloud, on Supabase: accounts (Auth), runs and groups (Postgres with row
// level security) and the films (Storage, resumable uploads).

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import * as tus from "tus-js-client";
import { CloudError, type Cloud, type RunHead } from "./cloud";
import { SUPABASE_ANON_KEY, SUPABASE_URL, USERNAME_DOMAIN, VIDEO_BUCKET } from "./config";
import { normaliseUsername, type Group, type Mark, type RemoteRun, type Session } from "./types";

const toEmail = (username: string) => `${normaliseUsername(username)}@${USERNAME_DOMAIN}`;

interface RunRow {
  id: string;
  owner_id: string;
  group_id: string | null;
  athlete: string;
  recorded_at: string;
  duration_ms: number;
  start_ms: number | null;
  finish_ms: number | null;
  marks: Mark[];
  note: string;
  mime: string;
  size_bytes: number;
  thumb: string | null;
  video_path: string | null;
  updated_at: string;
}

const fromRow = (r: RunRow): RemoteRun => ({
  id: r.id,
  ownerId: r.owner_id,
  groupId: r.group_id,
  athlete: r.athlete,
  recordedAt: r.recorded_at,
  durationMs: r.duration_ms,
  startMs: r.start_ms,
  finishMs: r.finish_ms,
  marks: Array.isArray(r.marks) ? r.marks : [],
  note: r.note,
  mime: r.mime,
  sizeBytes: Number(r.size_bytes),
  thumb: r.thumb,
  videoPath: r.video_path,
  updatedAt: r.updated_at,
});

const toRow = (r: RemoteRun) => ({
  id: r.id,
  owner_id: r.ownerId,
  group_id: r.groupId,
  athlete: r.athlete,
  recorded_at: r.recordedAt,
  duration_ms: Math.round(r.durationMs),
  start_ms: r.startMs == null ? null : Math.round(r.startMs),
  finish_ms: r.finishMs == null ? null : Math.round(r.finishMs),
  marks: r.marks,
  note: r.note,
  mime: r.mime,
  size_bytes: r.sizeBytes,
  thumb: r.thumb,
  video_path: r.videoPath,
});

/** Turns whatever went wrong into a sentence a person can act on. */
export function friendly(e: unknown): CloudError {
  if (e instanceof CloudError) return e;
  const raw = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
  const m = raw.toLowerCase();
  const status = e && typeof e === "object" && "status" in e ? Number((e as { status: unknown }).status) : 0;
  if (m.includes("failed to fetch") || m.includes("networkerror") || m.includes("load failed") || m.includes("network request"))
    return new CloudError("Keine Verbindung zur Cloud.", true);
  if (status >= 500 || m.includes("timeout")) return new CloudError("Die Cloud antwortet gerade nicht.", true);
  if (m.includes("invalid login credentials")) return new CloudError("Benutzername oder Passwort stimmt nicht.");
  if (m.includes("already registered") || m.includes("already been registered"))
    return new CloudError("Diesen Benutzernamen gibt es schon.");
  if (m.includes("password") && (m.includes("at least") || m.includes("weak") || m.includes("short")))
    return new CloudError("Das Passwort braucht mindestens 6 Zeichen.");
  if (m.includes("email not confirmed") || m.includes("signups not allowed") || m.includes("signup is disabled"))
    return new CloudError("Neue Konten sind in der Cloud noch nicht freigeschaltet.");
  if (m.includes("rate limit") || status === 429) return new CloudError("Zu viele Versuche. Bitte kurz warten.", true);
  if (m.includes("rm_no_such_code")) return new CloudError("Diesen Code gibt es nicht.");
  if (m.includes("rm_not_allowed")) return new CloudError("Das darf nur, wer die Gruppe verwaltet.");
  if (m.includes("jwt") || status === 401) return new CloudError("Die Anmeldung ist abgelaufen. Bitte neu anmelden.");
  if (m.includes("exceeded the maximum allowed size") || status === 413)
    return new CloudError("Das Video ist zu gross für die Cloud.");
  if (m.includes("row-level security") || status === 403) return new CloudError("Dafür fehlt die Berechtigung.");
  return new CloudError(raw || "Unbekannter Fehler in der Cloud.");
}

async function must<T>(q: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  let res;
  try {
    res = await q;
  } catch (e) {
    throw friendly(e);
  }
  if (res.error) throw friendly(res.error);
  return res.data;
}

export class SupabaseCloud implements Cloud {
  private sb: SupabaseClient;

  constructor(url = SUPABASE_URL, key = SUPABASE_ANON_KEY) {
    this.sb = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        // own key: other apps on the same web address must not share this sign-in
        storageKey: "run-monitor-auth",
      },
    });
  }

  private async toSession(user: User): Promise<Session> {
    const meta = (user.user_metadata ?? {}) as { username?: string; name?: string };
    const username = meta.username ?? user.email?.split("@")[0] ?? "";
    let name = meta.name ?? username;
    try {
      const rows = await must(this.sb.from("rm_profiles").select("name").eq("id", user.id).limit(1));
      if (rows && rows.length) name = (rows[0] as { name: string }).name;
      // the profile can be missing when the first save after sign-up was cut off
      else await must(this.sb.from("rm_profiles").upsert({ id: user.id, name }));
    } catch (e) {
      // offline: the name stored with the sign-in is good enough
      if (!(e instanceof CloudError && e.temporary)) throw e;
    }
    return { userId: user.id, username, name };
  }

  async session(): Promise<Session | null> {
    const { data } = await this.sb.auth.getSession();
    return data.session ? this.toSession(data.session.user) : null;
  }

  async signUp(username: string, password: string, name: string): Promise<Session> {
    const u = normaliseUsername(username);
    const res = await this.sb.auth
      .signUp({ email: toEmail(u), password, options: { data: { username: u, name: name.trim() } } })
      .catch((e) => {
        throw friendly(e);
      });
    if (res.error) throw friendly(res.error);
    // no session means the project asks for a confirmation mail, which can never arrive here
    if (!res.data.session || !res.data.user) throw friendly(new Error("email not confirmed"));
    await must(this.sb.from("rm_profiles").upsert({ id: res.data.user.id, name: name.trim() }));
    return { userId: res.data.user.id, username: u, name: name.trim() };
  }

  async signIn(username: string, password: string): Promise<Session> {
    const res = await this.sb.auth.signInWithPassword({ email: toEmail(username), password }).catch((e) => {
      throw friendly(e);
    });
    if (res.error || !res.data.user) throw friendly(res.error ?? new Error("invalid login credentials"));
    return this.toSession(res.data.user);
  }

  async signOut(): Promise<void> {
    // local: other devices of the same person stay signed in
    await this.sb.auth.signOut({ scope: "local" }).catch(() => undefined);
  }

  onSessionChange(cb: (s: Session | null) => void): () => void {
    const { data } = this.sb.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      // never call back into the client from inside this callback: it holds the auth lock
      setTimeout(() => {
        if (!session) cb(null);
        else void this.toSession(session.user).then(cb, () => undefined);
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }

  private async userId(): Promise<string> {
    const { data } = await this.sb.auth.getSession();
    if (!data.session) throw new CloudError("Die Anmeldung ist abgelaufen. Bitte neu anmelden.");
    return data.session.user.id;
  }

  async rename(name: string): Promise<void> {
    const id = await this.userId();
    await must(this.sb.from("rm_profiles").upsert({ id, name: name.trim() }));
    await this.sb.auth.updateUser({ data: { name: name.trim() } }).catch(() => undefined);
  }

  async deleteAccount(): Promise<void> {
    const id = await this.userId();
    const bucket = this.sb.storage.from(VIDEO_BUCKET);
    // the films first: once the account is gone nobody may delete them any more
    for (;;) {
      const files = await must(bucket.list(id, { limit: 100 }));
      if (!files || files.length === 0) break;
      await must(bucket.remove(files.map((f) => `${id}/${f.name}`)));
    }
    await must(this.sb.rpc("rm_delete_account"));
    await this.signOut();
  }

  async listGroups(): Promise<Group[]> {
    const data = await must(this.sb.rpc("rm_my_groups"));
    return ((data as Group[] | null) ?? []).map((g) => ({ ...g, members: g.members ?? [] }));
  }

  async createGroup(name: string): Promise<Group> {
    const g = (await must(this.sb.rpc("rm_create_group", { p_name: name.trim() }))) as Group;
    return { ...g, members: g.members ?? [] };
  }

  async joinGroup(code: string): Promise<Group> {
    const g = (await must(this.sb.rpc("rm_join_group", { p_code: code.trim() }))) as Group;
    return { ...g, members: g.members ?? [] };
  }

  async leaveGroup(groupId: string): Promise<void> {
    await must(this.sb.rpc("rm_leave_group", { p_group: groupId }));
  }

  async removeMember(groupId: string, userId: string): Promise<void> {
    await must(this.sb.rpc("rm_remove_member", { p_group: groupId, p_user: userId }));
  }

  async listRunHeads(): Promise<RunHead[]> {
    const out: RunHead[] = [];
    const page = 1000;
    for (let from = 0; ; from += page) {
      const rows = (await must(
        this.sb.from("rm_runs").select("id, updated_at").order("id").range(from, from + page - 1),
      )) as { id: string; updated_at: string }[];
      for (const r of rows) out.push({ id: r.id, updatedAt: r.updated_at });
      if (rows.length < page) break;
    }
    return out;
  }

  async fetchRuns(ids: string[]): Promise<RemoteRun[]> {
    if (ids.length === 0) return [];
    const rows = (await must(this.sb.from("rm_runs").select("*").in("id", ids))) as RunRow[];
    return rows.map(fromRow);
  }

  async upsertRun(run: RemoteRun): Promise<string> {
    const row = (await must(this.sb.from("rm_runs").upsert(toRow(run)).select("updated_at").single())) as {
      updated_at: string;
    };
    return row.updated_at;
  }

  async deleteRun(id: string): Promise<void> {
    await must(this.sb.from("rm_runs").delete().eq("id", id));
  }

  async uploadVideo(path: string, blob: Blob, onProgress: (fraction: number) => void): Promise<void> {
    const { data } = await this.sb.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new CloudError("Die Anmeldung ist abgelaufen. Bitte neu anmelden.");
    const contentType = blob.type.split(";")[0] || "video/mp4";

    // Resumable upload (tus): on a shaky connection at the river it continues
    // where it broke off instead of starting over.
    await new Promise<void>((resolve, reject) => {
      const upload = new tus.Upload(blob, {
        endpoint: `${SUPABASE_URL}/storage/v1/upload/resumable`,
        retryDelays: [0, 2000, 5000, 10000],
        headers: { authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY, "x-upsert": "true" },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        // tus would tell films apart by size alone (a recording has no file name),
        // and two runs of the same size would resume into each other
        fingerprint: async () => `run-monitor-${path}-${blob.size}`,
        metadata: { bucketName: VIDEO_BUCKET, objectName: path, contentType, cacheControl: "3600" },
        // Supabase accepts exactly this part size
        chunkSize: 6 * 1024 * 1024,
        onProgress: (sent, total) => onProgress(total ? sent / total : 0),
        onSuccess: () => resolve(),
        onError: (err) => {
          const res = (err as tus.DetailedError).originalResponse;
          const status = res ? res.getStatus() : 0;
          const body = res ? res.getBody() : "";
          reject(status ? friendly({ message: body || err.message, status }) : new CloudError("Keine Verbindung zur Cloud.", true));
        },
      });
      upload
        .findPreviousUploads()
        .then((previous) => {
          if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
          upload.start();
        })
        .catch(() => upload.start());
    });
    onProgress(1);
  }

  async removeVideos(paths: string[]): Promise<void> {
    if (paths.length) await must(this.sb.storage.from(VIDEO_BUCKET).remove(paths));
  }

  async videoUrl(path: string): Promise<string> {
    const data = await must(this.sb.storage.from(VIDEO_BUCKET).createSignedUrl(path, 6 * 3600));
    return (data as { signedUrl: string }).signedUrl;
  }
}
