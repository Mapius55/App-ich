// Die Regeln aus den Heften, als Beispiele geprüft. «Heute» ist Donnerstag, 3. Dezember 2026: der Tag der Zeichnungen.

import { describe, expect, it } from "vitest";
import type { Meetup, Part, Reel, User } from "../src/domain/types";
import {
  CAPTION_MAX,
  WORD_MAX,
  canAddPart,
  clampCaption,
  clampWord,
  followersLine,
  guessInvite,
  guestMayDismiss, guestMustSignIn,
  initials,
  isFindable,
  joinMeetup,
  lastShared,
  leaveMeetup,
  nextLine,
  nextMeetupOf,
  parseWhen,
  partProgress,
  placesLine,
  roundMates,
  searchPeople,
  shortName,
  whenLine,
} from "../src/domain/rules";
import { GENUG, kenntAlle } from "../src/ui/orte";

const NOW = new Date(2026, 11, 3, 10, 0);
const iso = (tage: number, h = 18) => new Date(2026, 11, 3 + tage, h, 0).toISOString();
const treffen = (id: string, tage: number, mit: string[], cap = 4, host = mit[0]): Meetup => ({
  id, title: `Treffen ${id}`, short: id, group: "", hostId: host, start: iso(tage), durationMin: 120, place: "Arcas, Chur", region: "Chur", facts: "", capacity: cap, attendeeIds: mit, cover: { kind: "photo", url: "x.jpg" }, form: "g",
});
const mensch = (id: string, name: string): User => ({ id, name, region: "Chur", followers: 0 });
const reel = (id: string, authorId: string): Reel => ({ id, authorId, slides: [{ kind: "photo", url: "x.jpg" }], caption: "", takenAt: iso(-1) });

describe("Namen", () => {
  it("zeigt Vorname und ersten Buchstaben des Nachnamens", () => {
    expect(shortName("Andri Camenisch")).toBe("Andri C.");
    expect(shortName("  Anna  Maria   Tuor ")).toBe("Anna T.");
    expect(shortName("Nina")).toBe("Nina");
    expect(shortName("")).toBe("");
  });
  it("macht aus dem Namen zwei Buchstaben", () => {
    expect(initials("Andri Camenisch")).toBe("AC");
    expect(initials("nina")).toBe("NI");
    expect(initials(" ")).toBe("?");
  });
  it("nennt Folgende nur gerundet und erst ab zehn (Regel 9)", () => {
    expect(followersLine(9)).toBe("");
    expect(followersLine(47)).toBe("rund 50 folgen");
    expect(followersLine(240)).toBe("rund 200 folgen");
    expect(followersLine(1620)).toBe("rund 2000 folgen");
  });
});

describe("Gast (Entscheidung 15, Weg C)", () => {
  it("verlangt die Anmeldung beim Tun sofort", () => {
    expect(guestMustSignIn(0, "tun")).toBe(true);
  });
  it("lässt 20 Sekunden schauen und fragt dann beim nächsten Wechsel", () => {
    expect(guestMustSignIn(19, "wechsel")).toBe(false);
    expect(guestMustSignIn(20, "wechsel")).toBe(true);
  });
  it("fragt spätestens nach 60 Sekunden", () => {
    expect(guestMustSignIn(59, "zeit")).toBe(false);
    expect(guestMustSignIn(60, "zeit")).toBe(true);
  });
  it("lässt das Blatt weglegen, solange das Fenster läuft, danach nicht mehr", () => {
    expect(guestMayDismiss(5)).toBe(true);
    expect(guestMayDismiss(19)).toBe(true);
    expect(guestMayDismiss(20)).toBe(false);
  });
});

describe("Wörter unter den Zeichen der Leiste", () => {
  it("bleiben, bis jeder der vier Orte oft genug besucht wurde", () => {
    expect(kenntAlle([])).toBe(false);
    expect(kenntAlle([GENUG, GENUG, GENUG, 0])).toBe(false);
    expect(kenntAlle([GENUG, GENUG, GENUG, GENUG - 1])).toBe(false);
    expect(kenntAlle([GENUG, GENUG, GENUG, GENUG])).toBe(true);
  });
});

