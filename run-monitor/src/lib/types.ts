// The data of Run Monitor. A run is one filmed descent of a slalom course:
// a video plus the moments someone tapped while filming (start, splits,
// penalties, finish). All positions are milliseconds on the video's own clock,
// so every mark points at a place in the film.

export type MarkType = "split" | "pen2" | "pen50";

export interface Mark {
  id: string;
  type: MarkType;
  /** position in the video, milliseconds */
  t: number;
  /** gate number, optional */
  gate?: number;
}

/** Where the video file of a run stands on its way to the cloud. */
export type UploadState = "none" | "queued" | "uploading" | "done" | "error" | "toobig";

export interface Run {
  id: string;
  /** account that filmed it; null while nobody is signed in */
  ownerId: string | null;
  /** group it is shared with, if any */
  groupId: string | null;
  athlete: string;
  recordedAt: string;
  durationMs: number;
  startMs: number | null;
  finishMs: number | null;
  marks: Mark[];
  note: string;
  mime: string;
  sizeBytes: number;
  /** small JPEG as data URL */
  thumb: string | null;
  /** path of the video in cloud storage, once it is there */
  videoPath: string | null;
  updatedAt: string;

  // only on this device, never sent
  /** the video file lies on this device */
  hasVideo: boolean;
  /** changed here and not yet in the cloud */
  dirty: boolean;
  /** was in the cloud at least once */
  pushed: boolean;
  /** change time the cloud gave this run when it was last seen there */
  remoteAt?: string | null;
  upload: UploadState;
  /** deleted here; kept until the cloud has dropped it too */
  deleted?: boolean;
}

export interface Member {
  userId: string;
  name: string;
  role: "admin" | "member";
}

export interface Group {
  id: string;
  name: string;
  code: string;
  members: Member[];
}

export interface Session {
  userId: string;
  username: string;
  name: string;
}

/** A run as the cloud stores it (no device-only fields). */
export type RemoteRun = Omit<Run, "hasVideo" | "dirty" | "pushed" | "remoteAt" | "upload" | "deleted"> & { ownerId: string };

export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/;
export const normaliseUsername = (s: string) => s.trim().toLowerCase();

export const PENALTY_SECONDS: Record<MarkType, number> = { split: 0, pen2: 2, pen50: 50 };

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // very old browsers: good enough for a local key
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
