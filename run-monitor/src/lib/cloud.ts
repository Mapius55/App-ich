// The cloud as the app sees it. One interface, so the sync logic can be tested
// against a fake and the app runs without any cloud at all.

import type { Group, RemoteRun, Session } from "./types";

export interface RunHead {
  id: string;
  updatedAt: string;
}

export interface Cloud {
  session(): Promise<Session | null>;
  signUp(username: string, password: string, name: string): Promise<Session>;
  signIn(username: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
  /** Called when the session ends or changes behind the app's back (expired, other tab). */
  onSessionChange(cb: (s: Session | null) => void): () => void;
  rename(name: string): Promise<void>;
  /** Removes the account with all its runs and films. */
  deleteAccount(): Promise<void>;

  listGroups(): Promise<Group[]>;
  createGroup(name: string): Promise<Group>;
  joinGroup(code: string): Promise<Group>;
  leaveGroup(groupId: string): Promise<void>;
  removeMember(groupId: string, userId: string): Promise<void>;

  /** id and change time of every run this account may see */
  listRunHeads(): Promise<RunHead[]>;
  fetchRuns(ids: string[]): Promise<RemoteRun[]>;
  /** Writes a run and returns the change time the cloud gave it. */
  upsertRun(run: RemoteRun): Promise<string>;
  deleteRun(id: string): Promise<void>;

  uploadVideo(path: string, blob: Blob, onProgress: (fraction: number) => void): Promise<void>;
  removeVideos(paths: string[]): Promise<void>;
  /** A link that plays or downloads the film for the next hours. */
  videoUrl(path: string): Promise<string>;
}

/** Error with a message that can be shown to a person as it is. */
export class CloudError extends Error {
  constructor(
    message: string,
    /** true when trying again later can help (no network, server busy) */
    readonly temporary = false,
  ) {
    super(message);
    this.name = "CloudError";
  }
}

export const videoExtension = (mime: string) =>
  mime.includes("mp4") ? "mp4" : mime.includes("quicktime") ? "mov" : mime.includes("webm") ? "webm" : "mp4";

export const videoPathFor = (userId: string, runId: string, mime: string) => `${userId}/${runId}.${videoExtension(mime)}`;
