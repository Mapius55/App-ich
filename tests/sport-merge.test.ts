// Linie: the document. Whatever is read becomes a valid document (sanitizeDoc), two copies become one
// entry by entry (mergeDocs: the newer wins, a delete travels as a tombstone), old tombstones go
// (pruneTombstones), and two documents with the same content are equal whatever their order (docEquals).
import { describe, expect, it } from "vitest";
import { DOC_LIMITS, docEquals, mergeDocs, pruneTombstones, sanitizeDoc, TOMBSTONE_MAX_AGE_MS } from "../src/sport/lib/merge";
import { emptyDoc, type Camp, type Mark, type Phase, type Race, type Session, type SportDoc } from "../src/sport/lib/types";

const session = (over: Partial<Session> = {}): Session => ({ id: "s1", updatedAt: 1000, day: "2026-12-22", sport: "slalom-ww", status: "geplant", ...over });
const race = (over: Partial<Race> = {}): Race => ({ id: "r1", updatedAt: 1000, title: "Schweizermeisterschaft", day: "2027-06-12", priority: "A", ...over });
const phase = (over: Partial<Phase> = {}): Phase => ({ id: "p1", updatedAt: 1000, title: "Grundlage", kind: "grundlage", start: "2026-11-01", end: "2027-01-31", ...over });
const camp = (over: Partial<Camp> = {}): Camp => ({ id: "c1", updatedAt: 1000, title: "Trainingslager", kind: "lager", start: "2027-02-06", end: "2027-02-13", ...over });
const mark = (over: Partial<Mark> = {}): Mark => ({ id: "ptrn_9aK2xQ7bLm4Fw", updatedAt: 1000, ...over });
const doc = (over: Partial<SportDoc> = {}): SportDoc => ({ ...emptyDoc(), ...over });

// ---------- sanitizeDoc ----------

