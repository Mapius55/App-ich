// Konto und Stories: E-Mail-Adresse, Benutzername, Passwort; anmelden, abmelden, löschen;
// und was 24 Stunden lang oben auf «Start» steht.

import { beforeEach, describe, expect, it } from "vitest";
import { ME, type Media, type Story } from "../src/domain/types";
import { cleanUsername, emailError, firstUnseen, isStoryLive, nameError, passwordError, storyRows, usernameError } from "../src/domain/rules";
import {
  deleteAccount,
  deleteStory,
  currentWorld,
  login,
  openSession,
  postReel,
  postStory,
  register,
  seeStory,
  setAbout,
  setAvatar,
  setName,
  setStop,
  setTourDone,
  signOut,
  storeBlob,
  toggleLike,
  createContext,
  type AppContext,
} from "../src/app/actions";
import { initialState } from "../src/app/state";
import { createStore, stateKey } from "../src/app/store";
import { CREDITS, buildSeed } from "../src/data/seed";
import { ITERATED, PBKDF2, createHasher, sha256 } from "../src/infra/passwort";
import { createMemoryPersistence } from "../src/infra/persistence";

const NOW = new Date(2026, 11, 3, 10, 0);
const FOTO: Media = { kind: "photo", url: "r02.jpg" };
const RUNDEN = { [PBKDF2]: 200, [ITERATED]: 20 };
const hasher = createHasher(globalThis.crypto, RUNDEN);
const MARTA = { email: "Marta@Beispiel.ch ", username: "@Marta.B", password: "kaffee-um-zehn" };
const LENA = { email: "lena@beispiel.ch", username: "lena_7", password: "nebel im abstieg" };
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

function neu(): AppContext {
  const persistence = createMemoryPersistence();
  return createContext({ store: createStore(persistence, undefined, 0), persistence, hasher, seed: buildSeed(NOW), clock: () => NOW });
}
/** Was beim Zeigen herauskam: das Gezeigte, oder null, wenn es nicht ging. */
async function gezeigt<T>(p: Promise<{ ok: true; item: T } | { ok: false; error: string }>): Promise<T | null> {
  const r = await p;
  return r.ok ? r.item : null;
}
const stand = (app: AppContext) => app.store.getState();

let app: AppContext;
beforeEach(() => {
  app = neu();
});

describe("Was ein Konto braucht", () => {
  it("prüft die E-Mail-Adresse", () => {
    expect(emailError("")).toMatch(/fehlt/);
    for (const falsch of ["marta", "marta@", "marta@beispiel", "@beispiel.ch", "ma rta@beispiel.ch", "marta@beispiel..ch"]) expect(emailError(falsch), falsch).not.toBe("");
    for (const gut of ["marta@beispiel.ch", " Marta.B+inscunter@Post.Beispiel.CH "]) expect(emailError(gut), gut).toBe("");
  });
  it("prüft den Benutzernamen: 3 bis 20 Zeichen, klein, ohne Umlaut und Leerzeichen", () => {
    expect(cleanUsername(" @Marta.B ")).toBe("marta.b");
    for (const falsch of ["ab", "a".repeat(21), "märta", "marta b", ".marta", "marta!"]) expect(usernameError(falsch), falsch).not.toBe("");
    for (const gut of ["abc", "marta.b", "lena_7", "@Nina.C", "a".repeat(20)]) expect(usernameError(gut), gut).toBe("");
  });
  it("verlangt acht Zeichen fürs Passwort und einen Namen fürs Profil", () => {
    expect(passwordError("1234567")).not.toBe("");
    expect(passwordError("12345678")).toBe("");
    expect(nameError(" a ")).not.toBe("");
    expect(nameError("Marta")).toBe("");
  });
});

