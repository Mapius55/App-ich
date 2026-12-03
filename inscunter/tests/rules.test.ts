import { describe, expect, it } from "vitest";
import type { Group, Meetup, Reel, User } from "../src/domain/types";
import {
  canCheckIn,
  contactState,
  dailyInvitation,
  handleProblem,
  initials,
  isQuietHour,
  joinBlockReason,
  joinMeetup,
  leaveMeetup,
  levelFits,
  meetupRole,
  noticesForToday,
  placesLeft,
  playableSeconds,
  showsPhoto,
  suggestHandle,
  todaysFeed,
} from "../src/domain/rules";

const now = new Date(2026, 11, 2, 17, 0); // Mittwoch, 2. Dezember 2026, 17 Uhr

function user(id: string, extra: Partial<User> = {}): User {
  return {
    id,
    name: id,
    handle: id,
    bio: "",
    region: "Chur",
    ageGroup: "18-30",
    interests: [],
    levels: {},
    freeDays: [],
    hue: 0,
    followers: 0,
    following: 0,
    met: 0,
    ...extra,
  };
}

function meetup(id: string, extra: Partial<Meetup> = {}): Meetup {
  return {
    id,
    title: id,
    interest: "schnee",
    hostId: "host",
    start: new Date(2026, 11, 5, 6, 42).toISOString(),
    durationMin: 120,
    placeName: "Brambrüesch",
    meetPoint: "Talstation",
    lat: 46.84,
    lon: 9.52,
    level: 1,
    material: [],
    capacity: 3,
    attendeeIds: ["host"],
    waitlistIds: [],
    ...extra,
  };
}

function reel(id: string, authorId: string, hoursAgo: number, extra: Partial<Reel> = {}): Reel {
  return {
    id,
    authorId,
    slides: [{ kind: "photo", url: "x.jpg" }],
    caption: "",
    interest: "berg",
    placeName: "Chur",
    takenAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
    likes: 0,
    ...extra,
  };
}

describe("Ruhe", () => {
  it("gilt von 22 bis 7 Uhr", () => {
    expect(isQuietHour(new Date(2026, 0, 1, 22, 0))).toBe(true);
    expect(isQuietHour(new Date(2026, 0, 1, 6, 59))).toBe(true);
    expect(isQuietHour(new Date(2026, 0, 1, 7, 0))).toBe(false);
    expect(isQuietHour(new Date(2026, 0, 1, 21, 59))).toBe(false);
  });
});