describe("sanitizeDoc", () => {
  it("makes an empty document out of anything that is none, and never throws", () => {
    for (const junk of [undefined, null, 0, 7, "linie", true, [], [1, 2], () => 1, { sessions: "viele", races: 4, phases: null, camps: {}, marks: [null, 1, "x", []] }, { v: 99, profile: "ich" }]) {
      expect(sanitizeDoc(junk), String(junk)).toEqual(emptyDoc());
    }
    const loop: Record<string, unknown> = {};
    loop.sessions = [loop];
    loop.profile = loop;
    expect(sanitizeDoc(loop)).toEqual(emptyDoc());
  });

  it("keeps a valid document as it is", () => {
    const full = doc({
      profile: { name: "Zora", discipline: "K1", weeklyHours: 12.5, seasonGoal: "Final an der SM", updatedAt: 500 },
      sessions: [session({ moment: "abend", time: "18:15", title: "Technik", plannedMin: 90, doneMin: 85, status: "erledigt", rpe: 7, feeling: 4, distanceKm: 6.5, notes: "Torkombinationen" })],
      races: [race({ endDay: "2027-06-13", location: "Hüningen", discipline: "K1", goal: "Final", notes: "Anreise Freitag", result: { rank: 4, runs: [{ time: 92.41, penalties: 2 }, { time: 90.03 }], note: "zweiter Lauf sauber" } })],
      phases: [phase({ weeklyHours: 14, focus: "Ausdauer und Kraft" })],
      camps: [camp({ location: "Seu d'Urgell", notes: "Kanal morgens" })],
      marks: [mark({ status: "erledigt", rpe: 6, feeling: 3, note: "Wind" })],
    });
    expect(sanitizeDoc(full)).toEqual(full);
    expect(sanitizeDoc(JSON.parse(JSON.stringify(full)))).toEqual(full);
  });

  it("drops what is no entry: no text id, no numeric updatedAt, a required field missing or wrong", () => {
    const out = sanitizeDoc({
      sessions: [
        session({ id: "ok" }),
        { ...session(), id: 7 },
        { ...session(), id: "" },
        { ...session(), id: "x".repeat(201) },
        { ...session({ id: "t1" }), updatedAt: "1000" },
        { ...session({ id: "t2" }), updatedAt: Number.NaN },
        { ...session({ id: "t3" }), updatedAt: -5 },
        { ...session({ id: "t4" }), updatedAt: Number.POSITIVE_INFINITY },
        { ...session({ id: "d1" }), day: "2026-02-30" },
        { ...session({ id: "d2" }), day: "22.12.2026" },
        { ...session({ id: "d3" }), day: undefined },
        { ...session({ id: "sp" }), sport: "   " },
        { ...session({ id: "st" }), status: "vielleicht" },
        "s9",
        null,
      ],
      races: [race({ id: "ok" }), { ...race({ id: "p" }), priority: "D" }, { ...race({ id: "t" }), title: 12 }, { ...race({ id: "d" }), day: "bald" }],
      phases: [phase({ id: "ok" }), { ...phase({ id: "k" }), kind: "sommer" }, { ...phase({ id: "e" }), end: null }],
      camps: [camp({ id: "ok" }), { ...camp({ id: "k" }), kind: "ferien" }, { ...camp({ id: "s" }), start: 20270206 }],
      marks: [mark({ id: "ok" }), { updatedAt: 1 }, { id: "m" }],
    });
    expect(out.sessions.map((s) => s.id)).toEqual(["ok"]);
    expect(out.races.map((r) => r.id)).toEqual(["ok"]);
    expect(out.phases.map((p) => p.id)).toEqual(["ok"]);
    expect(out.camps.map((c) => c.id)).toEqual(["ok"]);
    expect(out.marks.map((m) => m.id)).toEqual(["ok"]);
  });

  it("trims and cuts texts, and leaves an empty optional text out", () => {
    const out = sanitizeDoc({
      profile: { name: "  Zora  ", seasonGoal: "z".repeat(900), discipline: "   ", updatedAt: 3 },
      sessions: [{ ...session(), sport: " slalom-ww ", title: "  " + "t".repeat(300) + "  ", notes: "n".repeat(5000), time: "7:5" }],
      races: [{ ...race(), title: "  SM  ", location: "", notes: "\n  \n", goal: " Final " }],
      marks: [{ ...mark(), note: "  Wind\n" }],
    });
    expect(out.profile).toEqual({ name: "Zora", seasonGoal: "z".repeat(500), updatedAt: 3 });
    expect(out.sessions[0].sport).toBe("slalom-ww");
    expect(out.sessions[0].title).toBe("t".repeat(200));
    expect(out.sessions[0].notes).toHaveLength(4000);
    expect(out.sessions[0]).not.toHaveProperty("time");
    expect(out.races[0]).toEqual({ id: "r1", updatedAt: 1000, title: "SM", day: "2027-06-12", priority: "A", goal: "Final" });
    expect(out.marks[0].note).toBe("Wind");
    // a cut never ends in half an emoji or in a blank, so a second pass changes nothing
    const cut = sanitizeDoc({ sessions: [{ ...session(), title: "a".repeat(199) + "🛶" }, { ...session({ id: "s2" }), title: "b".repeat(199) + " c" }] });
    expect(cut.sessions.map((s) => s.title)).toEqual(["a".repeat(199), "b".repeat(199)]);
    expect(sanitizeDoc(cut)).toEqual(cut);
  });

  it("leaves numbers outside their range out and rounds the whole ones", () => {
    const s = (over: Record<string, unknown>) => sanitizeDoc({ sessions: [{ ...session(), ...over }] }).sessions[0];
    expect(s({ rpe: 0 })).not.toHaveProperty("rpe");
    expect(s({ rpe: 11 })).not.toHaveProperty("rpe");
    expect(s({ rpe: "7" })).not.toHaveProperty("rpe");
    expect(s({ rpe: 1 }).rpe).toBe(1);
    expect(s({ rpe: 10 }).rpe).toBe(10);
    expect(s({ rpe: 6.6 }).rpe).toBe(7);
    expect(s({ feeling: 0 })).not.toHaveProperty("feeling");
    expect(s({ feeling: 6 })).not.toHaveProperty("feeling");
    expect(s({ feeling: 5 }).feeling).toBe(5);
    expect(s({ plannedMin: -1 })).not.toHaveProperty("plannedMin");
    expect(s({ plannedMin: 1441 })).not.toHaveProperty("plannedMin");
    expect(s({ plannedMin: 0, doneMin: 1440 })).toMatchObject({ plannedMin: 0, doneMin: 1440 });
    expect(s({ doneMin: 89.6 }).doneMin).toBe(90);
    expect(s({ doneMin: Number.NaN })).not.toHaveProperty("doneMin");
    expect(s({ distanceKm: -3 })).not.toHaveProperty("distanceKm");
    expect(s({ distanceKm: 12.3456 }).distanceKm).toBe(12.346);
    expect(s({ moment: "nachts" })).not.toHaveProperty("moment");
    expect(s({ time: "24:00" })).not.toHaveProperty("time");
    expect(s({ time: "06:45" }).time).toBe("06:45");
    expect(s({ time: "06:45:30" }).time).toBe("06:45"); // a time field with seconds

    const hours = (h: unknown) => sanitizeDoc({ phases: [{ ...phase(), weeklyHours: h }], profile: { weeklyHours: h, updatedAt: 1 } });
    expect(hours(61).phases[0]).not.toHaveProperty("weeklyHours");
    expect(hours(61).profile).toEqual({ updatedAt: 1 });
    expect(hours(-1).phases[0]).not.toHaveProperty("weeklyHours");
    expect(hours(60).phases[0].weeklyHours).toBe(60);
    expect(hours(0).profile.weeklyHours).toBe(0);
    expect(hours(12.5).profile.weeklyHours).toBe(12.5);

    const m = sanitizeDoc({ marks: [{ ...mark(), rpe: 12, feeling: 9, status: "geplant" }] }).marks[0];
    expect(m).toEqual({ id: "ptrn_9aK2xQ7bLm4Fw", updatedAt: 1000 });
    const result = sanitizeDoc({ races: [{ ...race(), result: { rank: 0, runs: [{ time: -1, penalties: 2 }, "x", { time: 91.239 }], note: 5 } }] }).races[0].result;
    expect(result).toEqual({ runs: [{ penalties: 2 }, {}, { time: 91.24 }] });
    expect(sanitizeDoc({ races: [{ ...race(), result: { rank: "erste" } }] }).races[0]).not.toHaveProperty("result");
  });

  it("puts an end before its start the right way round", () => {
    const out = sanitizeDoc({
      phases: [{ ...phase(), start: "2027-03-01", end: "2027-01-01" }],
      camps: [{ ...camp(), start: "2027-02-13", end: "2027-02-06" }],
      races: [{ ...race(), day: "2027-06-13", endDay: "2027-06-12" }, { ...race({ id: "r2" }), endDay: "morgen" }],
    });
    expect(out.phases[0]).toMatchObject({ start: "2027-01-01", end: "2027-03-01" });
    expect(out.camps[0]).toMatchObject({ start: "2027-02-06", end: "2027-02-13" });
    expect(out.races[0]).toMatchObject({ day: "2027-06-12", endDay: "2027-06-13" });
    expect(out.races[1]).not.toHaveProperty("endDay");
  });

  it("keeps one entry per id (the newer one) and orders by id", () => {
    const out = sanitizeDoc({ sessions: [session({ id: "b", title: "alt", updatedAt: 1 }), session({ id: "a" }), session({ id: "b", title: "neu", updatedAt: 2 }), session({ id: "B" })] });
    expect(out.sessions.map((s) => s.id)).toEqual(["B", "a", "b"]);
    expect(out.sessions[2].title).toBe("neu");
  });

  it("caps the collections: tombstones go first, then the entries changed longest ago", () => {
    const many = Array.from({ length: DOC_LIMITS.phases + 20 }, (_, i) => phase({ id: `p${String(i).padStart(4, "0")}`, updatedAt: 1000 + i }));
    many[DOC_LIMITS.phases + 19] = { ...many[DOC_LIMITS.phases + 19], deleted: true }; // the newest, but deleted
    const out = sanitizeDoc({ phases: many });
    expect(out.phases).toHaveLength(DOC_LIMITS.phases);
    expect(out.phases.some((p) => p.deleted)).toBe(false);
    expect(out.phases[0].id).toBe("p0019"); // the 19 oldest live ones went too
    expect(DOC_LIMITS).toEqual({ sessions: 5000, races: 500, phases: 200, camps: 200, marks: 5000 });
  });

  it("keeps a tombstone whatever else it carries, and `deleted` only when it is true", () => {
    const out = sanitizeDoc({
      sessions: [{ id: "weg", updatedAt: 5, deleted: true }, { ...session({ id: "da" }), deleted: false }, { ...session({ id: "auch" }), deleted: "ja" }, { ...session({ id: "voll" }), title: "Technik", deleted: true }],
      races: [{ id: "weg", updatedAt: 5, deleted: true }],
      phases: [{ id: "weg", updatedAt: 5, deleted: true, start: "2027-03-01" }],
      camps: [{ id: "weg", updatedAt: 5, deleted: true }],
      marks: [{ id: "weg", updatedAt: 5, deleted: true }],
    });
    expect(out.sessions.map((s) => [s.id, s.deleted])).toEqual([["auch", undefined], ["da", undefined], ["voll", true], ["weg", true]]);
    expect(out.sessions[1]).not.toHaveProperty("deleted");
    // a deleted entry that still has its content keeps it (it can be put back)
    expect(out.sessions[2]).toMatchObject({ title: "Technik", day: "2026-12-22", sport: "slalom-ww" });
    for (const list of [out.races, out.phases, out.camps, out.marks]) expect(list).toMatchObject([{ id: "weg", updatedAt: 5, deleted: true }]);
    expect(sanitizeDoc(out)).toEqual(out);
  });

  it("is stable: a second pass changes nothing", () => {
    const messy = {
      profile: { name: " Zora ", weeklyHours: 99, updatedAt: "gestern" },
      sessions: [{ ...session(), rpe: 6.5, title: " x ".repeat(120), deleted: 0 }, { id: "weg", updatedAt: 2, deleted: true, sport: 5 }],
      races: [{ ...race(), day: "2027-06-13", endDay: "2027-06-12", result: { runs: [{ time: 90.123456 }] } }],
      phases: [{ ...phase(), start: "2027-03-01", end: "2027-01-01", weeklyHours: 12.3456 }],
    };
    const once = sanitizeDoc(messy);
    expect(sanitizeDoc(once)).toEqual(once);
    expect(JSON.stringify(sanitizeDoc(once))).toBe(JSON.stringify(once));
  });
});