describe("Passwort", () => {
  it("rechnet SHA-256 richtig (Prüfwerte aus FIPS 180-4)", () => {
    const enc = new TextEncoder();
    expect(hex(sha256(enc.encode("")))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(hex(sha256(enc.encode("abc")))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hex(sha256(enc.encode("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")))).toBe("248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
  });
  it("speichert einen Abdruck, nie das Passwort, und erkennt es wieder", async () => {
    const a = await hasher.make("kaffee-um-zehn"), b = await hasher.make("kaffee-um-zehn");
    expect(a.algo).toBe(PBKDF2);
    expect(a.hash).toHaveLength(64);
    expect(JSON.stringify(a)).not.toContain("kaffee");
    // Eigenes Salz je Konto: Zwei gleiche Passwörter sehen verschieden aus.
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
    expect(await hasher.check("kaffee-um-zehn", a)).toBe(true);
    expect(await hasher.check("kaffee-um-elf", a)).toBe(false);
    expect(await hasher.check("", a)).toBe(false);
  });
  it("rechnet selbst, wenn der Browser es nicht kann, und liest beide Arten", async () => {
    const ohne = createHasher({}, RUNDEN);
    const a = await ohne.make("nebel im abstieg");
    expect(a.algo).toBe(ITERATED);
    expect(await ohne.check("nebel im abstieg", a)).toBe(true);
    expect(await ohne.check("nebel im aufstieg", a)).toBe(false);
    // Ein Abdruck aus der eigenen Rechnung gilt auch dort, wo der Browser rechnen könnte.
    expect(await hasher.check("nebel im abstieg", a)).toBe(true);
    // Umgekehrt geht es nicht: Dann ist die Antwort Nein, kein Absturz.
    expect(await ohne.check("x", await hasher.make("x"))).toBe(false);
  });
});

describe("Konto erstellen", () => {
  it("sagt, welches Feld nicht stimmt, und legt dann nichts an", async () => {
    expect(await register(app, { ...MARTA, email: "marta" })).toMatchObject({ ok: false, field: "email" });
    expect(await register(app, { ...MARTA, username: "m" })).toMatchObject({ ok: false, field: "username" });
    expect(await register(app, { ...MARTA, password: "kurz" })).toMatchObject({ ok: false, field: "password" });
    expect(app.accounts).toEqual([]);
    expect(stand(app)).toEqual(initialState());
  });
  it("legt das Konto an, meldet an und merkt sich nur den Abdruck des Passworts", async () => {
    expect(await register(app, MARTA)).toEqual({ ok: true });
    const acc = app.accounts[0];
    expect(acc).toMatchObject({ email: "marta@beispiel.ch", username: "marta.b" });
    expect(stand(app).account).toEqual({ id: acc.id, email: "marta@beispiel.ch", username: "marta.b" });
    expect(await app.persistence.load("session")).toBe(acc.id);
    const gespeichert = JSON.stringify([await app.persistence.load("accounts"), await app.persistence.load(stateKey(acc.id)), await app.persistence.load("state")]);
    expect(gespeichert).toContain("marta.b");
    expect(gespeichert).not.toContain(MARTA.password);
  });
  it("nimmt jede E-Mail-Adresse und jeden Benutzernamen nur einmal", async () => {
    await register(app, MARTA);
    await signOut(app);
    expect(await register(app, { ...LENA, email: "MARTA@beispiel.ch" })).toMatchObject({ ok: false, field: "email" });
    expect(await register(app, { ...LENA, username: "Marta.B" })).toMatchObject({ ok: false, field: "username" });
    expect(await register(app, LENA)).toEqual({ ok: true });
    expect(app.accounts.map((a) => a.username)).toEqual(["marta.b", "lena_7"]);
  });
  it("nimmt mit, was ein Gast schon eingestellt und angesehen hat", async () => {
    setStop(app, "Chur, Bahnhof");
    seeStory(app, "s_kajak");
    await register(app, MARTA);
    expect(stand(app)).toMatchObject({ stop: "Chur, Bahnhof", seenStories: ["s_kajak"], tourDone: false });
  });
  it("füllt das Profil: Name, ein Satz, rundes Bild, Benutzername", async () => {
    await register(app, MARTA);
    setName(app, "  Marta   Beispiel ");
    setAbout(app, " fährt  Velo ");
    setAvatar(app, FOTO);
    expect(currentWorld(app).users[ME]).toMatchObject({ name: "Marta Beispiel", about: "fährt Velo", avatar: FOTO, username: "marta.b" });
    setAbout(app, "   ");
    setAvatar(app, null);
    expect(stand(app).me).toEqual({ name: "Marta Beispiel", about: undefined, avatar: undefined });
  });
  it("merkt sich, dass der Rundgang gesehen ist, und zeigt ihn auf Wunsch noch einmal", async () => {
    setTourDone(app, true);
    expect(stand(app).tourDone).toBe(false);
    await register(app, MARTA);
    setTourDone(app, true);
    expect(stand(app).tourDone).toBe(true);
    setTourDone(app, false);
    expect(stand(app).tourDone).toBe(false);
  });
});

describe("Anmelden und abmelden", () => {
  beforeEach(async () => {
    await register(app, MARTA);
    setName(app, "Marta Beispiel");
    toggleLike(app, "r_huette");
    await signOut(app);
  });

  it("geht mit E-Mail-Adresse oder Benutzername, gross oder klein geschrieben", async () => {
    for (const wer of ["marta@beispiel.ch", " MARTA@Beispiel.CH", "marta.b", "@Marta.B"]) {
      expect(await login(app, wer, MARTA.password), wer).toEqual({ ok: true });
      expect(stand(app)).toMatchObject({ account: { username: "marta.b" }, liked: ["r_huette"] });
      await signOut(app);
    }
  });
  it("verrät nicht, ob das Konto oder das Passwort falsch war", async () => {
    const falsch = await login(app, "marta.b", "kaffee-um-elf");
    const fremd = await login(app, "niemand", MARTA.password);
    expect(falsch).toMatchObject({ ok: false, field: "who" });
    expect(fremd).toEqual(falsch);
    expect(stand(app).account).toBeNull();
    expect(await login(app, "", "x")).toMatchObject({ ok: false, field: "who" });
    expect(await login(app, "marta.b", "")).toMatchObject({ ok: false, field: "password" });
  });
  it("hält zwei Konten auf einem Gerät auseinander", async () => {
    await register(app, LENA);
    expect(stand(app)).toMatchObject({ account: { username: "lena_7" }, liked: [] });
    toggleLike(app, "r_ski");
    await signOut(app);
    expect(stand(app)).toEqual(initialState());
    await login(app, "marta.b", MARTA.password);
    expect(stand(app).liked).toEqual(["r_huette"]);
    await signOut(app);
    await login(app, "lena_7", LENA.password);
    expect(stand(app).liked).toEqual(["r_ski"]);
  });
  it("ist nach einem Neustart noch angemeldet, nach dem Abmelden nicht mehr", async () => {
    expect((await openSession(app.persistence)).key).toBe("state");
    await login(app, "marta.b", MARTA.password);
    const offen = await openSession(app.persistence);
    expect(offen.key).toBe(stateKey(app.accounts[0].id));
    expect(offen.loaded).toMatchObject({ account: { username: "marta.b" }, liked: ["r_huette"] });
  });
  it("trägt die Angaben des Kontos auch dann, wenn dessen Stand verloren ging", async () => {
    await app.persistence.remove(stateKey(app.accounts[0].id));
    expect(await login(app, "marta.b", MARTA.password)).toEqual({ ok: true });
    expect(stand(app)).toMatchObject({ account: { email: "marta@beispiel.ch" }, me: { name: "" }, liked: [] });
  });
  it("hält eine Sitzung für ein gelöschtes Konto für einen Gast", async () => {
    await app.persistence.save("session", "a_gibtsnicht");
    expect((await openSession(app.persistence)).key).toBe("state");
    await app.persistence.save("accounts", "kaputt");
    expect((await openSession(app.persistence)).accounts).toEqual([]);
  });
});

describe("Konto löschen", () => {
  it("nimmt das Konto, seinen Stand und seine Dateien vom Gerät; andere Konten bleiben", async () => {
    await register(app, LENA);
    await signOut(app);
    await register(app, MARTA);
    const id = stand(app).account?.id ?? "";
    const blob = await storeBlob(app, new Blob(["bild"]));
    setAvatar(app, { kind: "photo", blob });
    await postStory(app, { media: { kind: "video", blob: await storeBlob(app, new Blob(["film"])), posterBlob: await storeBlob(app, new Blob(["standbild"])) } });
    await app.store.flush();
    expect(await app.persistence.getBlob(blob)).toBeDefined();
    const dateien = [blob, stand(app).stories[0].media.blob ?? "", stand(app).stories[0].media.posterBlob ?? ""];

    await deleteAccount(app);
    expect(stand(app)).toEqual(initialState());
    expect(app.accounts.map((a) => a.username)).toEqual(["lena_7"]);
    expect(await app.persistence.load(stateKey(id))).toBeUndefined();
    expect(await app.persistence.load("session")).toBeUndefined();
    for (const d of dateien) expect(await app.persistence.getBlob(d), d).toBeUndefined();
    expect(await login(app, "marta.b", MARTA.password)).toMatchObject({ ok: false });
    expect(await login(app, "lena_7", LENA.password)).toEqual({ ok: true });
  });
  it("tut für einen Gast nichts", async () => {
    await deleteAccount(app);
    expect(stand(app)).toEqual(initialState());
  });
});

describe("Stories", () => {
  const vor = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();
  const st = (id: string, authorId: string, h: number): Story => ({ id, authorId, media: FOTO, at: vor(h) });

  it("sind 24 Stunden zu sehen, nicht länger und nicht aus der Zukunft", () => {
    expect(isStoryLive(st("a", "u", 0), NOW)).toBe(true);
    expect(isStoryLive(st("a", "u", 23.9), NOW)).toBe(true);
    expect(isStoryLive(st("a", "u", 24), NOW)).toBe(false);
    expect(isStoryLive(st("a", "u", -1), NOW)).toBe(false);
    // Die Uhr des Bildschirms geht nach: Eine Story von eben zählt schon.
    expect(isStoryLive(st("a", "u", -0.01), NOW)).toBe(true);
  });
  it("stehen je Mensch in einer Reihe: zuerst die eigene, dann Ungesehenes, darin das Neueste vorn", () => {
    const alle = [st("n1", "u_nina", 9), st("n2", "u_nina", 2), st("l1", "u_luca", 1), st("g1", "u_gian", 5), st("alt", "u_andri", 30), st("ich", ME, 20)];
    const reihen = storyRows(alle, ME, ["g1", "n1"], NOW);
    expect(reihen.map((r) => r.authorId)).toEqual([ME, "u_luca", "u_nina", "u_gian"]);
    expect(reihen.map((r) => r.seen)).toEqual([false, false, false, true]);
    // Innerhalb der Reihe: die älteste zuerst, so wie man sie ansieht. Begonnen wird bei der ersten ungesehenen.
    const nina = reihen[2];
    expect(nina.stories.map((s) => s.id)).toEqual(["n1", "n2"]);
    expect(firstUnseen(nina, ["g1", "n1"])).toBe(1);
    expect(firstUnseen(reihen[3], ["g1", "n1"])).toBe(0);
    // Für einen Gast gibt es keine eigene Reihe vorn.
    expect(storyRows(alle, null, [], NOW).map((r) => r.authorId)).toEqual(["u_luca", "u_nina", "u_gian", ME]);
  });
  it("der Beispiel-Welt zeigen auf Menschen, Treffen und Bilder mit Nachweis, und alle sind heute zu sehen", () => {
    const w = buildSeed(NOW);
    const belegt = new Set(CREDITS.map((c) => c.id));
    expect(w.stories.length).toBeGreaterThanOrEqual(4);
    for (const s of w.stories) {
      expect(w.users[s.authorId], s.id).toBeDefined();
      expect(belegt.has(s.media.credit ?? ""), s.id).toBe(true);
      expect(isStoryLive(s, NOW), s.id).toBe(true);
      if (s.meetupId) expect(w.meetups[s.meetupId], s.id).toBeDefined();
    }
    // Wer mehrere zeigt, hat eine Reihe mit mehreren Strichen.
    expect(storyRows(w.stories, null, [], NOW).some((r) => r.stories.length > 1)).toBe(true);
  });
  it("zeigt nur, wer ein Konto hat; ansehen kann auch ein Gast", async () => {
    expect(await gezeigt(postStory(app, { media: FOTO }))).toBeNull();
    seeStory(app, "s_kajak");
    seeStory(app, "s_kajak");
    expect(stand(app).seenStories).toEqual(["s_kajak"]);

    await register(app, MARTA);
    const s = await gezeigt(postStory(app, { media: FOTO, parts: [{ kind: "wort", at: 0, x: 24, y: 644, text: "   ", align: "links" }, { kind: "kreis", at: 0, x: 1, y: 1, r: 9, wide: 1 }] }));
    expect(s).toMatchObject({ authorId: ME, at: NOW.toISOString(), parts: [{ kind: "kreis" }] });
    const reihen = storyRows(currentWorld(app).stories, ME, stand(app).seenStories, NOW);
    expect(reihen[0]).toMatchObject({ authorId: ME, seen: false });
    deleteStory(app, s?.id ?? "");
    expect(stand(app).stories).toEqual([]);
  });
  it("macht niemanden in der Suche findbar: Das tut erst ein Beitrag", async () => {
    await register(app, MARTA);
    await postStory(app, { media: FOTO });
    expect(currentWorld(app).reels.some((r) => r.authorId === ME)).toBe(false);
    await postReel(app, { slides: [FOTO], parts: [], caption: "Erste Spur." });
    expect(currentWorld(app).reels[0]).toMatchObject({ authorId: ME, caption: "Erste Spur." });
  });
});

describe("Die eigene SHA-256-Rechnung", () => {
  it("stimmt mit der des Systems überein, auch über die Blockgrenzen hinweg", async () => {
    for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 200, 1000]) {
      const daten = new Uint8Array(n).map((_, i) => (i * 31 + n) % 251);
      const soll = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", daten));
      expect(hex(sha256(daten)), `Länge ${n}`).toBe(hex(soll));
    }
  });
});