describe("Treffen", () => {
  it("zählt freie Plätze", () => {
    expect(placesLeft(meetup("m", { attendeeIds: ["host", "a"] }))).toBe(1);
    expect(placesLeft(meetup("m", { attendeeIds: ["host", "a", "b", "c"] }))).toBe(0);
  });

  it("nimmt eine Zusage an, solange Platz ist", () => {
    const m = joinMeetup(meetup("m"), "me");
    expect(m.attendeeIds).toContain("me");
    expect(meetupRole(m, "me")).toBe("dabei");
  });

  it("setzt bei vollem Treffen auf die Warteliste", () => {
    const full = meetup("m", { attendeeIds: ["host", "a", "b"] });
    expect(meetupRole(full, "me")).toBe("voll");
    const m = joinMeetup(full, "me");
    expect(m.attendeeIds).not.toContain("me");
    expect(m.waitlistIds).toEqual(["me"]);
    expect(meetupRole(m, "me")).toBe("warteliste");
  });

  it("zählt eine doppelte Zusage nicht doppelt", () => {
    const once = joinMeetup(meetup("m"), "me");
    expect(joinMeetup(once, "me")).toBe(once);
  });

  it("lässt bei einer Absage die erste Person der Warteliste nachrücken", () => {
    const full = meetup("m", { attendeeIds: ["host", "a", "me"], waitlistIds: ["w1", "w2"] });
    const { meetup: after, promoted } = leaveMeetup(full, "me");
    expect(promoted).toBe("w1");
    expect(after.attendeeIds).toEqual(["host", "a", "w1"]);
    expect(after.waitlistIds).toEqual(["w2"]);
  });

  it("nimmt jemanden von der Warteliste, ohne die Zusagen zu ändern", () => {
    const full = meetup("m", { attendeeIds: ["host", "a", "b"], waitlistIds: ["me"] });
    const { meetup: after, promoted } = leaveMeetup(full, "me");
    expect(promoted).toBeUndefined();
    expect(after.waitlistIds).toEqual([]);
    expect(after.attendeeIds).toEqual(full.attendeeIds);
  });

  it("lässt die Leitung nicht absagen", () => {
    const m = meetup("m");
    expect(leaveMeetup(m, "host").meetup).toBe(m);
  });

  it("öffnet den Check-in 30 Minuten vor Beginn bis zum Ende", () => {
    const m = meetup("m");
    const start = new Date(m.start).getTime();
    expect(canCheckIn(m, new Date(start - 31 * 60_000))).toBe(false);
    expect(canCheckIn(m, new Date(start - 30 * 60_000))).toBe(true);
    expect(canCheckIn(m, new Date(start + 120 * 60_000))).toBe(true);
    expect(canCheckIn(m, new Date(start + 121 * 60_000))).toBe(false);
  });

  it("lässt 15- bis 17-Jährige nur bei geprüfter Leitung zusagen", () => {
    const young = user("me", { ageGroup: "15-17" });
    expect(joinBlockReason(meetup("m"), young, user("host"))).toMatch(/geprüfter Leitung/);
    expect(joinBlockReason(meetup("m"), young, user("host", { verifiedHost: true }))).toBeNull();
    expect(joinBlockReason(meetup("m"), user("me"), user("host"))).toBeNull();
  });

  it("zeigt Treffen bis eine Stufe über dem eigenen Niveau", () => {
    expect(levelFits(1, 2)).toBe(true);
    expect(levelFits(1, 3)).toBe(false);
    expect(levelFits(undefined, 2)).toBe(true);
    expect(levelFits(undefined, 3)).toBe(false);
  });
});

describe("Einladung des Tages", () => {
  const me = user("me", { interests: ["kochen"], levels: { kochen: 1 }, freeDays: [5] });

  it("wählt das Treffen, das am besten passt", () => {
    const a = meetup("a", { interest: "schnee", level: 3 });
    const b = meetup("b", { interest: "kochen", level: 1 });
    expect(dailyInvitation([a, b], me, now)?.meetup.id).toBe("b");
  });

  it("nennt die Gründe", () => {
    const inv = dailyInvitation([meetup("b", { interest: "kochen" })], me, now);
    expect(inv?.reasons).toEqual(["Dein Interesse", "Dein Niveau", "Du hast frei", "Noch 2 Plätze"]);
  });

  it("lädt nicht zu Treffen ein, bei denen ich schon dabei bin, und nicht zu vergangenen", () => {
    const joined = meetup("a", { attendeeIds: ["host", "me"] });
    const past = meetup("b", { start: new Date(2026, 10, 1, 9, 0).toISOString() });
    expect(dailyInvitation([joined, past], me, now)).toBeNull();
  });

  it("bleibt am selben Tag gleich", () => {
    const list = [meetup("a"), meetup("b"), meetup("c")];
    const first = dailyInvitation(list, me, now)?.meetup.id;
    const later = dailyInvitation([...list].reverse(), me, new Date(2026, 11, 2, 21, 0))?.meetup.id;
    expect(later).toBe(first);
  });
});

