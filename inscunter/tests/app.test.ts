import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { ME } from "../src/domain/types";
import {
  checkIn,
  completeOnboarding,
  createGroup,
  createMeetup,
  currentWorld,
  join,
  joinGroup,
  leave,
  postReel,
  sendMessage,
  toggleFollow,
  toggleLike,
  type AppContext,
} from "../src/app/actions";
import { emptyProfile, reviveState } from "../src/app/state";
import { createStore, loadStore } from "../src/app/store";
import { dmChatId, myChats, myGroups, myMeetups } from "../src/app/world";
import { buildSeed } from "../src/data/seed";
import { createMemoryPersistence, openPersistence } from "../src/infra/persistence";

const now = new Date(2026, 11, 2, 17, 0);

function makeApp(): AppContext {
  const persistence = createMemoryPersistence();
  return { persistence, store: createStore(persistence, undefined, 0), seed: buildSeed(now), clock: () => now };
}

describe("Beispiel-Welt", () => {
  const seed = buildSeed(now);

  it("legt alle Treffen in die Zukunft", () => {
    const meetups = Object.values(seed.meetups);
    expect(meetups.length).toBeGreaterThan(8);
    for (const m of meetups) expect(new Date(m.start).getTime()).toBeGreaterThan(now.getTime());
  });

  it("kennt zu jedem Treffen Leitung, und die Leitung ist dabei", () => {
    for (const m of Object.values(seed.meetups)) {
      expect(seed.users[m.hostId]).toBeDefined();
      expect(m.attendeeIds).toContain(m.hostId);
      expect(m.attendeeIds.length).toBeLessThanOrEqual(m.capacity);
    }
  });

  it("hält Gruppen bei höchstens 12 Leuten und verweist nur auf bekannte Menschen", () => {
    for (const g of Object.values(seed.groups)) {
      expect(g.memberIds.length).toBeLessThanOrEqual(12);
      for (const id of g.memberIds) expect(seed.users[id]).toBeDefined();
    }
  });

  it("zeigt im Winter keine Sommer-Treffen", () => {
    expect(seed.meetups.m_kanu).toBeUndefined();
    expect(seed.meetups.m_skitour).toBeDefined();
    const summer = buildSeed(new Date(2026, 6, 8, 12, 0));
    expect(summer.meetups.m_kanu).toBeDefined();
    expect(summer.meetups.m_skitour).toBeUndefined();
  });
});

