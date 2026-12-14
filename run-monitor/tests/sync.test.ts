import { beforeEach, describe, expect, it } from "vitest";
import type { Cloud } from "../src/lib/cloud";
import { MemoryCloud, MemoryServer } from "../src/lib/memoryCloud";
import { syncOnce, type SyncReport } from "../src/lib/sync";
import type { Run, Session } from "../src/lib/types";

/** A phone: its own runs and films, signed in to the shared pretend cloud. */
class Device {
  runs = new Map<string, Run>();
  videos = new Map<string, Blob>();
  cloud: Cloud;
  me!: Session;
  autoUpload = true;
  maxUploadBytes = 1000;

  constructor(server: MemoryServer) {
    this.cloud = new MemoryCloud(server);
  }

  async signUp(name: string) {
    this.me = await this.cloud.signUp(name.toLowerCase(), "geheim1", name);
    return this;
  }
  async signIn(name: string) {
    this.me = await this.cloud.signIn(name.toLowerCase(), "geheim1");
    return this;
  }

  film(id: string, over: Partial<Run> = {}, bytes = 10): Run {
    const run: Run = {
      id,
      ownerId: null,
      groupId: null,
      athlete: "Lena",
      recordedAt: `2026-12-14T10:00:${String(this.runs.size).padStart(2, "0")}.000Z`,
      durationMs: 100_000,
      startMs: 4000,
      finishMs: 98_000,
      marks: [],
      note: "",
      mime: "video/mp4",
      sizeBytes: bytes,
      thumb: null,
      videoPath: null,
      updatedAt: new Date().toISOString(),
      hasVideo: true,
      dirty: true,
      pushed: false,
      remoteAt: null,
      upload: "none",
      ...over,
    };
    this.runs.set(id, run);
    this.videos.set(id, new Blob([new Uint8Array(bytes)], { type: "video/mp4" }));
    return run;
  }

  edit(id: string, patch: Partial<Run>) {
    const r = this.runs.get(id)!;
    this.runs.set(id, { ...r, ...patch, dirty: true, updatedAt: `${new Date().toISOString()}-${Math.random()}` });
  }

  async sync(): Promise<SyncReport> {
    const groups = await this.cloud.listGroups().catch(() => []);
    return syncOnce({
      cloud: this.cloud,
      me: this.me,
      groupIds: new Set(groups.map((g) => g.id)),
      runs: () => [...this.runs.values()],
      put: async (run) => void this.runs.set(run.id, run),
      drop: async (id) => {
        this.runs.delete(id);
        this.videos.delete(id);
      },
      video: async (id) => this.videos.get(id),
      autoUpload: this.autoUpload,
      maxUploadBytes: this.maxUploadBytes,
      progress: () => undefined,
    });
  }
}

let server: MemoryServer;
beforeEach(() => {
  server = new MemoryServer();
});

describe("a filmed run goes to the cloud by itself", () => {
  it("takes over a run filmed before signing in, sends it and uploads the film", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.film("r1");
    const report = await phone.sync();
    expect(report.error).toBeNull();
    const local = phone.runs.get("r1")!;
    expect(local.ownerId).toBe(phone.me.userId);
    expect(local.dirty).toBe(false);
    expect(local.upload).toBe("done");
    expect(local.videoPath).toBe(`${phone.me.userId}/r1.mp4`);
    expect(server.runs.get("r1")?.videoPath).toBe(local.videoPath);
    expect(server.files.has(local.videoPath!)).toBe(true);
  });

  it("shows up on the same person's second device, film still in the cloud", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.film("r1");
    await phone.sync();
    const tablet = await new Device(server).signIn("Reto");
    await tablet.sync();
    const got = tablet.runs.get("r1")!;
    expect(got.hasVideo).toBe(false);
    expect(got.videoPath).toBe(`${phone.me.userId}/r1.mp4`);
    expect(got.upload).toBe("done");
    expect(got.pushed).toBe(true);
  });

  it("keeps a film that is too big on the device and still saves the times", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.film("big", {}, 5000);
    const report = await phone.sync();
    expect(report.error).toBeNull();
    expect(phone.runs.get("big")!.upload).toBe("toobig");
    expect(server.runs.has("big")).toBe(true);
    expect(server.files.size).toBe(0);
    expect(phone.videos.has("big")).toBe(true);
  });

  it("waits for a tap when automatic upload is off", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.autoUpload = false;
    phone.film("r1");
    await phone.sync();
    expect(server.runs.has("r1")).toBe(true);
    expect(server.files.size).toBe(0);
    phone.runs.set("r1", { ...phone.runs.get("r1")!, upload: "queued" });
    await phone.sync();
    expect(server.files.size).toBe(1);
  });
});

