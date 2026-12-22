// Linie: the sports. The catalogue is consistent, and a name as the training platform writes it
// (English catalogue names, German and French custom names) lands on the right sport and category;
// a name nobody knows becomes "Anderes".
import { describe, expect, it } from "vitest";
import { CATEGORIES, CATEGORY_ICON, CATEGORY_LABEL, MOMENT_HOUR, MOMENTS, PHASE_HOURS, PHASE_KINDS, PHASE_LABEL, SPORTS, sportByKey, sportFromName } from "../src/sport/lib/sports";

const key = (...names: (string | null | undefined)[]) => sportFromName(...names).key;

describe("the catalogue", () => {
  it("has one entry per key, each in a known category", () => {
    expect(new Set(SPORTS.map((s) => s.key)).size).toBe(SPORTS.length);
    for (const s of SPORTS) {
      expect(CATEGORIES, s.key).toContain(s.category);
      expect(s.label.trim(), s.key).not.toBe("");
    }
    for (const c of CATEGORIES) {
      expect(SPORTS.some((s) => s.category === c), c).toBe(true);
      expect(CATEGORY_LABEL[c]).toBeTruthy();
      expect(CATEGORY_ICON[c]).toBeTruthy();
    }
  });

  it("finds a sport by key and answers an unknown key with 'Anderes', keeping the key", () => {
    expect(sportByKey("slalom-ww")).toEqual({ key: "slalom-ww", label: "Slalom Wildwasser", category: "wasser" });
    expect(sportByKey("rumpf").category).toBe("kraft");
    expect(sportByKey("skitour").category).toBe("ausdauer");
    expect(sportByKey("gibtsnicht")).toEqual({ key: "gibtsnicht", label: "Anderes", category: "anderes" });
    expect(sportByKey("")).toEqual({ key: "", label: "Anderes", category: "anderes" });
  });

  it("offers hours for every kind of phase and an hour for every time of day", () => {
    for (const k of PHASE_KINDS) {
      expect(PHASE_HOURS[k], k).toBeGreaterThan(0);
      expect(PHASE_LABEL[k], k).toBeTruthy();
    }
    const hours = MOMENTS.map((m) => MOMENT_HOUR[m]);
    expect(hours).toEqual([...hours].sort((a, b) => a - b));
    expect(new Set(hours).size).toBe(MOMENTS.length);
  });
});