// ---------- mergeDocs ----------

describe("mergeDocs", () => {
  it("lets the newer entry win, per id and per collection", () => {
    const phone = doc({
      sessions: [session({ id: "a", title: "am Handy geändert", updatedAt: 2000 }), session({ id: "b", title: "alt", updatedAt: 1000 }), session({ id: "nur-handy" })],
      races: [race({ goal: "Final", updatedAt: 3000 })],
      marks: [mark({ rpe: 4, updatedAt: 10 })],
    });
    const laptop = doc({
      sessions: [session({ id: "a", title: "alt", updatedAt: 1000 }), session({ id: "b", title: "am Laptop geändert", updatedAt: 2000 }), session({ id: "nur-laptop" })],
      races: [race({ goal: "Halbfinal", updatedAt: 2000 })],
      marks: [mark({ rpe: 8, updatedAt: 20 })],
      phases: [phase()],
    });
    const out = mergeDocs(phone, laptop);
    expect(out.sessions.map((s) => [s.id, s.title])).toEqual([["a", "am Handy geändert"], ["b", "am Laptop geändert"], ["nur-handy", undefined], ["nur-laptop", undefined]]);
    expect(out.races[0].goal).toBe("Final");
    expect(out.marks[0].rpe).toBe(8);
    expect(out.phases).toEqual([phase()]);
    expect(mergeDocs(laptop, phone)).toEqual(out);
  });

  it("takes the profile with the larger updatedAt, whole", () => {
    const a = doc({ profile: { name: "Zora", weeklyHours: 10, updatedAt: 5 } });
    const b = doc({ profile: { name: "Zora B.", updatedAt: 9 } });
    expect(mergeDocs(a, b).profile).toEqual({ name: "Zora B.", updatedAt: 9 });
    expect(mergeDocs(b, a).profile).toEqual({ name: "Zora B.", updatedAt: 9 });
    expect(mergeDocs(a, doc()).profile).toEqual(a.profile);
    // equally old: the first one
    expect(mergeDocs(a, doc({ profile: { name: "Anders", updatedAt: 5 } })).profile.name).toBe("Zora");
  });

  it("a delete travels: the tombstone wins over the older entry and stays in the result", () => {
    const here = doc({ sessions: [session({ id: "a", deleted: true, updatedAt: 2000 }), session({ id: "b" })] });
    const there = doc({ sessions: [session({ id: "a", title: "noch da", updatedAt: 1000 }), session({ id: "b" })] });
    for (const out of [mergeDocs(here, there), mergeDocs(there, here)]) {
      expect(out.sessions.find((s) => s.id === "a")).toMatchObject({ deleted: true, updatedAt: 2000 });
      expect(out.sessions.filter((s) => !s.deleted).map((s) => s.id)).toEqual(["b"]);
    }
    // on to a third device that never saw the delete
    const third = doc({ sessions: [session({ id: "a", title: "noch da", updatedAt: 1000 })] });
    expect(mergeDocs(third, mergeDocs(there, here)).sessions.find((s) => s.id === "a")?.deleted).toBe(true);
  });

  it("an entry changed after it was deleted elsewhere is back (the newer one wins, also over a tombstone)", () => {
    const deleted = doc({ races: [race({ deleted: true, updatedAt: 2000 })] });
    const edited = doc({ races: [race({ goal: "doch", updatedAt: 3000 })] });
    expect(mergeDocs(deleted, edited).races[0]).toEqual(race({ goal: "doch", updatedAt: 3000 }));
    expect(mergeDocs(edited, deleted).races[0]).toEqual(race({ goal: "doch", updatedAt: 3000 }));
  });

  it("equally old: the deleted one wins, otherwise the first", () => {
    const live = doc({ camps: [camp({ title: "Lager A" })] });
    const dead = doc({ camps: [camp({ title: "Lager A", deleted: true })] });
    expect(mergeDocs(live, dead).camps[0].deleted).toBe(true);
    expect(mergeDocs(dead, live).camps[0].deleted).toBe(true);
    const other = doc({ camps: [camp({ title: "Lager B" })] });
    expect(mergeDocs(live, other).camps[0].title).toBe("Lager A");
    expect(mergeDocs(other, live).camps[0].title).toBe("Lager B");
  });

  it("is idempotent: merging a document with itself gives the sanitised document", () => {
    const messy = {
      v: 1,
      profile: { name: " Zora ", updatedAt: 4 },
      sessions: [session({ id: "z" }), { ...session({ id: "a" }), rpe: 99, title: "  Technik " }, session({ id: "weg", deleted: true }), { id: "kaputt" }],
      races: [race()],
      phases: [{ ...phase(), start: "2027-03-01", end: "2027-01-01" }],
      camps: [camp()],
      marks: [mark({ note: "Wind" })],
    } as unknown as SportDoc;
    const clean = sanitizeDoc(messy);
    expect(mergeDocs(messy, messy)).toEqual(clean);
    expect(mergeDocs(clean, clean)).toEqual(clean);
    expect(mergeDocs(mergeDocs(messy, clean), messy)).toEqual(clean);
    expect(mergeDocs(clean, emptyDoc())).toEqual(clean);
    expect(mergeDocs(emptyDoc(), clean)).toEqual(clean);
  });

  it("is commutative and associative where no two versions are equally old", () => {
    // three devices, every version of every entry with its own updatedAt
    let seed = 42;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    let clock = 1;
    const device = (): SportDoc => {
      const pick = <T>(make: (id: string) => T, prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`).filter(() => rnd() < 0.7).sort(() => rnd() - 0.5).map(make);
      const stamp = () => ({ updatedAt: clock++ * 10 + Math.floor(rnd() * 9), ...(rnd() < 0.25 ? { deleted: true } : {}) });
      return doc({
        profile: { name: `n${clock}`, updatedAt: clock++ },
        sessions: pick((id) => session({ id, title: `t${clock}`, ...stamp() }), "s", 14),
        races: pick((id) => race({ id, goal: `g${clock}`, ...stamp() }), "r", 6),
        phases: pick((id) => phase({ id, focus: `f${clock}`, ...stamp() }), "p", 5),
        camps: pick((id) => camp({ id, notes: `n${clock}`, ...stamp() }), "c", 4),
        marks: pick((id) => mark({ id, note: `m${clock}`, ...stamp() }), "m", 8),
      });
    };
    for (let round = 0; round < 25; round++) {
      const [a, b, c] = [device(), device(), device()];
      const ab = mergeDocs(a, b);
      expect(mergeDocs(b, a)).toEqual(ab);
      expect(mergeDocs(mergeDocs(a, b), c)).toEqual(mergeDocs(a, mergeDocs(b, c)));
      expect(mergeDocs(ab, a)).toEqual(ab);
      expect(docEquals(mergeDocs(c, ab), mergeDocs(ab, c))).toBe(true);
      // nothing is lost: every id of both sides is in the result, tombstones too
      expect(new Set(ab.sessions.map((s) => s.id))).toEqual(new Set([...a.sessions, ...b.sessions].map((s) => s.id)));
    }
  });

  it("does not change what it was given", () => {
    const a = doc({ sessions: [session({ id: "b" }), session({ id: "a" })] });
    const b = doc({ sessions: [session({ id: "c", updatedAt: 5 })] });
    const before = JSON.stringify([a, b]);
    mergeDocs(a, b);
    expect(JSON.stringify([a, b])).toBe(before);
  });
});

// ---------- pruneTombstones ----------

describe("pruneTombstones", () => {
  const DAY = 86_400_000;
  const now = 1_800_000_000_000;

  it("drops tombstones older than 90 days and nothing else", () => {
    const d = doc({
      sessions: [session({ id: "alt-weg", deleted: true, updatedAt: now - 91 * DAY }), session({ id: "neu-weg", deleted: true, updatedAt: now - 89 * DAY }), session({ id: "alt-da", updatedAt: now - 400 * DAY })],
      races: [race({ deleted: true, updatedAt: now - 200 * DAY })],
      phases: [phase({ deleted: true, updatedAt: now - 90 * DAY })], // exactly 90 days: stays
      camps: [camp({ deleted: true, updatedAt: 0 })],
      marks: [mark({ deleted: true, updatedAt: now - 91 * DAY }), mark({ id: "m2", updatedAt: now - 91 * DAY })],
    });
    const out = pruneTombstones(d, now);
    expect(out.sessions.map((s) => s.id)).toEqual(["neu-weg", "alt-da"]);
    expect(out.races).toEqual([]);
    expect(out.phases).toHaveLength(1);
    expect(out.camps).toEqual([]);
    expect(out.marks.map((m) => m.id)).toEqual(["m2"]);
    expect(out.profile).toBe(d.profile);
    expect(TOMBSTONE_MAX_AGE_MS).toBe(90 * DAY);
  });

  it("takes another age, and hands back the same document when nothing went", () => {
    const d = doc({ sessions: [session({ deleted: true, updatedAt: now - 8 * DAY })] });
    expect(pruneTombstones(d, now)).toBe(d);
    expect(pruneTombstones(d, now, 7 * DAY).sessions).toEqual([]);
    expect(d.sessions).toHaveLength(1);
    expect(pruneTombstones(emptyDoc(), now)).toEqual(emptyDoc());
  });
});

// ---------- docEquals ----------

describe("docEquals", () => {
  it("does not mind the order of entries or of keys", () => {
    const a = doc({ sessions: [session({ id: "a", title: "x", rpe: 5 }), session({ id: "b" })], profile: { name: "Zora", updatedAt: 1 } });
    const b = doc({ sessions: [session({ id: "b" }), { rpe: 5, title: "x", status: "geplant", sport: "slalom-ww", day: "2026-12-22", updatedAt: 1000, id: "a" }], profile: { updatedAt: 1, name: "Zora" } });
    expect(docEquals(a, b)).toBe(true);
    expect(docEquals(a, a)).toBe(true);
    expect(docEquals(emptyDoc(), emptyDoc())).toBe(true);
  });

  it("sees every difference that counts", () => {
    const a = doc({ sessions: [session()], races: [race({ result: { runs: [{ time: 90 }, { time: 91 }] } })] });
    expect(docEquals(a, doc({ ...a, sessions: [session({ updatedAt: 1001 })] }))).toBe(false);
    expect(docEquals(a, doc({ ...a, sessions: [session({ deleted: true })] }))).toBe(false);
    expect(docEquals(a, doc({ ...a, sessions: [] }))).toBe(false);
    expect(docEquals(a, doc({ ...a, profile: { updatedAt: 1 } }))).toBe(false);
    // the order of the runs of a race is content
    expect(docEquals(a, doc({ ...a, races: [race({ result: { runs: [{ time: 91 }, { time: 90 }] } })] }))).toBe(false);
  });

  it("takes a key without a value and `deleted: false` for nothing", () => {
    const a = doc({ sessions: [session()] });
    const b = doc({ sessions: [{ ...session(), title: undefined, deleted: false }] });
    expect(docEquals(a, b)).toBe(true);
  });

  it("says whether a merge brought anything new (what the store asks before it pushes)", () => {
    const server = sanitizeDoc(doc({ sessions: [session({ id: "a" }), session({ id: "b" })] }));
    const device = doc({ sessions: [session({ id: "b" }), session({ id: "a" })] });
    expect(docEquals(mergeDocs(device, server), server)).toBe(true);
    const edited = doc({ sessions: [session({ id: "b", rpe: 8, updatedAt: 2000 }), session({ id: "a" })] });
    expect(docEquals(mergeDocs(edited, server), server)).toBe(false);
  });
});
