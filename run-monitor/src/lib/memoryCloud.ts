// A cloud that lives in memory. It follows the same rules as the real one
// (who may see, change and delete what), so the sync logic can be tested with
// several accounts and devices, and the app can be shown without a server.

import { CloudError, type Cloud, type RunHead } from "./cloud";
import { normaliseUsername, uid, type Group, type RemoteRun, type Session } from "./types";

interface User {
  id: string;
  username: string;
  password: string;
  name: string;
}

interface GroupRow {
  id: string;
  name: string;
  code: string;
  /** user id → role, in joining order */
  members: Map<string, "admin" | "member">;
}

export class MemoryServer {
  users = new Map<string, User>();
  groups = new Map<string, GroupRow>();
  runs = new Map<string, RemoteRun>();
  files = new Map<string, Blob>();
  /** set to true to make every request fail like a lost connection */
  offline = false;
  private tick = 0;

  /** strictly increasing change times, like the database's clock */
  stamp(): string {
    this.tick += 1;
    return new Date(Date.UTC(2026, 0, 1) + this.tick * 1000).toISOString();
  }

  isMember(groupId: string | null, userId: string): boolean {
    return !!groupId && !!this.groups.get(groupId)?.members.has(userId);
  }

  toGroup(g: GroupRow): Group {
    return {
      id: g.id,
      name: g.name,
      code: g.code,
      members: [...g.members].map(([userId, role]) => ({ userId, role, name: this.users.get(userId)?.name ?? "" })),
    };
  }

  leave(g: GroupRow, userId: string) {
    g.members.delete(userId);
    // whoever leaves takes their runs out of the group
    for (const [id, r] of this.runs)
      if (r.ownerId === userId && r.groupId === g.id) this.runs.set(id, { ...r, groupId: null, updatedAt: this.stamp() });
    if (g.members.size === 0) {
      this.groups.delete(g.id);
      for (const [id, r] of this.runs) if (r.groupId === g.id) this.runs.set(id, { ...r, groupId: null, updatedAt: this.stamp() });
    } else if (![...g.members.values()].includes("admin")) {
      const [first] = g.members.keys();
      g.members.set(first, "admin");
    }
  }
}

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join("");

export class MemoryCloud implements Cloud {
  private me: User | null = null;
  private watchers = new Set<(s: Session | null) => void>();

  constructor(readonly server: MemoryServer) {}

  private net() {
    if (this.server.offline) throw new CloudError("Keine Verbindung zur Cloud.", true);
  }

  private user(): User {
    this.net();
    if (!this.me) throw new CloudError("Die Anmeldung ist abgelaufen. Bitte neu anmelden.");
    return this.me;
  }

  private toSession = (u: User): Session => ({ userId: u.id, username: u.username, name: u.name });

  async session(): Promise<Session | null> {
    return this.me ? this.toSession(this.me) : null;
  }

  async signUp(username: string, password: string, name: string): Promise<Session> {
    this.net();
    const u = normaliseUsername(username);
    if ([...this.server.users.values()].some((x) => x.username === u)) throw new CloudError("Diesen Benutzernamen gibt es schon.");
    if (password.length < 6) throw new CloudError("Das Passwort braucht mindestens 6 Zeichen.");
    const user = { id: uid(), username: u, password, name: name.trim() };
    this.server.users.set(user.id, user);
    this.me = user;
    return this.toSession(user);
  }

  async signIn(username: string, password: string): Promise<Session> {
    this.net();
    const u = normaliseUsername(username);
    const user = [...this.server.users.values()].find((x) => x.username === u && x.password === password);
    if (!user) throw new CloudError("Benutzername oder Passwort stimmt nicht.");
    this.me = user;
    return this.toSession(user);
  }

  async signOut(): Promise<void> {
    this.me = null;
  }

  onSessionChange(cb: (s: Session | null) => void): () => void {
    this.watchers.add(cb);
    return () => this.watchers.delete(cb);
  }

  async rename(name: string): Promise<void> {
    this.user().name = name.trim();
  }

  async deleteAccount(): Promise<void> {
    const me = this.user();
    for (const g of [...this.server.groups.values()]) if (g.members.has(me.id)) this.server.leave(g, me.id);
    for (const [id, r] of this.server.runs) if (r.ownerId === me.id) this.server.runs.delete(id);
    for (const path of [...this.server.files.keys()]) if (path.startsWith(`${me.id}/`)) this.server.files.delete(path);
    this.server.users.delete(me.id);
    this.me = null;
  }

  async listGroups(): Promise<Group[]> {
    const me = this.user();
    return [...this.server.groups.values()].filter((g) => g.members.has(me.id)).map((g) => this.server.toGroup(g));
  }

  async createGroup(name: string): Promise<Group> {
    const me = this.user();
    const g: GroupRow = { id: uid(), name: name.trim(), code: newCode(), members: new Map([[me.id, "admin"]]) };
    this.server.groups.set(g.id, g);
    return this.server.toGroup(g);
  }

  async joinGroup(code: string): Promise<Group> {
    const me = this.user();
    const g = [...this.server.groups.values()].find((x) => x.code === code.trim().toUpperCase());
    if (!g) throw new CloudError("Diesen Code gibt es nicht.");
    if (!g.members.has(me.id)) g.members.set(me.id, "member");
    return this.server.toGroup(g);
  }

