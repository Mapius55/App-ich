// «Nur deine Leute»: ein Treffen, das nur sieht, wer den Link hat. Der Link ist der Schlüssel, darum ist er lang.

import { describe, expect, it } from "vitest";
import { createContext, createMeetup, register, type AppContext } from "../src/app/actions";
import type { Remote, Snapshot } from "../src/app/ports";
import { createStore } from "../src/app/store";
import { splitSnapshot } from "../src/app/sync";
import { neuHierSatz, placesLeft } from "../src/domain/rules";
import { buildSeed } from "../src/data/seed";
import { createHasher } from "../src/infra/passwort";
import { createMemoryPersistence } from "../src/infra/persistence";

const NOW = new Date(2026, 11, 3, 10, 0);
const FOTO = { kind: "photo" as const, url: "media/r02.jpg" };
const ENTWURF = { title: "Pingpong beim Schulhaus", start: new Date(2026, 11, 5, 17), durationMin: 90, place: "Schulhaus Lachen", region: "Chur", capacity: 5, cover: FOTO };

function neu(): AppContext {
  const persistence = createMemoryPersistence();
  return createContext({ store: createStore(persistence, undefined, 0), persistence, hasher: createHasher(globalThis.crypto, { "pbkdf2-sha256": 200, "sha256-iter": 20 }), seed: buildSeed(NOW), clock: () => NOW });
}

describe("Nur deine Leute", () => {
  it("gibt einem privaten Treffen eine lange Kennung, die niemand errät", async () => {
    const app = neu();
    expect((await register(app, { email: "p@beispiel.ch", username: "privat_test", password: "lange genug hier" })).ok).toBe(true);
    const m = createMeetup(app, { ...ENTWURF, privat: true });
    expect(m?.privat).toBe(true);
    expect(m?.id.startsWith("m_")).toBe(true);
    // Der Server lehnt kürzere ab (Auslöser meetups_privat).
    expect(m!.id.length).toBeGreaterThanOrEqual(30);
    const zwei = createMeetup(app, { ...ENTWURF, privat: true });
    expect(zwei!.id).not.toBe(m!.id);
  });

  it("lässt ein offenes Treffen offen", async () => {
    const app = neu();
    await register(app, { email: "o@beispiel.ch", username: "offen_test", password: "lange genug hier" });
    const m = createMeetup(app, ENTWURF);
    expect(m?.privat).toBeUndefined();
  });

  it("schickt «privat» zum Server mit", async () => {
    const app = neu();
    const zeilen: [string, Record<string, unknown>][] = [];
    const remote = {
      usernameFree: async () => true,
      signUp: async () => ({ id: "11111111-1111-4111-8111-111111111111", email: "s@beispiel.ch" }),
      insert: async (t: string, row: Record<string, unknown>) => void zeilen.push([t, row]),
      world: async () => {
        throw new Error("offline");
      },
    };
    app.remote = remote as unknown as Remote;
    await register(app, { email: "s@beispiel.ch", username: "privat_server", password: "lange genug hier" }).catch(() => undefined);
    const m = createMeetup(app, { ...ENTWURF, privat: true });
    expect(m).not.toBeNull();
    for (let i = 0; i < 20 && !zeilen.some(([t]) => t === "meetups"); i++) await new Promise((r) => setTimeout(r, 5));
    const zeile = zeilen.find(([t]) => t === "meetups")?.[1];
    expect(zeile).toMatchObject({ id: m!.id, privat: true });
  });

  it("liest «privat» vom Server, und nur ein echtes true", () => {
    const treffen = (id: string, privat: unknown) => ({ id, host: "u-2", title: "Grillieren", start: NOW.toISOString(), with: ["u-2"], missed: [], privat });
    const snap: Snapshot = {
      now: NOW.toISOString(),
      me: null,
      users: [{ id: "u-2", username: "beat", name: "Beat", region: "Chur", followers: 0 }],
      reels: [],
      stories: [],
      meetups: [treffen("t_a", true), treffen("t_b", false), treffen("t_c", "ja")],
      comments: [],
      mine: null,
    };
    const { world } = splitSnapshot(snap);
    expect(world.meetups.t_a.privat).toBe(true);
    expect(world.meetups.t_b.privat).toBeUndefined();
    expect(world.meetups.t_c.privat).toBeUndefined();
  });

  it("zählt, wer ohne Konto über den Link zugesagt hat, und liest die Namen nur bei privaten", () => {
    const treffen = (id: string, privat: boolean) => ({ id, host: "u-2", title: "Pingpong", start: NOW.toISOString(), capacity: 4, with: ["u-2"], missed: [], privat, gaeste: ["Mia", "Noah"], neu_hier: 3 });
    const snap: Snapshot = { now: NOW.toISOString(), me: null, users: [{ id: "u-2", username: "lea", name: "Lea", region: "Chur", followers: 0 }], reels: [], stories: [], meetups: [treffen("t_p", true), treffen("t_o", false)], comments: [], mine: null };
    const { world } = splitSnapshot(snap);
    expect(world.meetups.t_p.gaeste).toEqual(["Mia", "Noah"]);
    expect(world.meetups.t_o.gaeste).toBeUndefined();
    expect(placesLeft(world.meetups.t_p)).toBe(1);
    expect(placesLeft(world.meetups.t_o)).toBe(3);
    expect(world.meetups.t_o.neuHier).toBe(3);
  });

  it("sagt, wer hier noch niemanden kennt, erst ab zwei und nie bei privaten", () => {
    expect(neuHierSatz({ neuHier: 1, attendeeIds: ["a", "b", "c"] })).toBe("");
    expect(neuHierSatz({ neuHier: 2, attendeeIds: ["a", "b", "c"] })).toBe("2 kennen hier noch niemanden.");
    expect(neuHierSatz({ neuHier: 3, attendeeIds: ["a", "b", "c"] })).toContain("Hier kennt sich noch niemand");
    expect(neuHierSatz({ neuHier: 3, attendeeIds: ["a", "b", "c"], privat: true })).toBe("");
  });
});