describe("Plätze und Zusagen", () => {
  const m = treffen("a", 1, ["u1", "u2"], 4);
  it("zählt die freien Plätze in Worten", () => {
    expect(placesLine(m)).toBe("Noch 2 Plätze");
    expect(placesLine(joinMeetup(m, "u3"))).toBe("Noch 1 Platz");
    expect(placesLine(joinMeetup(joinMeetup(m, "u3"), "u4"))).toBe("Voll");
  });
  it("nimmt niemanden doppelt und niemanden in eine volle Runde", () => {
    expect(joinMeetup(m, "u1")).toBe(m);
    const voll = joinMeetup(joinMeetup(m, "u3"), "u4");
    expect(joinMeetup(voll, "u5")).toBe(voll);
  });
  it("gibt den Platz beim Absagen wieder frei", () => {
    expect(leaveMeetup(m, "u2").attendeeIds).toEqual(["u1"]);
    expect(leaveMeetup(m, "u9")).toBe(m);
  });
  it("findet das nächste Treffen einer Person und schreibt die Zeile unter den Namen", () => {
    const alle = [treffen("spaet", 5, ["u1"]), treffen("bald", 2, ["u2", "u1"]), treffen("war", -3, ["u1"])];
    expect(nextMeetupOf("u1", alle, NOW)?.id).toBe("bald");
    expect(nextMeetupOf("u7", alle, NOW)).toBeUndefined();
    expect(nextLine({ ...alle[1], short: "Skitour" })).toBe("Nächstes: Sa 5. Dez, Skitour");
  });
});

describe("Leute suchen (Entscheidung 20, Weg B)", () => {
  const leute = [mensch("me", "Marta Beispiel"), mensch("u1", "Mara Riedi"), mensch("u2", "Marco Still"), mensch("u3", "Nina Caduff")];
  const runden = [treffen("alt", -40, ["u3", "me"]), treffen("neu", -2, ["u1", "me"]), treffen("fremd", -1, ["u2", "u3"])];
  const reels = [reel("r1", "u3")];
  it("kennt die Leute aus den eigenen Runden, die neueste Runde zuerst", () => {
    expect(roundMates("me", runden)).toEqual(["u1", "u3"]);
    expect(lastShared("me", "u3", runden, NOW)?.id).toBe("alt");
  });
  it("findet, wer ein Reel zeigt oder mit dir in einer Runde war, und sonst niemanden", () => {
    expect(isFindable("u3", null, reels, runden)).toBe(true);
    expect(isFindable("u1", null, reels, runden)).toBe(false);
    expect(isFindable("u1", "me", reels, runden)).toBe(true);
    expect(isFindable("u2", "me", reels, runden)).toBe(false);
    expect(isFindable("me", "me", reels, runden)).toBe(false);
  });
  it("zeigt ohne Eingabe die eigenen Runden, einem Gast nichts", () => {
    expect(searchPeople("", "me", leute, reels, runden).map((u) => u.id)).toEqual(["u1", "u3"]);
    expect(searchPeople(" ", null, leute, reels, runden)).toEqual([]);
  });
  it("sucht nach dem Anfang von Vor- oder Nachname", () => {
    expect(searchPeople("ma", "me", leute, reels, runden).map((u) => u.id)).toEqual(["u1"]);
    expect(searchPeople("Cad", null, leute, reels, runden).map((u) => u.id)).toEqual(["u3"]);
    expect(searchPeople("ina", null, leute, reels, runden)).toEqual([]);
  });
});

describe("Vorlagen im Reel (Entscheidungen 16 bis 18)", () => {
  const wort: Part = { kind: "wort", at: 0, x: 24, y: 644, text: "oben", align: "links" };
  const kreis: Part = { kind: "kreis", at: 0, x: 195, y: 400, r: 64, wide: 1.4 };
  const linie: Part = { kind: "linie", at: 0, a: [120, 300], m: [103, 378], b: [112, 450] };
  it("erlaubt höchstens drei Teile je Bild", () => {
    expect(canAddPart([wort, kreis])).toBe(true);
    expect(canAddPart([wort, kreis, linie])).toBe(false);
  });
  it("hält ein Wort auf einer Zeile mit 24 Zeichen und den Satz bei 44", () => {
    expect(clampWord("Kaffee\num  zehn")).toBe("Kaffee um zehn");
    expect(clampWord("x".repeat(40))).toHaveLength(WORD_MAX);
    expect(clampCaption("y".repeat(80))).toHaveLength(CAPTION_MAX);
  });
  it("lässt Kreis, Linie und Wort nacheinander kommen: 0,3 s gezogen, 0,1 s gesetzt", () => {
    const zur = (t: number) => partProgress([wort, kreis, linie], () => t).map((x) => Math.round(x * 100) / 100);
    expect(zur(0)).toEqual([0, 0, 0]);
    expect(zur(0.15)).toEqual([0, 0.5, 0]);
    expect(zur(0.45)).toEqual([0, 1, 0.5]);
    expect(zur(0.65)).toEqual([0.5, 1, 1]);
    expect(zur(0.7)).toEqual([1, 1, 1]);
  });
  it("beginnt ein Teil im Video erst an seiner Stelle", () => {
    const spaet: Part = { ...wort, at: 4 };
    const seit = (t: number) => (p: Part) => t - p.at;
    expect(partProgress([spaet], seit(3.9))).toEqual([0]);
    expect(partProgress([spaet], seit(4.1))[0]).toBeCloseTo(1);
  });
});