describe("sportFromName", () => {
  it("reads the platform's English names", () => {
    const cases: [string, string][] = [
      ["Wildwater gates", "slalom-ww"],
      ["Flatwater gates", "slalom-fw"],
      ["Flat water gates", "slalom-fw"],
      ["WTT", "slalom-ww"],
      ["FTT", "slalom-fw"],
      ["Kayak Cross", "kajak-cross"],
      ["Boatercross", "kajak-cross"],
      ["Kayak - Sea", "kajak-fw"],
      ["Kayak flatwater", "kajak-fw"],
      ["Kayak - River", "kajak-ww"],
      ["Kayak", "kajak-ww"],
      ["Paddling", "kajak-ww"],
      ["Kayak ergometer", "ergometer"],
      ["Canoe", "kanu"],
      ["Strength training", "kraft"],
      ["Bodybuilding", "kraft"],
      ["Crossfit", "kraft"],
      ["Core training", "rumpf"],
      ["Running", "laufen"],
      ["Trail", "laufen"],
      ["Cycling", "rad"],
      ["Mountain bike", "rad"],
      ["Home trainer", "rad"],
      ["Roller ski", "langlauf"],
      ["XC Ski", "langlauf"],
      ["Ski mountaineering", "skitour"],
      ["Swimming", "schwimmen"],
      ["Open water", "schwimmen"],
      ["Rowing", "rudern"],
      ["Hiking", "wandern"],
      ["Walking", "wandern"],
      ["Stretching", "mobility"],
      ["Yoga", "mobility"],
    ];
    for (const [name, want] of cases) expect(key(name), name).toBe(want);
  });

  it("reads German names", () => {
    const cases: [string, string][] = [
      ["Slalom Wildwasser", "slalom-ww"],
      ["Slalom Flachwasser", "slalom-fw"],
      ["Slalom", "slalom-ww"],
      ["Kajak Cross", "kajak-cross"],
      ["Kajak Flachwasser", "kajak-fw"],
      ["Kajak auf dem See", "kajak-fw"],
      ["Stausee locker", "kajak-fw"],
      ["Kajak Wildwasser", "kajak-ww"],
      ["Kajak Fluss", "kajak-ww"],
      ["Paddelergometer", "ergometer"],
      ["Kanu", "kanu"],
      ["Canadier Technik", "kanu"],
      ["Krafttraining", "kraft"],
      ["Rumpfstabilität", "rumpf"],
      ["Langlauf", "langlauf"],
      ["Skilanglauf klassisch", "langlauf"],
      ["Skitour", "skitour"],
      ["Dauerlauf", "laufen"],
      ["Jogging", "laufen"],
      ["Rennrad", "rad"],
      ["Velo", "rad"],
      ["Schwimmen", "schwimmen"],
      ["Rudern", "rudern"],
      ["Wandern", "wandern"],
      ["Beweglichkeit", "mobility"],
      ["Mobilisation", "mobility"],
    ];
    for (const [name, want] of cases) expect(key(name), name).toBe(want);
  });

  it("reads French names", () => {
    const cases: [string, string][] = [
      ["Slalom eau vive", "slalom-ww"],
      ["Slalom eau plate", "slalom-fw"],
      ["Musculation", "kraft"],
      ["Ski de fond", "langlauf"],
      ["Ski de rando", "skitour"],
      ["Course à pied", "laufen"],
      ["Vélo de route", "rad"],
      ["Natation", "schwimmen"],
      ["Marche", "wandern"],
    ];
    for (const [name, want] of cases) expect(key(name), name).toBe(want);
  });

  it("puts every recognised name into the category of its sport", () => {
    expect(sportFromName("Wildwater gates").category).toBe("wasser");
    expect(sportFromName("Kanu").category).toBe("wasser");
    expect(sportFromName("Strength training").category).toBe("kraft");
    expect(sportFromName("Rumpf").category).toBe("kraft");
    expect(sportFromName("Ski de fond").category).toBe("ausdauer");
    expect(sportFromName("Yoga").category).toBe("anderes");
    expect(sportFromName("Yoga").label).toBe("Beweglichkeit");
  });

  it("does not care about upper and lower case", () => {
    expect(key("WILDWATER GATES")).toBe("slalom-ww");
    expect(key("kraft")).toBe("kraft");
    expect(key("lAnGlAuF")).toBe("langlauf");
  });

  it("prefers the more specific sport where two rules could match", () => {
    expect(key("Kayak Cross")).not.toBe("kajak-ww");
    expect(key("Slalom Flachwasser")).not.toBe("slalom-ww");
    expect(key("Langlauf")).not.toBe("laufen");
    expect(key("Kajak Flachwasser")).not.toBe("kajak-ww");
    expect(key("Krafttraining Rumpf")).toBe("rumpf");
    expect(key("Skitour")).not.toBe("langlauf");
  });

  it("answers 'Anderes' for a name nobody knows, and for none at all", () => {
    for (const name of ["Schach", "Physiotherapie", "Training", "Wettkampf", "Sauna", "???", "  "]) {
      expect(sportFromName(name), name).toEqual({ key: "anderes", label: "Anderes", category: "anderes" });
    }
    expect(key()).toBe("anderes");
    expect(key(null)).toBe("anderes");
    expect(key(undefined, "", null)).toBe("anderes");
  });

  it("takes the first name that says something", () => {
    expect(key("Training", "Running")).toBe("laufen");
    expect(key(null, "Wildwater gates")).toBe("slalom-ww");
    expect(key("", undefined, "Kraft")).toBe("kraft");
    expect(key("Kraft", "Running")).toBe("kraft");
    expect(key("Running", "Kraft")).toBe("laufen");
  });

  // ---------- found while testing: these names land on the wrong sport ----------

  it("reads the French 'Canoë'", () => {
    expect(key("Canoë")).toBe("kanu");
  });

  it("reads the German 'Paddeln'", () => {
    expect(key("Paddeln")).toBe("kajak-ww");
    expect(sportFromName("Paddeltraining locker").category).toBe("wasser");
  });

  // an ergometer is the paddle machine, unless its name says rowing or cycling
  it("keeps a rowing ergometer with rowing and a bike ergometer with cycling", () => {
    expect(sportFromName("Ruderergometer").category).toBe("ausdauer");
    expect(key("Ruderergometer")).toBe("rudern");
    expect(key("Rad Ergometer")).toBe("rad");
  });

  it("reads 'Run' as running", () => {
    expect(key("Long Run")).toBe("laufen");
    expect(key("Easy run")).toBe("laufen");
  });
});