describe("a group shares runs", () => {
  async function club() {
    const reto = await new Device(server).signUp("Reto");
    const lena = await new Device(server).signUp("Lena");
    const g = await reto.cloud.createGroup("Kanu Club");
    await lena.cloud.joinGroup(g.code);
    return { reto, lena, g };
  }

  it("delivers a shared run to the other members, and only shared ones", async () => {
    const { reto, lena, g } = await club();
    reto.film("shared", { groupId: g.id });
    reto.film("private");
    await reto.sync();
    await lena.sync();
    expect([...lena.runs.keys()]).toEqual(["shared"]);
    expect(lena.runs.get("shared")!.ownerId).toBe(reto.me.userId);
    expect(await lena.cloud.videoUrl(lena.runs.get("shared")!.videoPath!)).toContain("");
    await expect(lena.cloud.videoUrl(`${reto.me.userId}/private.mp4`)).rejects.toThrow();
  });

  it("carries a corrected penalty to everyone", async () => {
    const { reto, lena, g } = await club();
    reto.film("r1", { groupId: g.id });
    await reto.sync();
    await lena.sync();
    reto.edit("r1", { marks: [{ id: "m", type: "pen50", t: 50_000 }] });
    await reto.sync();
    await lena.sync();
    expect(lena.runs.get("r1")!.marks).toEqual([{ id: "m", type: "pen50", t: 50_000 }]);
  });

  it("removes a deleted run and its film everywhere", async () => {
    const { reto, lena, g } = await club();
    reto.film("r1", { groupId: g.id });
    await reto.sync();
    await lena.sync();
    reto.runs.set("r1", { ...reto.runs.get("r1")!, deleted: true, dirty: true, hasVideo: false });
    reto.videos.delete("r1");
    await reto.sync();
    expect(reto.runs.has("r1")).toBe(false);
    expect(server.runs.has("r1")).toBe(false);
    expect(server.files.size).toBe(0);
    await lena.sync();
    expect(lena.runs.has("r1")).toBe(false);
  });

  it("never lets a member's device send changes to someone else's run", async () => {
    const { reto, lena, g } = await club();
    reto.film("r1", { groupId: g.id });
    await reto.sync();
    await lena.sync();
    lena.edit("r1", { athlete: "geändert" });
    await lena.sync();
    expect(server.runs.get("r1")!.athlete).toBe("Lena");
  });

  it("takes the own runs out of a group that was left", async () => {
    const { reto, lena, g } = await club();
    lena.film("mine", { groupId: g.id });
    await lena.sync();
    await reto.sync();
    expect(reto.runs.has("mine")).toBe(true);
    await lena.cloud.leaveGroup(g.id);
    await reto.sync();
    expect(reto.runs.has("mine")).toBe(false);
    await lena.sync();
    expect(lena.runs.get("mine")!.groupId).toBeNull();
    // an edit made while the phone still believed in the old group goes through as private
    lena.edit("mine", { athlete: "Lena M.", groupId: g.id });
    const report = await lena.sync();
    expect(report.error).toBeNull();
    expect(server.runs.get("mine")!.groupId).toBeNull();
    expect(server.runs.get("mine")!.athlete).toBe("Lena M.");
  });
});

describe("nothing gets lost", () => {
  it("survives a sync without connection and catches up afterwards", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.film("r1");
    server.offline = true;
    const report = await phone.sync();
    expect(report.error).toBe("Keine Verbindung zur Cloud.");
    expect(phone.runs.get("r1")!.dirty).toBe(true);
    expect(phone.videos.has("r1")).toBe(true);
    server.offline = false;
    await phone.sync();
    expect(server.files.size).toBe(1);
    expect(phone.runs.get("r1")!.dirty).toBe(false);
  });

  it("does not overwrite a change made on the device with an older state from the cloud", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.film("r1");
    await phone.sync();
    const tablet = await new Device(server).signIn("Reto");
    await tablet.sync();
    tablet.edit("r1", { athlete: "Tablet" });
    phone.edit("r1", { athlete: "Phone" });
    await phone.sync();
    await tablet.sync();
    // the tablet's edit was made later and sent later: it stands, on both
    expect(server.runs.get("r1")!.athlete).toBe("Tablet");
    await phone.sync();
    expect(phone.runs.get("r1")!.athlete).toBe("Tablet");
  });

  it("never throws away the only copy of a film", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.autoUpload = false;
    phone.film("r1");
    await phone.sync();
    // the row disappears from the cloud (deleted on another device), the film exists only here
    server.runs.delete("r1");
    await phone.sync();
    expect(phone.runs.has("r1")).toBe(true);
    expect(phone.videos.has("r1")).toBe(true);
  });

  it("leaves another account's unsent runs alone on a shared phone", async () => {
    const phone = await new Device(server).signUp("Reto");
    phone.film("retos");
    await phone.sync();
    phone.edit("retos", { athlete: "noch nicht gesendet" });
    await phone.cloud.signOut();
    await phone.signUp("Lena");
    await phone.sync();
    expect(server.runs.get("retos")!.athlete).toBe("Lena");
    expect(server.runs.get("retos")!.ownerId).not.toBe(phone.me.userId);
    expect(phone.runs.get("retos")!.dirty).toBe(true);
  });

  it("keeps an edit that happens while the run is on its way", async () => {
    const phone = await new Device(server).signUp("Reto");
    // without the upload, which would send the run a second time and take the edit along
    phone.autoUpload = false;
    phone.film("r1");
    const real = phone.cloud.upsertRun.bind(phone.cloud);
    let first = true;
    phone.cloud.upsertRun = async (run) => {
      const at = await real(run);
      if (first) {
        first = false;
        phone.edit("r1", { athlete: "während dem Senden" });
      }
      return at;
    };
    await phone.sync();
    expect(phone.runs.get("r1")!.dirty).toBe(true);
    await phone.sync();
    expect(server.runs.get("r1")!.athlete).toBe("während dem Senden");
    expect(phone.runs.get("r1")!.dirty).toBe(false);
  });
});
