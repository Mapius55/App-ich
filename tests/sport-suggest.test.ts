// Linie: competitions the training platform knows are offered as races for the line (looseRaces), until
// an own race covers their day.
import { describe, expect, it } from "vitest";
import { addDays } from "../src/sport/lib/dates";
import { demoDoc, demoExt } from "../src/sport/lib/demo";
import { buildEntries, looseRaces, races } from "../src/sport/lib/metrics";
import { emptyDoc, type Day, type ExtData, type ExtPlanned, type Race } from "../src/sport/lib/types";

const NOW: Day = "2026-12-22";
const planned = (over: Partial<ExtPlanned>): ExtPlanned => ({ id: "pcmp_a", kind: "competition", day: "2027-01-30", time: null, moment: null, title: "Clubrennen", minutes: null, distanceKm: null, description: null, location: null, ...over });
const ext = (list: ExtPlanned[]): ExtData => ({ done: [], planned: list, recovery: [], fetchedAt: 0, lastSyncAt: null });
const race = (over: Partial<Race>): Race => ({ id: "r1", updatedAt: 1, title: "Clubrennen", day: "2027-01-30", priority: "B", ...over });
const loose = (list: ExtPlanned[], raceList: Race[] = [], from: Day = NOW) => looseRaces(buildEntries(emptyDoc(), ext(list), NOW), raceList, from).map((e) => `${e.day} ${e.title}`);

describe("looseRaces", () => {
  it("offers a competition from the plan that has no race on its day", () => {
    expect(loose([planned({})])).toEqual(["2027-01-30 Clubrennen"]);
  });

  it("leaves trainings alone", () => {
    expect(loose([planned({ id: "ptrn_a", kind: "training", title: "Slalom", minutes: 60 })])).toEqual([]);
  });

  it("is quiet once an own race covers the day, also as one of several days", () => {
    expect(loose([planned({})], [race({})])).toEqual([]);
    expect(loose([planned({})], [race({ day: "2027-01-29", endDay: "2027-01-31" })])).toEqual([]);
    expect(loose([planned({})], [race({ day: "2027-01-31" })])).toEqual(["2027-01-30 Clubrennen"]);
    expect(loose([planned({})], [race({ day: "2027-01-28", endDay: "2027-01-29" })])).toEqual(["2027-01-30 Clubrennen"]);
  });

  it("offers one per day, in the order of the days, and nothing before the first day asked for", () => {
    const list = [planned({ id: "pcmp_c", day: "2027-03-20", title: "Später" }), planned({ id: "pcmp_a" }), planned({ id: "pcmp_b", title: "Zweiter Lauf" }), planned({ id: "pcmp_d", day: "2026-12-20", title: "Vorbei" })];
    expect(loose(list)).toEqual(["2027-01-30 Clubrennen", "2027-03-20 Später"]);
    expect(loose(list, [], "2027-02-01")).toEqual(["2027-03-20 Später"]);
  });

  it("the invented season holds one such competition, on a day without a race", () => {
    const doc = demoDoc(NOW);
    const found = looseRaces(buildEntries(doc, demoExt(NOW), NOW), races(doc), NOW);
    expect(found.map((e) => e.title)).toEqual(["Clubrennen"]);
    expect(found[0].day > NOW && found[0].day < addDays(NOW, 60)).toBe(true);
  });
});
