// Was eine Person tun kann, gegen die Beispiel-Welt geprüft: Gast, Konto, Zusage, Einladung, Reel, Notizbuch.

import { beforeEach, describe, expect, it } from "vitest";
import { ME, type Part } from "../src/domain/types";
import { isFindable, placesLeft } from "../src/domain/rules";
import { addDays, atTime } from "../src/domain/time";
import {
  addComment,
  answerAfter,
  cancelMeetup,
  createMeetup,
  currentWorld,
  deleteReel,
  join,
  leave,
  login,
  openSession,
  postReel,
  register,
  savePage,
  setName,
  signOut,
  toggleFollow,
  toggleLike,
  togglePageShown,
  toggleSave,
  toggleSaveMeetup,
  createContext,
  type AppContext,
} from "../src/app/actions";
import { STATE_VERSION, initialState, reviveState } from "../src/app/state";
import { createStore, stateKey } from "../src/app/store";
import { commentsOf, myHistory, myPages, myUpcoming, peopleMet, pendingAfter, reelsOf } from "../src/app/world";
import { ALLTAG, CREDITS, buildSeed } from "../src/data/seed";
import { readFileSync } from "node:fs";
import { createHasher } from "../src/infra/passwort";
import { createMemoryPersistence } from "../src/infra/persistence";

const NOW = new Date(2026, 11, 3, 10, 0);
const FOTO = { kind: "photo" as const, url: "media/r02.jpg" };

/** Wenige Runden: Die Prüfung soll schnell sein, nicht das Passwort schützen. */
const hasher = createHasher(globalThis.crypto, { "pbkdf2-sha256": 200, "sha256-iter": 20 });
const MARTA = { email: "marta@beispiel.ch", username: "marta.b", password: "kaffee-um-zehn" };

function neu(): AppContext {
  const persistence = createMemoryPersistence();
  return createContext({ store: createStore(persistence, undefined, 0), persistence, hasher, seed: buildSeed(NOW), clock: () => NOW });
}
/** Was beim Zeigen herauskam: das Gezeigte, oder null, wenn es nicht ging. */
async function gezeigt<T>(p: Promise<{ ok: true; item: T } | { ok: false; error: string }>): Promise<T | null> {
  const r = await p;
  return r.ok ? r.item : null;
}
async function mitKonto(a: AppContext, name = "Marta Beispiel"): Promise<void> {
  expect(await register(a, MARTA)).toEqual({ ok: true });
  setName(a, name);
}
const stand = (app: AppContext) => app.store.getState();

let app: AppContext;
beforeEach(() => {
  app = neu();
});