  async leaveGroup(groupId: string): Promise<void> {
    const me = this.user();
    const g = this.server.groups.get(groupId);
    if (g?.members.has(me.id)) this.server.leave(g, me.id);
  }

  async removeMember(groupId: string, userId: string): Promise<void> {
    const me = this.user();
    const g = this.server.groups.get(groupId);
    if (!g || g.members.get(me.id) !== "admin") throw new CloudError("Das darf nur, wer die Gruppe verwaltet.");
    if (g.members.has(userId)) this.server.leave(g, userId);
  }

  private canSee(r: RemoteRun, userId: string): boolean {
    return r.ownerId === userId || this.server.isMember(r.groupId, userId);
  }

  async listRunHeads(): Promise<RunHead[]> {
    const me = this.user();
    return [...this.server.runs.values()].filter((r) => this.canSee(r, me.id)).map((r) => ({ id: r.id, updatedAt: r.updatedAt }));
  }

  async fetchRuns(ids: string[]): Promise<RemoteRun[]> {
    const me = this.user();
    return ids
      .map((id) => this.server.runs.get(id))
      .filter((r): r is RemoteRun => !!r && this.canSee(r, me.id))
      .map((r) => structuredClone(r));
  }

  async upsertRun(run: RemoteRun): Promise<string> {
    const me = this.user();
    const before = this.server.runs.get(run.id);
    if (run.ownerId !== me.id || (before && before.ownerId !== me.id)) throw new CloudError("Dafür fehlt die Berechtigung.");
    if (run.groupId && !this.server.isMember(run.groupId, me.id)) throw new CloudError("Dafür fehlt die Berechtigung.");
    const updatedAt = this.server.stamp();
    this.server.runs.set(run.id, { ...structuredClone(run), updatedAt });
    return updatedAt;
  }

  async deleteRun(id: string): Promise<void> {
    const me = this.user();
    const r = this.server.runs.get(id);
    if (r && r.ownerId === me.id) this.server.runs.delete(id);
  }

  async uploadVideo(path: string, blob: Blob, onProgress: (fraction: number) => void): Promise<void> {
    const me = this.user();
    if (!path.startsWith(`${me.id}/`)) throw new CloudError("Dafür fehlt die Berechtigung.");
    onProgress(0.5);
    this.net();
    this.server.files.set(path, blob);
    onProgress(1);
  }

  async removeVideos(paths: string[]): Promise<void> {
    const me = this.user();
    for (const p of paths) if (p.startsWith(`${me.id}/`)) this.server.files.delete(p);
  }

  async videoUrl(path: string): Promise<string> {
    const me = this.user();
    const blob = this.server.files.get(path);
    const run = [...this.server.runs.values()].find((r) => r.videoPath === path);
    const mine = path.startsWith(`${me.id}/`);
    if (!blob || (!mine && !(run && this.canSee(run, me.id)))) throw new CloudError("Das Video lässt sich nicht laden.");
    return typeof URL.createObjectURL === "function" ? URL.createObjectURL(blob) : `memory://${path}`;
  }
}

/** For "?demo" on the development server: a club with two people and a few of their runs. */
export function demoCloud(): Cloud {
  const server = new MemoryServer();
  const reto = { id: uid(), username: "reto", password: "demo-reto", name: "Reto" };
  const lena = { id: uid(), username: "lena", password: "demo-lena", name: "Lena" };
  server.users.set(reto.id, reto);
  server.users.set(lena.id, lena);
  const g: GroupRow = {
    id: uid(),
    name: "Kanu Club Demo",
    code: "DEMO26",
    members: new Map<string, "admin" | "member">([
      [reto.id, "admin"],
      [lena.id, "member"],
    ]),
  };
  server.groups.set(g.id, g);
  const hour = 3600_000;
  const base = Date.now() - 26 * hour;
  const mk = (owner: string, athlete: string, at: number, run: number, splits: number[], pens: [number, "pen2" | "pen50"][]) => {
    const start = 4200;
    const r: RemoteRun = {
      id: uid(),
      ownerId: owner,
      groupId: g.id,
      athlete,
      recordedAt: new Date(at).toISOString(),
      durationMs: start + run + 5000,
      startMs: start,
      finishMs: start + run,
      marks: [
        ...splits.map((s) => ({ id: uid(), type: "split" as const, t: start + s })),
        ...pens.map(([t, type]) => ({ id: uid(), type, t: start + t })),
      ].sort((x, y) => x.t - y.t),
      note: "",
      mime: "video/mp4",
      sizeBytes: 0,
      thumb: null,
      videoPath: null,
      updatedAt: server.stamp(),
    };
    server.runs.set(r.id, r);
  };
  mk(reto.id, "Lena", base, 96_420, [31_200, 63_900], [[44_100, "pen2"]]);
  mk(reto.id, "Jonas", base + 6 * 60_000, 101_870, [33_050, 67_400], []);
  mk(lena.id, "Reto", base + 14 * 60_000, 93_310, [30_400, 61_700], [[20_000, "pen2"], [71_500, "pen50"]]);
  return new MemoryCloud(server);
}