describe("Aktionen", () => {
  it("legt ein Profil an", () => {
    const app = makeApp();
    completeOnboarding(app, { ...emptyProfile(), name: "Marius", handle: "marius", interests: ["kochen"] });
    expect(app.store.getState().onboarded).toBe(true);
    expect(currentWorld(app).users[ME].name).toBe("Marius");
  });

  it("sagt zu, öffnet damit den Treffen-Chat, und sagt wieder ab", () => {
    const app = makeApp();
    const result = join(app, "m_skitour");
    expect(result).toEqual({ ok: true, role: "dabei" });
    const w = currentWorld(app);
    expect(myMeetups(w, now).map((m) => m.id)).toContain("m_skitour");
    expect(myChats(w, app.store.getState(), now).some((c) => c.chat.id === "meetup:m_skitour")).toBe(true);
    expect(app.store.getState().notices).toHaveLength(1);
    leave(app, "m_skitour");
    expect(myMeetups(currentWorld(app), now)).toHaveLength(0);
  });

  it("setzt bei vollem Treffen auf die Warteliste", () => {
    const app = makeApp();
    expect(join(app, "m_klettern")).toEqual({ ok: true, role: "warteliste" });
    expect(currentWorld(app).meetups.m_klettern.waitlistIds).toEqual(["u_sina", ME]);
  });

  it("macht aus dem Check-in Begegnungen und öffnet Direktnachrichten", () => {
    const app = makeApp();
    join(app, "m_skitour");
    const fresh = checkIn(app, "m_skitour");
    expect(fresh).toEqual(["u_ladina", "u_nina", "u_andri", "u_luca"]);
    expect(checkIn(app, "m_skitour")).toEqual([]);
    const s = app.store.getState();
    expect(s.met).toEqual(fresh);
    expect(currentWorld(app).users[ME].met).toBe(4);
    expect(myChats(currentWorld(app), s, now).some((c) => c.chat.id === dmChatId("u_ladina"))).toBe(true);
  });

  it("zählt Herzen und Follower sichtbar mit", async () => {
    const app = makeApp();
    const reel = await postReel(app, { slides: [{ kind: "photo", blob: new Blob(["x"]) }], caption: "", interest: "berg", placeName: "Chur" });
    toggleLike(app, reel.id);
    expect(currentWorld(app).reels[0].likes).toBe(reel.likes + 1);
    toggleLike(app, reel.id);
    expect(currentWorld(app).reels[0].likes).toBe(reel.likes);
    const before = currentWorld(app).users.u_gian.followers;
    toggleFollow(app, "u_gian");
    expect(currentWorld(app).users.u_gian.followers).toBe(before + 1);
  });

  it("lädt ein Reel hoch und speichert die Datei", async () => {
    const app = makeApp();
    const blob = new Blob(["bild"], { type: "image/jpeg" });
    const reel = await postReel(app, { slides: [{ kind: "photo", blob }], caption: "  Am Rhein  ", interest: "laufen", placeName: "Felsberg" });
    expect(reel.caption).toBe("Am Rhein");
    expect(reel.authorId).toBe(ME);
    expect(currentWorld(app).reels[0].id).toBe(reel.id);
    const stored = await app.persistence.getBlob(reel.slides[0].blob as string);
    expect(stored).toBeDefined();
    await expect(postReel(app, { slides: [], caption: "", interest: "berg", placeName: "" })).rejects.toThrow();
  });

  it("gründet Gruppe und Treffen mit mir als Leitung", () => {
    const app = makeApp();
    const g = createGroup(app, { name: "Jassrunde", interest: "spiele", region: "Chur", kind: "offen", about: "Jeden Monat" });
    const m = createMeetup(app, {
      title: "Jass",
      interest: "spiele",
      start: new Date(2026, 11, 10, 19, 0),
      durationMin: 120,
      placeName: "Chur",
      meetPoint: "Arcas",
      lat: 46.85,
      lon: 9.53,
      level: 1,
      material: ["Karten", " "],
      capacity: 40,
      groupId: g.id,
    });
    const w = currentWorld(app);
    expect(myGroups(w).map((x) => x.id)).toEqual([g.id]);
    expect(w.meetups[m.id].hostId).toBe(ME);
    expect(w.meetups[m.id].capacity).toBe(12);
    expect(w.meetups[m.id].material).toEqual(["Karten"]);
  });

  it("tritt einer Gruppe bei", () => {
    const app = makeApp();
    expect(joinGroup(app, "g_jass")).toBe(true);
    expect(joinGroup(app, "g_jass")).toBe(false);
    expect(currentWorld(app).groups.g_jass.memberIds).toContain(ME);
  });

  it("verschickt keine leeren Nachrichten", () => {
    const app = makeApp();
    expect(sendMessage(app, "group:g_jass", "   ")).toBeNull();
    expect(sendMessage(app, "group:g_jass", " Bin dabei ")?.text).toBe("Bin dabei");
  });
});

describe("Speicher", () => {
  it("übersteht einen Neustart", async () => {
    const persistence = await openPersistence();
    expect(persistence.durable).toBe(true);
    const store = await loadStore(persistence);
    store.update((s) => ({ ...s, onboarded: true, liked: ["r1"] }));
    await store.flush();
    await persistence.putBlob("b1", new Blob(["x"]));
    const again = await loadStore(await openPersistence());
    expect(again.getState().onboarded).toBe(true);
    expect(again.getState().liked).toEqual(["r1"]);
    expect(await persistence.getBlob("b1")).toBeDefined();
    await again.reset();
    expect(again.getState().onboarded).toBe(false);
    expect((await loadStore(await openPersistence())).getState().onboarded).toBe(false);
  });

  it("verwirft Daten, die es nicht versteht", () => {
    expect(reviveState("kaputt").onboarded).toBe(false);
    expect(reviveState({ version: 99, onboarded: true }).onboarded).toBe(false);
    expect(reviveState({ version: 1, onboarded: true }).settings.dailyGoalMin).toBe(20);
  });
});
