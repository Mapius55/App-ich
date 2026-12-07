// Freie Blätter im Notizbuch, Lieder, Farben und Striche auf einem Bild, Farbstimmungen, und wie das alles vom Server zurückkommt.

import { beforeEach, describe, expect, it } from "vitest";
import { ME, type Part } from "../src/domain/types";
import { LOOKS, applyLook, isLook, lookCss } from "../src/domain/looks";
import { PARTS_PER_SLIDE, STROKES_PER_SLIDE, STROKE_POINTS, canAddPart, canDraw, cleanParts, partProgress, thinStroke } from "../src/domain/rules";
import { addPage, createContext, createMeetup, currentWorld, postReel, postStory, register, removePage, savePage, type AppContext } from "../src/app/actions";
import type { Snapshot } from "../src/app/ports";
import { createStore } from "../src/app/store";
import { mediaFrom, mediaRow, songFrom, songRow, splitSnapshot, vereinen } from "../src/app/sync";
import { myPages } from "../src/app/world";
import { LIEDER } from "../src/data/lieder";
import { buildSeed } from "../src/data/seed";
import { createHasher } from "../src/infra/passwort";
import { createMemoryPersistence } from "../src/infra/persistence";

const NOW = new Date(2026, 11, 3, 10, 0);
const FOTO = { kind: "photo" as const, url: "r02.jpg" };
const hasher = createHasher(globalThis.crypto, { "pbkdf2-sha256": 200, "sha256-iter": 20 });

let app: AppContext;
let jetzt = NOW;
beforeEach(async () => {
  jetzt = NOW;
  const persistence = createMemoryPersistence();
  app = createContext({ store: createStore(persistence, undefined, 0), persistence, hasher, seed: buildSeed(NOW), clock: () => jetzt });
  expect(await register(app, { email: "marta@beispiel.ch", username: "marta.b", password: "kaffee-um-zehn" })).toEqual({ ok: true });
});
const stand = () => app.store.getState();
const welt = () => ({ pages: myPages(currentWorld(app), stand(), jetzt) });

describe("Notizbuch mit freien Blättern", () => {
  // Ein neues Konto beginnt leer. Ein Blatt zu einem Treffen entsteht erst nach einem eigenen Treffen.
  beforeEach(() => {
    createMeetup(app, { title: "Jass", start: new Date(NOW.getTime() - 26 * 3_600_000), durationMin: 120, place: "Arcas", region: "Chur", capacity: 4, cover: FOTO });
  });
  it("legt ein freies Blatt an: zuoberst, mit dem Tag als Titel, nur für mich", () => {
    const vorher = welt().pages.length;
    const blatt = addPage(app);
    expect(blatt).not.toBeNull();
    const { pages } = welt();
    expect(pages.length).toBe(vorher + 1);
    expect(pages[0].id).toBe(blatt!.id);
    expect(pages[0]).toMatchObject({ meetupId: "", title: "3. Dezember", shown: false, items: [] });
  });

  it("ordnet freie Blätter und Blätter von Treffen nach ihrer Zeit", () => {
    const erstes = addPage(app)!;
    jetzt = new Date(NOW.getTime() + 60_000);
    const zweites = addPage(app)!;
    const ids = welt().pages.map((p) => p.id);
    expect(ids.indexOf(zweites.id)).toBe(0);
    expect(ids.indexOf(erstes.id)).toBe(1);
    // Die Blätter der Treffen liegen in der Vergangenheit, also dahinter.
    expect(welt().pages.slice(2).every((p) => !!p.meetupId)).toBe(true);
  });

  it("nimmt ein freies Blatt wieder heraus, ein Blatt zu einem Treffen nicht", () => {
    const blatt = addPage(app)!;
    savePage(app, { ...blatt, items: [{ kind: "text", id: "i1", text: "Hallo", x: 10, y: 300, size: 23, rot: -1 }] });
    removePage(app, blatt.id);
    expect(welt().pages.some((p) => p.id === blatt.id)).toBe(false);
    const treffen = welt().pages.find((p) => p.meetupId)!;
    savePage(app, { ...treffen, title: "Bleibt" });
    removePage(app, treffen.id);
    expect(welt().pages.find((p) => p.id === treffen.id)?.title).toBe("Bleibt");
  });

  it("gibt einem Gast kein Blatt", async () => {
    const persistence = createMemoryPersistence();
    const gast = createContext({ store: createStore(persistence, undefined, 0), persistence, hasher, seed: buildSeed(NOW), clock: () => NOW });
    expect(addPage(gast)).toBeNull();
  });
});