describe("Die Beispiel-Welt", () => {
  const w = buildSeed(NOW);
  it("hängt zusammen: Jedes Reel, Treffen und jeder Kommentar zeigt auf jemanden, den es gibt", () => {
    for (const r of w.reels) {
      expect(w.users[r.authorId], r.id).toBeDefined();
      expect(r.slides.length, r.id).toBeGreaterThan(0);
      if (r.meetupId) expect(w.meetups[r.meetupId], r.id).toBeDefined();
    }
    for (const m of Object.values(w.meetups)) {
      for (const id of [m.hostId, ...m.attendeeIds, ...(m.missedIds ?? [])]) expect(id === ME || !!w.users[id], `${m.id}: ${id}`).toBe(true);
      expect(m.attendeeIds.length, m.id).toBeLessThanOrEqual(m.capacity);
    }
    for (const c of w.comments) {
      expect(w.reels.some((r) => r.id === c.reelId), c.id).toBe(true);
      expect(w.users[c.fromId], c.id).toBeDefined();
    }
    for (const p of w.pages) expect(w.meetups[p.meetupId], p.id).toBeDefined();
  });
  it("nennt für jedes Bild Urheber, Lizenz und Quelle", () => {
    const belegt = new Map(CREDITS.map((c) => [c.id, c]));
    const alle = [...w.reels.flatMap((r) => r.slides), ...Object.values(w.meetups).map((m) => m.cover)];
    for (const m of alle) {
      const c = belegt.get(m.credit ?? "");
      expect(c, m.url).toBeDefined();
      expect(c?.author && c.license && c.source, m.url).toBeTruthy();
    }
  });
  it("nennt auch die freien Alltagsbilder beim Einladen", () => {
    const quelle = readFileSync(new URL("../src/ui/screens/Einladen.tsx", import.meta.url), "utf8");
    const ids = [...quelle.matchAll(/frei\("(b\d{3})"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    const belegt = new Map(CREDITS.map((c) => [c.id, c]));
    for (const id of ids) {
      expect(ALLTAG.has(id), id).toBe(true);
      expect(belegt.get(id)?.author, id).toBeTruthy();
    }
  });
  it("hat immer etwas vor sich: heute, morgen und in den nächsten Tagen", () => {
    const tage = new Set(Object.values(w.meetups).map((m) => Math.round((atTime(new Date(m.start), 12).getTime() - atTime(NOW, 12).getTime()) / 86_400_000)).filter((n) => n >= 0));
    expect([...tage].sort((a, b) => a - b)).toEqual([0, 1, 2, 4, 5, 6]);
  });
});

describe("Gast", () => {
  it("schaut, aber tut nichts: kein Herz, keine Zusage, kein Reel, kein Kommentar", async () => {
    expect(toggleLike(app, "r_huette")).toBe(false);
    expect(toggleSave(app, "r_huette")).toBe(false);
    expect(toggleFollow(app, "u_andri")).toBe(false);
    expect(join(app, "m_boulder")).toBe("gast");
    expect(await gezeigt(postReel(app, { slides: [FOTO], parts: [], caption: "x" }))).toBeNull();
    expect(addComment(app, "r_huette", "schön")).toBeNull();
    expect(createMeetup(app, { title: "Jass", start: NOW, durationMin: 60, place: "", region: "Chur", capacity: 4, cover: FOTO })).toBeNull();
    expect(stand(app)).toEqual(initialState());
  });
  it("hat keine Geschichte und kein Notizbuch", () => {
    const w = currentWorld(app);
    expect(Object.values(w.meetups).some((m) => m.attendeeIds.includes(ME))).toBe(false);
    expect(myHistory(w, NOW)).toEqual([]);
    expect(myPages(w, stand(app), NOW)).toEqual([]);
    expect(pendingAfter(w, stand(app), NOW)).toBeUndefined();
  });
});

describe("Mit Konto", () => {
  beforeEach(() => mitKonto(app, "  Marta   Beispiel "));

  it("merkt den Namen und beginnt ohne fremde Geschichte", () => {
    expect(stand(app).me.name).toBe("Marta Beispiel");
    const w = currentWorld(app);
    expect(Object.values(w.meetups).some((m) => m.attendeeIds.includes(ME) || m.missedIds?.includes(ME))).toBe(false);
    expect(myHistory(w, NOW)).toEqual([]);
    expect(myPages(w, stand(app), NOW)).toEqual([]);
    expect(pendingAfter(w, stand(app), NOW)).toBeUndefined();
    expect(peopleMet(w, ME, NOW)).toBe(0);
  });
  it("zählt jedes eigene Treffen als Gipfel und die Menschen, die dabei waren", () => {
    const m = createMeetup(app, { title: "Jass", start: atTime(addDays(NOW, -1), 20), durationMin: 120, place: "Arcas", region: "Chur", capacity: 4, cover: FOTO });
    const hist = myHistory(currentWorld(app), NOW);
    expect(hist.map((h) => [h.meetup.id, h.missed])).toEqual([[m?.id, false]]);
    // Die Beispiel-Leute haben ihre eigene Geschichte: Andri war mit drei anderen bei der Hütte und sonst unterwegs.
    expect(peopleMet(currentWorld(app), "u_andri", NOW)).toBeGreaterThan(2);
  });
  it("schaltet Herz, Merken und Folgen ein und wieder aus", () => {
    toggleLike(app, "r_huette");
    toggleSave(app, "r_ski");
    toggleFollow(app, "u_andri");
    expect(stand(app)).toMatchObject({ liked: ["r_huette"], saved: ["r_ski"], following: ["u_andri"] });
    expect(currentWorld(app).users.u_andri.followers).toBe(app.shared.get().users.u_andri.followers + 1);
    toggleLike(app, "r_huette");
    expect(stand(app).liked).toEqual([]);
    expect(toggleFollow(app, ME)).toBe(false);
  });
  it("sagt zu und wieder ab, und der Platz zählt mit", () => {
    const frei = placesLeft(currentWorld(app).meetups.m_boulder);
    expect(join(app, "m_boulder")).toBe("dabei");
    expect(join(app, "m_boulder")).toBe("dabei");
    expect(stand(app).joined).toEqual(["m_boulder"]);
    expect(placesLeft(currentWorld(app).meetups.m_boulder)).toBe(frei - 1);
    expect(myUpcoming(currentWorld(app), NOW)[0].id).toBe("m_boulder");
    leave(app, "m_boulder");
    expect(myUpcoming(currentWorld(app), NOW)).toEqual([]);
  });
  it("nimmt die Letzte in eine Runde auf und danach niemanden mehr", () => {
    expect(placesLeft(currentWorld(app).meetups.m_jass)).toBe(1);
    expect(join(app, "m_jass")).toBe("dabei");
    expect(placesLeft(currentWorld(app).meetups.m_jass)).toBe(0);
    expect(join(app, "gibt_es_nicht")).toBe("voll");
  });
  it("lädt selbst ein: zwei bis zwölf Plätze, und ich bin dabei", () => {
    expect(createMeetup(app, { title: "  ", start: NOW, durationMin: 60, place: "", region: "Chur", capacity: 4, cover: FOTO })).toBeNull();
    const m = createMeetup(app, { title: "Skitour Dreibündenstein", start: atTime(addDays(NOW, 2), 6, 42), durationMin: 10, place: " Talstation Brambrüesch ", region: "Chur", capacity: 40, cover: FOTO });
    expect(m).toMatchObject({ hostId: ME, attendeeIds: [ME], capacity: 12, durationMin: 30, place: "Talstation Brambrüesch", short: "Skitour" });
    expect(myUpcoming(currentWorld(app), NOW).map((x) => x.id)).toEqual([m?.id]);
    leave(app, m?.id ?? "");
    expect(currentWorld(app).meetups[m?.id ?? ""].attendeeIds).toEqual([ME]);
  });
  it("sagt die eigene Einladung ab: Das Treffen fällt weg, ein fremdes bleibt", () => {
    const m = createMeetup(app, { title: "Jassrunde", start: atTime(addDays(NOW, 3), 19, 30), durationMin: 120, place: "Sternen", region: "Domat/Ems", capacity: 5, cover: FOTO })!;
    toggleSaveMeetup(app, m.id);
    expect(currentWorld(app).meetups[m.id]).toBeDefined();
    expect(cancelMeetup(app, m.id)).toBe(true);
    expect(currentWorld(app).meetups[m.id]).toBeUndefined();
    expect(app.store.getState().savedMeetups).not.toContain(m.id);
    expect(cancelMeetup(app, m.id)).toBe(false);
    // Ein Treffen, zu dem jemand anderes einlädt, lässt sich nicht absagen.
    expect(cancelMeetup(app, "m_boulder")).toBe(false);
    expect(currentWorld(app).meetups["m_boulder"]).toBeDefined();
  });
  it("fragt nach einem Treffen einmal «Wie war’s?»", () => {
    expect(pendingAfter(currentWorld(app), stand(app), NOW)).toBeUndefined();
    const m = createMeetup(app, { title: "Jass", start: atTime(addDays(NOW, -1), 20), durationMin: 120, place: "Arcas", region: "Chur", capacity: 4, cover: FOTO });
    expect(pendingAfter(currentWorld(app), stand(app), NOW)?.id).toBe(m?.id);
    answerAfter(app, m?.id ?? "", "gern");
    expect(pendingAfter(currentWorld(app), stand(app), NOW)).toBeUndefined();
  });
  it("legt nach einem eigenen Treffen ein leeres Blatt ins Notizbuch, das neueste zuoberst", () => {
    expect(myPages(currentWorld(app), stand(app), NOW)).toEqual([]);
    const alt = createMeetup(app, { title: "Capuns", start: atTime(addDays(NOW, -9), 18), durationMin: 180, place: "Ilanz", region: "Ilanz", capacity: 6, cover: FOTO });
    const m = createMeetup(app, { title: "Jass", start: atTime(addDays(NOW, -1), 20), durationMin: 120, place: "Arcas", region: "Chur", capacity: 4, cover: FOTO });
    const pages = myPages(currentWorld(app), stand(app), NOW);
    expect(pages.map((p) => p.id)).toEqual([`pg_${m?.id}`, `pg_${alt?.id}`]);
    expect(pages[0]).toMatchObject({ title: "Jass", items: [], shown: false });
    expect(pendingAfter(currentWorld(app), stand(app), NOW)?.id).toBe(m?.id);
  });
  it("behält, was ich ins Notizbuch schreibe, und zeigt es der Runde nur auf Wunsch", () => {
    createMeetup(app, { title: "Zur Hütte", start: atTime(addDays(NOW, -3), 7), durationMin: 420, place: "Pontresina", region: "Engadin", capacity: 4, cover: FOTO });
    const page = myPages(currentWorld(app), stand(app), NOW)[0];
    savePage(app, { ...page, title: "Zur Hütte, im Nebel", items: [...page.items, { kind: "text", id: "neu", text: "Nächstes Mal früher los.", x: 26, y: 660, size: 19, rot: -1 }] });
    const nach = myPages(currentWorld(app), stand(app), NOW)[0];
    expect(nach.title).toBe("Zur Hütte, im Nebel");
    expect(nach.items).toHaveLength(page.items.length + 1);
    expect(nach.shown).toBe(false);
    expect(togglePageShown(app, nach).shown).toBe(true);
    expect(myPages(currentWorld(app), stand(app), NOW)[0].shown).toBe(true);
  });
  it("zeigt ein Reel: höchstens acht Bilder, drei Teile je Bild, kein leeres Wort, ein Satz", async () => {
    const wort = (text: string): Part => ({ kind: "wort", at: 0, x: 24, y: 644, text, align: "links" });
    const kreis: Part = { kind: "kreis", at: 0, x: 195, y: 400, r: 64, wide: 1.4 };
    expect(await gezeigt(postReel(app, { slides: [], parts: [], caption: "leer" }))).toBeNull();
    const reel = await gezeigt(postReel(app, { slides: Array.from({ length: 10 }, () => FOTO), parts: [[wort("  "), kreis, wort("oben"), kreis, kreis]], caption: `  ${"Kaffee um zehn, oben. ".repeat(4)}` }));
    expect(reel?.slides).toHaveLength(8);
    expect(reel?.parts?.[0]).toEqual([kreis, wort("oben"), kreis]);
    expect(reel?.parts).toHaveLength(8);
    expect(reel?.caption).toHaveLength(44);
    const w = currentWorld(app);
    expect(w.reels[0].id).toBe(reel?.id);
    expect(reelsOf(w, ME).map((r) => r.id)).toEqual([reel?.id]);
    expect(isFindable(ME, null, w.reels, Object.values(w.meetups))).toBe(true);
    deleteReel(app, reel?.id ?? "");
    expect(reelsOf(currentWorld(app), ME)).toEqual([]);
  });
  it("hängt einen Kommentar hinten an und nimmt keinen leeren", () => {
    expect(addComment(app, "r_huette", "   ")).toBeNull();
    const c = addComment(app, "r_huette", " Nächstes Mal bin ich dabei. ");
    expect(c).toMatchObject({ fromId: ME, text: "Nächstes Mal bin ich dabei." });
    expect(commentsOf(currentWorld(app), "r_huette").at(-1)?.id).toBe(c?.id);
  });
  it("behält beim Abmelden alles Eigene: Wer sich wieder anmeldet, findet es", async () => {
    toggleLike(app, "r_huette");
    join(app, "m_boulder");
    const id = stand(app).account?.id ?? "";
    await signOut(app);
    expect(stand(app)).toEqual(initialState());
    expect(await app.persistence.load("session")).toBeUndefined();
    expect(await app.persistence.load(stateKey(id))).toMatchObject({ liked: ["r_huette"], joined: ["m_boulder"] });
    expect(await login(app, "Marta@Beispiel.ch", MARTA.password)).toEqual({ ok: true });
    expect(stand(app)).toMatchObject({ liked: ["r_huette"], joined: ["m_boulder"], me: { name: "Marta Beispiel" } });
  });
});

describe("Speicher", () => {
  it("findet den Stand nach einem Neustart wieder: dasselbe Konto, dieselbe Zusage", async () => {
    await mitKonto(app);
    join(app, "m_ski");
    await app.store.flush();
    const wieder = await openSession(app.persistence);
    expect(wieder.accounts.map((a) => a.username)).toEqual(["marta.b"]);
    expect(wieder.key).toBe(stateKey(stand(app).account?.id ?? ""));
    expect(createStore(app.persistence, wieder.loaded, 0, wieder.key).getState()).toMatchObject({ account: { username: "marta.b", email: "marta@beispiel.ch" }, joined: ["m_ski"] });
  });
  it("beginnt neu, wenn der gespeicherte Stand nicht passt, und ergänzt, was fehlt", () => {
    expect(reviveState(null)).toEqual(initialState());
    expect(reviveState({ version: STATE_VERSION - 1, liked: ["x"] })).toEqual(initialState());
    expect(reviveState({ version: STATE_VERSION, liked: ["x"], me: {} })).toMatchObject({ liked: ["x"], me: { name: "" }, pages: {}, joined: [], stories: [], seenStories: [], tourDone: false });
  });
  it("meldet Änderungen und läuft weiter, wenn das Gerät nicht speichern kann", async () => {
    const kaputt = { ...createMemoryPersistence(), save: async () => Promise.reject(new Error("voll")) };
    const store = createStore(kaputt, undefined, 0);
    let rufe = 0;
    const ab = store.subscribe(() => rufe++);
    store.update((s) => ({ ...s, stop: "Chur, Bahnhof" }));
    store.update((s) => s);
    await expect(store.flush()).resolves.toBeUndefined();
    expect(rufe).toBe(1);
    ab();
    store.update((s) => ({ ...s, stop: "Ilanz" }));
    expect(rufe).toBe(1);
    expect(store.getState().stop).toBe("Ilanz");
  });
});
