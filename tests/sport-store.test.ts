// Linie's store without an account: the example season joins the person's own plan and leaves without
// taking any of it, and a file that is read counts what it brought.
import { describe, expect, it } from "vitest";
import { actions, getState } from "../src/sport/lib/store";

const live = <T extends { deleted?: boolean }>(list: T[]) => list.filter((x) => !x.deleted);

describe("the example season", () => {
  it("joins what is there and leaves the person's own entries, profile and nothing else behind", () => {
    actions.saveProfile({ name: "Probe", weeklyHours: 9 });
    const training = actions.saveSession({ day: "2026-12-22", sport: "kraft", status: "geplant", plannedMin: 60 });
    const race = actions.saveRace({ title: "Eigenes Rennen", day: "2027-05-01", priority: "A" });
    const phase = actions.savePhase({ kind: "grundlage", title: "Eigene Phase", start: "2026-12-01", end: "2026-12-28", weeklyHours: 10 });
    const camp = actions.saveCamp({ kind: "lager", title: "Eigenes Lager", start: "2027-02-01", end: "2027-02-07" });

    actions.startDemo();
    let s = getState();
    expect(s.demo).toBe(true);
    expect(s.ext.done.length).toBeGreaterThan(20);
    expect(s.doc.sessions.some((x) => x.id === training)).toBe(true);
    expect(s.doc.races.some((x) => x.id === race)).toBe(true);
    expect(s.doc.phases.some((x) => x.id === phase)).toBe(true);
    expect(s.doc.camps.some((x) => x.id === camp)).toBe(true);
    expect(s.doc.races.filter((x) => x.id.startsWith("demo-")).length).toBeGreaterThan(3);
    // the profile the person wrote is not replaced by the invented one
    expect(s.doc.profile).toMatchObject({ name: "Probe", weeklyHours: 9 });

    // what is done during the visit: a mark on an invented training, and an own entry
    actions.saveMark({ id: "p-demo-2026-12-22-mittag", status: "erledigt" });
    actions.saveMark({ id: "demo-2026-12-20-morgen", note: "gut" });
    const later = actions.saveSession({ day: "2026-12-23", sport: "laufen", status: "geplant", plannedMin: 30 });

    actions.endDemo();
    s = getState();
    expect(s.demo).toBe(false);
    expect(s.ext.done).toEqual([]);
    expect(live(s.doc.sessions).map((x) => x.id).sort()).toEqual([training, later].sort());
    expect(live(s.doc.races).map((x) => x.id)).toEqual([race]);
    expect(live(s.doc.phases).map((x) => x.id)).toEqual([phase]);
    expect(live(s.doc.camps).map((x) => x.id)).toEqual([camp]);
    expect(s.doc.marks).toEqual([]);
    expect(s.doc.profile).toMatchObject({ name: "Probe", weeklyHours: 9 });
  });

  it("does not replace a profile the person wrote, even one they emptied again", () => {
    actions.saveProfile({ name: undefined, weeklyHours: undefined });
    actions.startDemo();
    expect(getState().doc.profile.seasonGoal).toBeUndefined();
    actions.endDemo();
    expect(getState().demo).toBe(false);
  });
});

describe("a file that is read", () => {
  it("counts the entries it brought, not the removed ones, and takes notes on platform trainings too", () => {
    const file = (doc: object) => JSON.stringify({ app: "linie", doc: { sessions: [], races: [], phases: [], camps: [], marks: [], profile: { updatedAt: 0 }, ...doc } });
    const stamp = Date.now();
    expect(
      actions.importJson(
        file({
          races: [
            { id: "f1", updatedAt: stamp, title: "Aus Datei", day: "2027-06-01", priority: "B" },
            { id: "f2", updatedAt: stamp, title: "Gelöscht", day: "2027-06-02", priority: "B", deleted: true },
          ],
        }),
      ),
    ).toBe(1);
    expect(live(getState().doc.races).some((r) => r.id === "f1")).toBe(true);
    // only marks: still a plan
    expect(actions.importJson(file({ marks: [{ id: "ptrn_x", updatedAt: stamp, status: "erledigt", rpe: 6 }] }))).toBe(1);
    expect(() => actions.importJson(file({}))).toThrow("keine Linie-Planung");
    expect(() => actions.importJson("{{{")).toThrow();
  });

  it("goes out and comes back the same", () => {
    const before = getState().doc;
    const text = actions.exportJson();
    actions.importJson(text);
    expect(getState().doc).toEqual(before);
  });
});