describe("Farben und Striche auf einem Bild", () => {
  const kreis: Part = { kind: "kreis", at: 0, x: 100, y: 300, r: 60, wide: 1.2 };
  const strich = (n = 5): Part => ({ kind: "strich", at: 0, points: Array.from({ length: n }, (_, i): [number, number] => [20 + i * 30, 200 + (i % 2) * 40]) });

  it("zählt Striche nicht zu den drei Teilen und hat für sie ein eigenes Mass", () => {
    const voll = [kreis, kreis, kreis];
    expect(canAddPart(voll)).toBe(false);
    expect(canDraw(voll)).toBe(true);
    const viele = Array.from({ length: STROKES_PER_SLIDE }, () => strich());
    expect(canAddPart(viele)).toBe(true);
    expect(canDraw(viele)).toBe(false);
  });

  it("dünnt einen Strich aus, ohne Anfang, Ende und Form zu verlieren", () => {
    const welle = Array.from({ length: 600 }, (_, i): [number, number] => [20 + i * 0.55, 400 + Math.sin(i / 40) * 80]);
    const duenn = thinStroke(welle);
    expect(duenn.length).toBeLessThanOrEqual(STROKE_POINTS);
    expect(duenn.length).toBeGreaterThan(6);
    expect(duenn[0]).toEqual([20, 400]);
    expect(duenn[duenn.length - 1]).toEqual([Math.round(20 + 599 * 0.55), Math.round(400 + Math.sin(599 / 40) * 80)]);
    // Jeder weggelassene Punkt liegt nahe an der neuen Linie.
    const nah = (p: [number, number]) => duenn.some((q, i) => i > 0 && abstand(duenn[i - 1], q, p) < 8);
    expect(welle.every(nah)).toBe(true);
    expect(thinStroke([[1, 1], [1, 1], [1, 1]])).toEqual([[1, 1]]);
  });

  it("räumt auf, was gezeigt wird: drei Teile, sechs Striche, gültige Farben, kein leeres Wort", () => {
    const roh: Part[] = [
      { ...kreis, c: 3 },
      { kind: "wort", at: 0, x: 0, y: 600, text: "   ", align: "links" },
      { kind: "wort", at: 0, x: 0, y: 600, text: " Oben ", align: "links", c: 99 },
      { ...kreis, c: 0 },
      kreis,
      ...Array.from({ length: 9 }, () => ({ ...strich(), c: 4 })),
      { kind: "strich", at: 0, points: [[5, 5]] },
    ];
    const sauber = cleanParts(roh);
    const teile = sauber.filter((p) => p.kind !== "strich");
    expect(teile.length).toBe(PARTS_PER_SLIDE);
    expect(teile[0].c).toBe(3);
    expect(teile[1]).toMatchObject({ kind: "wort", text: "Oben" });
    expect("c" in teile[1]).toBe(false);
    expect("c" in teile[2]).toBe(false);
    expect(sauber.filter((p) => p.kind === "strich").length).toBe(STROKES_PER_SLIDE);
    expect(sauber.filter((p) => p.kind === "strich").every((p) => p.c === 4)).toBe(true);
  });

  it("zieht einen Strich in 0,3 Sekunden wie die Linie, nach Kreis und Linie", () => {
    const teile: Part[] = [strich(), kreis];
    const frueh = partProgress(teile, () => 0.15), spaet = partProgress(teile, () => 0.45);
    expect(frueh[0]).toBe(0);
    expect(frueh[1]).toBeCloseTo(0.5, 5);
    expect(spaet[0]).toBeCloseTo(0.5, 5);
    expect(spaet[1]).toBe(1);
  });
});

function abstand(a: [number, number], b: [number, number], p: [number, number]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
}

