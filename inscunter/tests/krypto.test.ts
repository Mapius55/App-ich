import { describe, expect, it } from "vitest";
import { ableiten, ausschliessen, bindung, einschliessen, entschluesseln, neuesPaar, verschluesseln } from "../src/infra/krypto";

describe("Ende-zu-Ende-Verschlüsselung", () => {
  it("leitet aus demselben Passwort immer dasselbe ab, und Anmeldung und Tresor sind verschieden", async () => {
    const a = await ableiten("Bergbahn 1907", "Lea@Example.ch", 1000);
    const b = await ableiten("Bergbahn 1907", "lea@example.ch", 1000);
    const c = await ableiten("Bergbahn 1908", "lea@example.ch", 1000);
    expect(a.anmelden).toBe(b.anmelden);
    expect(a.anmelden).not.toBe(c.anmelden);
    expect(a.anmelden).not.toContain("Bergbahn");
    expect(Buffer.from(a.tresor).toString("base64")).not.toBe(Buffer.from(a.anmelden, "base64url").toString("base64"));
  });

  it("öffnet das Backup nur mit dem richtigen Passwort", async () => {
    const paar = neuesPaar();
    const richtig = await ableiten("Bergbahn 1907", "lea@example.ch", 1000);
    const falsch = await ableiten("Bergbahn 1908", "lea@example.ch", 1000);
    const box = await einschliessen(paar.sk, richtig.tresor);
    expect(box).toMatch(/^[A-Za-z0-9_-]{40,4000}$/);
    expect(paar.pk).toMatch(/^[A-Za-z0-9_-]{100,2000}$/);
    expect(await ausschliessen(box, richtig.tresor)).toBe(paar.sk);
    expect(await ausschliessen(box, falsch.tresor)).toBeNull();
  });

  it("nur die Empfänger lesen eine Nachricht, und nur im eigenen Gespräch", async () => {
    const lea = neuesPaar(), tim = neuesPaar(), zoe = neuesPaar();
    const aad = bindung("t:klettern", "n_abc");
    const inhalt = await verschluesseln("Treffpunkt beim Eingang?", [{ an: "lea", pk: lea.pk }, { an: "tim", pk: tim.pk }], aad);
    expect(JSON.stringify(inhalt)).not.toContain("Treffpunkt");
    expect(await entschluesseln(inhalt, "lea", lea.sk, aad)).toBe("Treffpunkt beim Eingang?");
    expect(await entschluesseln(inhalt, "tim", tim.sk, aad)).toBe("Treffpunkt beim Eingang?");
    // Zoe ist nicht dabei, und mit Tims Umschlag kommt sie auch nicht weiter.
    expect(await entschluesseln(inhalt, "zoe", zoe.sk, aad)).toBeNull();
    expect(await entschluesseln({ ...inhalt, u: [{ ...inhalt.u[1], an: "zoe" }] }, "zoe", zoe.sk, aad)).toBeNull();
    // In ein anderes Gespräch verschoben oder verändert: Sie lässt sich nicht mehr öffnen.
    expect(await entschluesseln(inhalt, "lea", lea.sk, bindung("t:anderes", "n_abc"))).toBeNull();
    const c = Buffer.from(inhalt.c, "base64url");
    c[0] ^= 1;
    expect(await entschluesseln({ ...inhalt, c: c.toString("base64url") }, "lea", lea.sk, aad)).toBeNull();
    expect(await entschluesseln("unsinn", "lea", lea.sk, aad)).toBeNull();
  });
});
