// Altersgruppen: Wer 14 bis 17 ist, sieht und betritt keine Treffen nur für Erwachsene, und umgekehrt.

import { describe, expect, it } from "vitest";
import { createContext, createMeetup, currentWorld, join, register, setAlter, type AppContext } from "../src/app/actions";
import type { Remote } from "../src/app/ports";
import { createStore } from "../src/app/store";
import { buildSeed } from "../src/data/seed";
import { fuerSatz } from "../src/domain/rules";
import type { Altersgruppe } from "../src/domain/types";
import { createHasher } from "../src/infra/passwort";
import { createMemoryPersistence } from "../src/infra/persistence";

const NOW = new Date(2026, 11, 3, 10, 0);
const FOTO = { kind: "photo" as const, url: "media/r02.jpg" };

/** Die Beispiel-Welt mit zwei Treffen, die nur für eine Gruppe sind. */
function welt() {
  const w = buildSeed(NOW);
  const vorlage = Object.values(w.meetups).find((m) => new Date(m.start) > NOW && m.attendeeIds.length < m.capacity - 1)!;
  w.meetups.t_jung = { ...vorlage, id: "t_jung", title: "Pingpong nach der Schule", fuer: "u18", attendeeIds: [] };
  w.meetups.t_alt = { ...vorlage, id: "t_alt", title: "Feierabend am See", fuer: "ab18", attendeeIds: [] };
  return w;
}

async function mit(alter?: Altersgruppe): Promise<AppContext> {
  const persistence = createMemoryPersistence();
  const app = createContext({ store: createStore(persistence, undefined, 0), persistence, hasher: createHasher(globalThis.crypto, { "pbkdf2-sha256": 200, "sha256-iter": 20 }), seed: welt(), clock: () => NOW });
  const r = await register(app, { email: "a@beispiel.ch", username: "alter_test", password: "lange genug hier", alter });
  expect(r.ok).toBe(true);
  return app;
}

describe("Altersgruppen", () => {
  it("14 bis 17: sieht Treffen für alle und für Gleichaltrige, nicht für Erwachsene", async () => {
    const app = await mit("u18");
    const w = currentWorld(app);
    expect(w.meetups.t_jung).toBeDefined();
    expect(w.meetups.t_alt).toBeUndefined();
    expect(join(app, "t_jung")).toBe("dabei");
  });

  it("ab 18: sieht keine Treffen für 14- bis 17-Jährige", async () => {
    const app = await mit("ab18");
    const w = currentWorld(app);
    expect(w.meetups.t_jung).toBeUndefined();
    expect(w.meetups.t_alt).toBeDefined();
    expect(join(app, "t_alt")).toBe("dabei");
  });

  it("ohne Angabe: keine Gruppen-Treffen; einmal angeben, dann bleibt es", async () => {
    const app = await mit();
    expect(currentWorld(app).meetups.t_jung).toBeUndefined();
    setAlter(app, "u18");
    expect(app.store.getState().alter).toBe("u18");
    setAlter(app, "ab18");
    expect(app.store.getState().alter).toBe("u18");
    expect(currentWorld(app).meetups.t_jung).toBeDefined();
  });

  it("ein Gast sieht alle, kann aber nicht zusagen", () => {
    const persistence = createMemoryPersistence();
    const app = createContext({ store: createStore(persistence, undefined, 0), persistence, hasher: createHasher(globalThis.crypto, { "pbkdf2-sha256": 200, "sha256-iter": 20 }), seed: welt(), clock: () => NOW });
    expect(currentWorld(app).meetups.t_jung).toBeDefined();
    expect(currentWorld(app).meetups.t_alt).toBeDefined();
    expect(join(app, "t_jung")).toBe("gast");
  });

  it("einladen nur für die eigene Gruppe, nie für eine fremde", async () => {
    const app = await mit("u18");
    const eigene = createMeetup(app, { title: "Skaten", start: new Date(2026, 11, 5, 17), durationMin: 90, place: "Skatepark", region: "Chur", capacity: 5, cover: FOTO, fuer: "u18" });
    expect(eigene?.fuer).toBe("u18");
    const fremde = createMeetup(app, { title: "Bar", start: new Date(2026, 11, 5, 20), durationMin: 90, place: "Bar", region: "Chur", capacity: 5, cover: FOTO, fuer: "ab18" });
    expect(fremde?.fuer).toBeUndefined();
  });

  it("schickt die Gruppe zum Server: beim Konto und beim Treffen", async () => {
    const zeilen: [string, Record<string, unknown>][] = [];
    const persistence = createMemoryPersistence();
    const app = createContext({ store: createStore(persistence, undefined, 0), persistence, hasher: createHasher(globalThis.crypto, { "pbkdf2-sha256": 200, "sha256-iter": 20 }), seed: welt(), clock: () => NOW });
    const remote = {
      usernameFree: async () => true,
      signUp: async () => ({ id: "11111111-1111-4111-8111-111111111111", email: "a@beispiel.ch" }),
      insert: async (t: string, row: Record<string, unknown>) => void zeilen.push([t, row]),
      world: async () => {
        throw new Error("offline");
      },
    };
    app.remote = remote as unknown as Remote;
    await register(app, { email: "a@beispiel.ch", username: "alter_server", password: "lange genug hier", alter: "u18" }).catch(() => undefined);
    expect(zeilen.find(([t]) => t === "alter_angabe")?.[1]).toEqual({ gruppe: "u18" });
  });

  it("sagt, warum eine Zusage nicht geht", () => {
    expect(fuerSatz("u18", "ab18")).toBe("Dieses Treffen ist nur für 14- bis 17-Jährige.");
    expect(fuerSatz("ab18", "u18")).toBe("Dieses Treffen ist nur für Erwachsene.");
    expect(fuerSatz("u18")).toContain("wie alt du bist");
  });
});