describe("Farbstimmungen", () => {
  it("lässt das Original, wie es ist", () => {
    const px = [10, 120, 250, 255];
    applyLook(px, "");
    applyLook(px, undefined);
    applyLook(px, "gibt-es-nicht");
    expect(px).toEqual([10, 120, 250, 255]);
    expect(lookCss("")).toBe("");
    expect(isLook("")).toBe(false);
    expect(isLook("warm")).toBe(true);
    expect(isLook("<script>")).toBe(false);
  });

  it("macht aus «Grau» wirklich Grau und rührt die Deckkraft nie an", () => {
    const px = [200, 40, 90, 137, 12, 250, 30, 255];
    applyLook(px, "grau");
    expect(px[0]).toBe(px[1]);
    expect(px[1]).toBe(px[2]);
    expect(px[4]).toBe(px[5]);
    expect(px[3]).toBe(137);
    expect(px[7]).toBe(255);
  });

  it("hält Grau grau, wenn nur die Sättigung steigt, und bleibt in den Grenzen", () => {
    const grau = [128, 128, 128, 255];
    applyLook(grau, "satt");
    expect(Math.abs(grau[0] - grau[1]) <= 1 && Math.abs(grau[1] - grau[2]) <= 1).toBe(true);
    for (const l of LOOKS) {
      const px = [255, 0, 0, 255, 0, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255];
      applyLook(px, l.id);
      expect(px.every((v) => Number.isInteger(v) && v >= 0 && v <= 255)).toBe(true);
    }
  });

  it("nennt für jede Stimmung dieselben Schritte als CSS", () => {
    expect(lookCss("warm")).toBe("sepia(0.3) saturate(1.35) brightness(1.03)");
    expect(new Set(LOOKS.map((l) => l.id)).size).toBe(LOOKS.length);
    expect(LOOKS.every((l) => /^[a-z]{0,12}$/.test(l.id))).toBe(true);
  });
});

describe("Lieder", () => {
  it("bringt sechs eigene Lieder mit, jedes mit Titel und Länge", () => {
    expect(LIEDER.length).toBe(6);
    expect(LIEDER.every((l) => /^l[0-9]{2}$/.test(l.id) && l.title && l.sek > 10)).toBe(true);
  });

  it("zeigt ein Reel und eine Story mit Lied, farbigen Teilen und einem Strich", async () => {
    const lied = { id: "l02", title: "Znüni" };
    const teile: Part[] = [{ kind: "kreis", at: 0, x: 100, y: 300, r: 60, wide: 1, c: 2 }, { kind: "strich", at: 0, points: [[10, 100], [60, 180], [140, 120]], c: 5 }];
    const r = await postReel(app, { slides: [FOTO], parts: [teile], caption: "Mit Musik", song: lied });
    expect(r.ok && r.item.song).toEqual(lied);
    expect(r.ok && r.item.parts?.[0]).toEqual(teile);
    const st = await postStory(app, { media: FOTO, song: { blob: "b_1", title: "  Mein   Stück  " } });
    expect(st.ok && st.item.song).toEqual({ blob: "b_1", title: "Mein Stück" });
    const ohne = await postStory(app, { media: FOTO, song: { title: "nichts dahinter" } });
    expect(ohne.ok && ohne.item.song).toBeUndefined();
  });
});

