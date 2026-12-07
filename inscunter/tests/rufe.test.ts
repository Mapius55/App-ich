// Rufe aufs Telefon: Einschalten trägt das Gerät beim Server ein, Ausschalten und Abmelden tragen es wieder aus.
// Der Browser und der Server sind hier nachgebaut: geprüft wird, was die App ihnen sagt.

import { describe, expect, it } from "vitest";
import { createContext, register, signOut, type AppContext } from "../src/app/actions";
import { rufeAus, rufeEin, rufeStand } from "../src/app/rufe";
import type { Remote, Rufe, RufeAbo, RufeLage } from "../src/app/ports";
import { initialState } from "../src/app/state";
import { createStore } from "../src/app/store";
import { ITERATED, PBKDF2, createHasher } from "../src/infra/passwort";
import { createMemoryPersistence } from "../src/infra/persistence";

const ABO: RufeAbo = { endpoint: "https://push.beispiel.ch/abc", p256dh: "B".repeat(87), auth: "a".repeat(22) };

/** Ein Browser, der erlaubt oder ablehnt. */
function browser(erlaubt: boolean): Rufe & { abo: RufeAbo | null; fragen: number } {
  const b = {
    abo: null as RufeAbo | null,
    fragen: 0,
    async lage(): Promise<RufeLage> {
      return b.abo ? "an" : erlaubt ? "aus" : "abgelehnt";
    },
    async anmelden() {
      b.fragen++;
      if (!erlaubt) throw new Error("nicht erlaubt");
      b.abo = ABO;
      return ABO;
    },
    async abmelden() {
      const e = b.abo?.endpoint;
      b.abo = null;
      return e;
    },
  };
  return b;
}

/** Ein Server, der aufschreibt, was die App eintragen und austragen will. */
function server() {
  const log: string[] = [];
  const r = {
    async insert(table: string, row: Record<string, unknown>) {
      log.push(`+${table}:${String(row.endpoint)}`);
    },
    async remove(table: string, match: Record<string, unknown>) {
      log.push(`-${table}:${String(match.endpoint)}`);
    },
    async signOut() {
      log.push("abgemeldet");
    },
    async world() {
      throw new Error("hier nicht gebraucht");
    },
  };
  return { remote: r as unknown as Remote, log };
}

async function mitKonto(erlaubt = true): Promise<{ app: AppContext; b: ReturnType<typeof browser>; log: string[] }> {
  const persistence = createMemoryPersistence();
  const store = createStore(persistence, initialState(), 0);
  const app = createContext({ store, persistence, hasher: createHasher(globalThis.crypto, { [PBKDF2]: 200, [ITERATED]: 20 }), clock: () => new Date(2026, 11, 7, 10) });
  await register(app, { email: "ruf@beispiel.ch", username: "ruf_test", password: "eine stunde vorher" });
  const b = browser(erlaubt);
  const s = server();
  app.remote = s.remote;
  app.rufe = b;
  return { app, b, log: s.log };
}

describe("Rufe aufs Telefon", () => {
  it("einschalten trägt das Gerät ein, ausschalten trägt es aus", async () => {
    const { app, b, log } = await mitKonto();
    expect(await rufeStand(app)).toBe("aus");
    expect(await rufeEin(app)).toBe("an");
    expect(log).toEqual([`+rufe_abos:${ABO.endpoint}`]);
    expect(await rufeAus(app)).toBe("aus");
    expect(log).toEqual([`+rufe_abos:${ABO.endpoint}`, `-rufe_abos:${ABO.endpoint}`]);
    expect(b.abo).toBeNull();
  });

  it("abgelehnt: nichts wird eingetragen, die App sagt warum", async () => {
    const { app, log } = await mitKonto(false);
    expect(await rufeEin(app)).toBe("abgelehnt");
    expect(log).toEqual([]);
  });

  it("abmelden trägt das Gerät aus, bevor das Konto zugeht", async () => {
    const { app, b, log } = await mitKonto();
    await rufeEin(app);
    await signOut(app);
    expect(log).toEqual([`+rufe_abos:${ABO.endpoint}`, `-rufe_abos:${ABO.endpoint}`, "abgemeldet"]);
    expect(b.abo).toBeNull();
  });

  it("ohne Konto ruft nichts", async () => {
    const persistence = createMemoryPersistence();
    const app = createContext({ store: createStore(persistence, initialState(), 0), persistence, hasher: createHasher(globalThis.crypto, { [PBKDF2]: 200, [ITERATED]: 20 }), clock: () => new Date() });
    app.rufe = browser(true);
    expect(await rufeStand(app)).toBe("geht-nicht");
  });
});