describe("Einladen in eigenen Worten", () => {
  it("liest Tag, Beginn und Ende aus einem Satz", () => {
    expect(parseWhen("Samstag früh 6:42, zurück gegen Mittag", NOW)).toEqual({ dayOffset: 2, minutes: 402, endMinutes: 720 });
    expect(parseWhen("Sa 5. Dez, 06:42 bis etwa 12", NOW)).toEqual({ dayOffset: 2, minutes: 402, endMinutes: 720 });
    expect(parseWhen("morgen um 18 Uhr", NOW)).toEqual({ dayOffset: 1, minutes: 1080, endMinutes: null });
    expect(parseWhen("5.12. 19.30", NOW)).toEqual({ dayOffset: 2, minutes: 1170, endMinutes: null });
    expect(parseWhen("übermorgen ab 9", NOW)).toEqual({ dayOffset: 2, minutes: 540, endMinutes: null });
    expect(parseWhen("heute Abend", NOW)).toEqual({ dayOffset: 0, minutes: null, endMinutes: null });
  });
  it("nimmt für einen Wochentag den nächsten, nie heute, und für ein vergangenes Datum das nächste Jahr", () => {
    expect(parseWhen("Donnerstag 19 Uhr bis 21 Uhr", NOW)).toEqual({ dayOffset: 7, minutes: 1140, endMinutes: 1260 });
    expect(parseWhen("1. Dez um 8", NOW).dayOffset).toBe(363);
  });
  it("rät nichts, wo nichts steht", () => {
    expect(parseWhen("irgendwann", NOW)).toEqual({ dayOffset: null, minutes: null, endMinutes: null });
    expect(parseWhen("bis 12 um 14 Uhr", NOW).endMinutes).toBeNull();
  });
  it("schreibt die Zeile «Wann» wie im Heft", () => {
    expect(whenLine({ dayOffset: 2, minutes: 402, endMinutes: 720 }, NOW)).toBe("Sa 5. Dez, 06:42 bis etwa 12");
    expect(whenLine({ dayOffset: 1, minutes: 1080, endMinutes: 1290 }, NOW)).toBe("Fr 4. Dez, 18:00 bis etwa 21:30");
    expect(whenLine({ dayOffset: 0, minutes: null, endMinutes: null }, NOW)).toBe("Do 3. Dez");
    expect(whenLine({ dayOffset: null, minutes: 600, endMinutes: null }, NOW)).toBe("");
  });
  it("schlägt Was, Wann und Wo aus einem Satz vor", () => {
    expect(guessInvite("Skitour auf den Dreibündenstein. Samstag früh 6:42 bei der Talstation Brambrüesch, zurück gegen Mittag.", NOW)).toEqual({
      title: "Skitour Dreibündenstein", place: "Talstation Brambrüesch", dayOffset: 2, minutes: 402, endMinutes: 720,
    });
    expect(guessInvite("Jass im Arcas, morgen um 20 Uhr.", NOW)).toMatchObject({ title: "Jass", place: "Arcas", dayOffset: 1, minutes: 1200 });
  });
  it("hält einen Wochentag nicht für einen Ort", () => {
    expect(guessInvite("Wir töpfern am Mittwoch um 19 Uhr in der Werkstatt Thusis.", NOW)).toMatchObject({ title: "", place: "Werkstatt Thusis", dayOffset: 6, minutes: 1140 });
    expect(guessInvite("Lauf am Samstag", NOW)).toMatchObject({ title: "Lauf", place: "", dayOffset: 2 });
  });
  it("lässt leer, was der Satz nicht sagt", () => {
    expect(guessInvite("", NOW)).toEqual({ title: "", place: "", dayOffset: null, minutes: null, endMinutes: null });
  });
});