describe("Vom Server", () => {
  it("nimmt ein Lied nur als Kennung oder als Ort im eigenen Speicher", () => {
    expect(songFrom({ id: "l03", title: "Föhn" })).toEqual({ id: "l03", title: "Föhn" });
    expect(songFrom({ path: "abc-1/ton.mp3", title: "" })).toEqual({ path: "abc-1/ton.mp3", title: "Eigener Ton" });
    expect(songFrom({ id: "../x", title: "a" })).toBeUndefined();
    expect(songFrom({ path: "https://anderswo.example/a.mp3", title: "a" })).toBeUndefined();
    expect(songFrom({ blob: "b1", title: "a" })).toBeUndefined();
    expect(songRow({ blob: "b1", title: "a" })).toBeNull();
    expect(songRow({ id: "l01", title: "Erste Bahn" })).toEqual({ id: "l01", title: "Erste Bahn" });
  });

  it("gibt die Farbstimmung nur einem Video mit, und nur eine, die es gibt", () => {
    expect(mediaFrom({ kind: "video", path: "u-1/a.mp4", look: "warm" })?.look).toBe("warm");
    expect(mediaFrom({ kind: "video", path: "u-1/a.mp4", look: "url(#x)" })?.look).toBeUndefined();
    expect(mediaFrom({ kind: "photo", path: "u-1/a.jpg", look: "warm" })?.look).toBeUndefined();
    expect(mediaRow({ kind: "video", path: "u-1/a.mp4", look: "grau" })).toMatchObject({ look: "grau" });
    expect(mediaRow({ kind: "photo", path: "u-1/a.jpg", look: "grau" })).not.toHaveProperty("look");
  });

  it("liest Reels und Stories mit Lied, Farben und Strichen und lässt Unsinn weg", () => {
    const snap: Snapshot = {
      now: NOW.toISOString(),
      me: "ich-1",
      users: [{ id: "u-2", username: "beat", name: "Beat Muster", region: "Chur", followers: 0 }, { id: "ich-1", username: "marta.b", name: "Marta Beispiel", region: "Chur", followers: 0 }],
      reels: [
        {
          id: "r_abc",
          author: "u-2",
          slides: [{ kind: "video", path: "u-2/a.mp4", look: "klar" }],
          parts: [[{ kind: "strich", at: 1, points: [[1, 2], [30, 40], "x", [50, 60]], c: 3 }, { kind: "wort", at: 0, x: 0, y: 600, text: "Hoi", align: "mitte", c: 1 }, { kind: "fremd" }]],
          caption: "Mit Lied",
          taken_at: NOW.toISOString(),
          song: { id: "l05", title: "Feierabend" },
        },
      ],
      stories: [{ id: "s_abc", author: "ich-1", media: { kind: "photo", path: "ich-1/a.jpg" }, parts: [], at: NOW.toISOString(), song: { path: "ich-1/t.mp3", title: "Selbst gespielt" } }],
      meetups: [],
      comments: [],
      mine: { profile: { username: "marta.b", name: "Marta Beispiel" }, likes: [], saves: [], saved_meetups: [], follows: [], admin: false },
    };
    const { world, mine } = splitSnapshot(snap);
    const reel = world.reels[0];
    expect(reel.song).toEqual({ id: "l05", title: "Feierabend" });
    expect(reel.slides[0].look).toBe("klar");
    expect(reel.parts?.[0]).toEqual([
      { kind: "strich", at: 1, points: [[1, 2], [30, 40], [50, 60]], c: 3 },
      { kind: "wort", at: 0, x: 0, y: 600, text: "Hoi", align: "mitte", c: 1 },
    ]);
    expect(mine?.stories[0]).toMatchObject({ authorId: ME, song: { path: "ich-1/t.mp3", title: "Selbst gespielt" } });
  });

  it("nimmt Doppeltes vom Server nur einmal und legt Nachgeladenes dazu", () => {
    const treffen = (missed: string[]) => ({ id: "t_abc", host: "u-2", title: "Klettern", start: NOW.toISOString(), with: ["u-2", "ich-1"], missed });
    const snap: Snapshot = {
      now: NOW.toISOString(),
      me: "ich-1",
      users: [{ id: "u-2", username: "beat", name: "Beat", region: "Chur", followers: 3 }],
      reels: [{ id: "r_abc", author: "u-2", slides: [{ kind: "photo", path: "u-2/a.jpg" }], taken_at: NOW.toISOString() }],
      stories: [],
      meetups: [treffen([]), treffen(["ich-1"])],
      comments: [],
      mine: null,
    };
    const mehr = vereinen(snap, {
      users: [{ id: "u-3", username: "zora", name: "Zora", region: "Bern", followers: 0 }, { id: "u-2", username: "alt", name: "Alt", region: "", followers: 0 }],
      reels: [{ id: "r_def", author: "u-3", slides: [{ kind: "photo", path: "u-3/a.jpg" }], taken_at: NOW.toISOString() }],
    });
    const { world } = splitSnapshot({ ...mehr, me: null });
    expect(Object.keys(world.users).sort()).toEqual(["u-2", "u-3"]);
    expect(world.users["u-2"].name).toBe("Beat");
    expect(world.reels.map((r) => r.id).sort()).toEqual(["r_abc", "r_def"]);
    expect(Object.keys(world.meetups)).toEqual(["t_abc"]);
    expect(world.meetups.t_abc.missedIds).toEqual(["ich-1"]);
  });
});
