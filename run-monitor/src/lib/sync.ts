// Keeps the device and the cloud in step. One pass does, in this order:
// take over runs filmed before signing in, carry out deletions, send changed
// runs, fetch what others changed, then upload films that are not in the cloud yet.
//
// The device is the working copy. A run that was changed here is never
// overwritten by the cloud; it is sent first.

import { CloudError, videoPathFor, type Cloud } from "./cloud";
import type { RemoteRun, Run, Session } from "./types";

export interface SyncHost {
  cloud: Cloud;
  me: Session;
  /** ids of the groups this account is in right now */
  groupIds: Set<string>;
  /** all runs on the device, including the ones marked as deleted */
  runs(): Run[];
  put(run: Run): Promise<void>;
  /** removes a run and its film from the device */
  drop(id: string): Promise<void>;
  video(id: string): Promise<Blob | undefined>;
  /** upload films without being asked */
  autoUpload: boolean;
  maxUploadBytes: number;
  progress(id: string, fraction: number | null): void;
}

export interface SyncReport {
  sent: number;
  received: number;
  uploaded: number;
  /** first thing that went wrong, in words for a person */
  error: string | null;
}

export function toRemote(run: Run, ownerId: string): RemoteRun {
  return {
    id: run.id,
    ownerId,
    groupId: run.groupId,
    athlete: run.athlete,
    recordedAt: run.recordedAt,
    durationMs: run.durationMs,
    startMs: run.startMs,
    finishMs: run.finishMs,
    marks: run.marks,
    note: run.note,
    mime: run.mime,
    sizeBytes: run.sizeBytes,
    thumb: run.thumb,
    videoPath: run.videoPath,
    updatedAt: run.updatedAt,
  };
}

const say = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isTemporary = (e: unknown) => e instanceof CloudError && e.temporary;

export async function syncOnce(h: SyncHost): Promise<SyncReport> {
  const report: SyncReport = { sent: 0, received: 0, uploaded: 0, error: null };
  const me = h.me.userId;
  const find = (id: string) => h.runs().find((r) => r.id === id);
  const fail = (e: unknown) => {
    report.error ??= say(e);
  };

  // 1. Runs filmed before anyone signed in now belong to this account.
  for (const r of h.runs()) {
    if (r.ownerId == null && !r.deleted) await h.put({ ...r, ownerId: me, dirty: true });
  }

  // 2. Deletions. The row goes first, so nobody else sees the run any more.
  for (const r of h.runs()) {
    if (!r.deleted) continue;
    if (r.ownerId !== me) {
      await h.drop(r.id);
      continue;
    }
    try {
      if (r.pushed) await h.cloud.deleteRun(r.id);
      // also the path an interrupted upload may have left behind
      const paths = new Set([videoPathFor(me, r.id, r.mime)]);
      if (r.videoPath) paths.add(r.videoPath);
      await h.cloud.removeVideos([...paths]);
      await h.drop(r.id);
    } catch (e) {
      fail(e);
      if (isTemporary(e)) return report;
    }
  }

  // 3. Send what changed here.
  for (const r of h.runs()) {
    if (!r.dirty || r.deleted || r.ownerId !== me) continue;
    // a group this account has left cannot receive runs any more
    const run = r.groupId && !h.groupIds.has(r.groupId) ? { ...r, groupId: null } : r;
    try {
      const remoteAt = await h.cloud.upsertRun(toRemote(run, me));
      const now = find(r.id);
      if (!now) continue;
      // edited again while the request was on its way: stays dirty for the next pass
      const untouched = now.updatedAt === r.updatedAt;
      await h.put({ ...now, groupId: untouched ? run.groupId : now.groupId, pushed: true, dirty: !untouched, remoteAt });
      report.sent++;
    } catch (e) {
      fail(e);
      if (isTemporary(e)) return report;
    }
  }

  // 4. Fetch what is new or changed in the cloud, forget what is gone from it.
  let heads;
  try {
    heads = await h.cloud.listRunHeads();
  } catch (e) {
    fail(e);
    return report;
  }
  const seen = new Set(heads.map((x) => x.id));
  const wanted: string[] = [];
  for (const head of heads) {
    const local = find(head.id);
    if (!local) wanted.push(head.id);
    else if (!local.dirty && !local.deleted && local.remoteAt !== head.updatedAt) wanted.push(head.id);
  }
  for (let i = 0; i < wanted.length; i += 50) {
    let rows: RemoteRun[];
    try {
      rows = await h.cloud.fetchRuns(wanted.slice(i, i + 50));
    } catch (e) {
      fail(e);
      return report;
    }
    for (const row of rows) {
      const local = find(row.id);
      if (local && (local.dirty || local.deleted)) continue;
      const hasVideo = local?.hasVideo ?? false;
      await h.put({
        ...row,
        hasVideo,
        dirty: false,
        pushed: true,
        remoteAt: row.updatedAt,
        upload: row.videoPath ? "done" : hasVideo && row.ownerId === me ? (local?.upload ?? "none") : "none",
      });
      report.received++;
    }
  }
  for (const r of h.runs()) {
    if (seen.has(r.id) || !r.pushed || r.dirty || r.deleted) continue;
    // the only copy of a film is never thrown away
    if (r.hasVideo && !r.videoPath) continue;
    await h.drop(r.id);
  }

  // 5. Upload films, newest first: the run just filmed is the one the group waits for.
  const waiting = h
    .runs()
    .filter(
      (r) =>
        r.ownerId === me &&
        r.hasVideo &&
        !r.videoPath &&
        !r.deleted &&
        r.upload !== "toobig" &&
        (h.autoUpload || r.upload === "queued"),
    )
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

  for (const r of waiting) {
    const blob = await h.video(r.id);
    if (!blob) {
      await h.put({ ...r, hasVideo: false, upload: "none" });
      continue;
    }
    if (blob.size > h.maxUploadBytes) {
      await h.put({ ...r, upload: "toobig" });
      continue;
    }
    const path = videoPathFor(me, r.id, r.mime || blob.type);
    await h.put({ ...r, upload: "uploading" });
    h.progress(r.id, 0);
    try {
      await h.cloud.uploadVideo(path, blob, (f) => h.progress(r.id, f));
      const now = find(r.id);
      if (!now || now.deleted) {
        await h.cloud.removeVideos([path]);
        continue;
      }
      const done: Run = { ...now, videoPath: path, upload: "done", dirty: true, updatedAt: new Date().toISOString() };
      await h.put(done);
      const remoteAt = await h.cloud.upsertRun(toRemote(done, me));
      const after = find(r.id);
      if (after) await h.put({ ...after, pushed: true, dirty: after.updatedAt !== done.updatedAt, remoteAt });
      report.uploaded++;
    } catch (e) {
      fail(e);
      const now = find(r.id);
      if (now && !now.videoPath) await h.put({ ...now, upload: "error" });
      if (isTemporary(e)) break;
    } finally {
      h.progress(r.id, null);
    }
  }

  return report;
}