describe("Feed", () => {
  const ctx = { now, meId: "me", myGroupIds: ["g1"], followingIds: ["f"], myInterests: ["kochen" as const] };

  it("zeigt nur die letzten 24 Stunden und hört dann auf", () => {
    const feed = todaysFeed([reel("neu", "x", 2), reel("alt", "x", 25), reel("morgen", "x", -3)], ctx);
    expect(feed.map((f) => f.reel.id)).toEqual(["neu"]);
  });

  it("ordnet: eigene, Gruppe, Gefolgte, Interesse, Region; darin das Neueste zuerst", () => {
    const feed = todaysFeed(
      [
        reel("region", "x", 1),
        reel("interesse", "x", 1, { interest: "kochen" }),
        reel("gefolgt-alt", "f", 9),
        reel("gefolgt-neu", "f", 2),
        reel("gruppe", "x", 20, { groupId: "g1" }),
        reel("eigen", "me", 23),
      ],
      ctx,
    );
    expect(feed.map((f) => f.reel.id)).toEqual(["eigen", "gruppe", "gefolgt-neu", "gefolgt-alt", "interesse", "region"]);
    expect(feed.map((f) => f.source)).toEqual(["eigen", "gruppe", "gefolgt", "gefolgt", "interesse", "region"]);
  });

  it("lässt Blockierte weg", () => {
    const feed = todaysFeed([reel("a", "x", 1), reel("b", "bad", 1)], { ...ctx, blockedIds: ["bad"] });
    expect(feed.map((f) => f.reel.id)).toEqual(["a"]);
  });

  it("zeigt von einem Video höchstens 30 Sekunden", () => {
    expect(playableSeconds(12)).toBe(12);
    expect(playableSeconds(95)).toBe(30);
    expect(playableSeconds(undefined)).toBe(30);
  });
});

describe("Menschen", () => {
  const groups: Group[] = [
    { id: "g", name: "G", interest: "berg", region: "", kind: "offen", about: "", memberIds: ["me", "a"] },
  ];

  it("erlaubt Direktnachrichten erst nach einer Begegnung", () => {
    expect(contactState("me", "a", ["a"], groups)).toBe("offen");
    expect(contactState("me", "a", [], groups)).toBe("anfrage");
    expect(contactState("me", "b", [], groups)).toBe("zu");
  });

  it("zeigt Fotos anderer erst nach dem Treffen", () => {
    const other = user("a", { avatar: { kind: "photo", url: "a.jpg" } });
    expect(showsPhoto("me", other, [])).toBe(false);
    expect(showsPhoto("me", other, ["a"])).toBe(true);
    expect(showsPhoto("a", other, [])).toBe(true);
    expect(showsPhoto("me", user("b"), ["b"])).toBe(false);
  });
});

describe("Mitteilungen", () => {
  it("zeigt höchstens drei pro Tag, die neuesten zuerst", () => {
    const at = (h: number, day = 2) => new Date(2026, 11, day, h, 0).toISOString();
    const list = [
      { id: "1", text: "", at: at(8) },
      { id: "2", text: "", at: at(9) },
      { id: "3", text: "", at: at(10) },
      { id: "4", text: "", at: at(11) },
      { id: "gestern", text: "", at: at(12, 1) },
    ];
    expect(noticesForToday(list, now).map((n) => n.id)).toEqual(["4", "3", "2"]);
  });
});

describe("Profil", () => {
  it("bildet Initialen", () => {
    expect(initials("Ladina Derungs")).toBe("LD");
    expect(initials("Gian")).toBe("GI");
    expect(initials("  ")).toBe("?");
  });

  it("schlägt einen Benutzernamen vor", () => {
    expect(suggestHandle("Jürg Müller-Caflisch")).toBe("juerg.mueller.caflis");
    expect(suggestHandle("Anna Maria Bernasconi X")).toBe("anna.maria.bernascon");
    expect(suggestHandle("Seraina Cavegn-Deplaz A")).toBe("seraina.cavegn.depla");
    expect(suggestHandle("Aaaaaaaaa Bbbbbbbbb C")).toBe("aaaaaaaaa.bbbbbbbbb");
    expect(suggestHandle("  Élodie  ")).toBe("elodie");
  });

  it("prüft Benutzernamen", () => {
    expect(handleProblem("ab", [])).toMatch(/Mindestens 3/);
    expect(handleProblem("Gross", [])).toMatch(/Kleinbuchstaben/);
    expect(handleProblem("gian.caduff", ["gian.caduff"])).toMatch(/vergeben/);
    expect(handleProblem("neu_hier.1", [])).toBeNull();
  });
});
