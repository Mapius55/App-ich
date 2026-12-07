// Der Sonntags-Rückblick: nur sonntags, nur mit Treffen, «neu» heisst vor dieser Woche nie gesehen.
import { describe, expect, it } from "vitest";
import { ME, type Meetup, type World } from "../src/domain/types";
import { wochenRueckblick } from "../src/app/world";

const treffen = (id: string, start: Date, leute: string[], extra: Partial<Meetup> = {}): Meetup =>
  ({ id, hostId: leute[0], title: id, short: id, runde: "", start: start.toISOString(), durationMin: 60, place: "", region: "", capacity: 8, attendeeIds: leute, cover: { kind: "photo", src: "" }, ...extra }) as unknown as Meetup;
const welt = (ms: Meetup[]): World => ({ meetups: Object.fromEntries(ms.map((m) => [m.id, m])) }) as unknown as World;

const SONNTAG = new Date(2026, 11, 13, 18, 0); // So 13. Dez 2026
const tag = (d: number, h = 10) => new Date(2026, 11, d, h, 0);

describe("Sonntags-Rückblick", () => {
  it("gibt es nur sonntags", () => {
    const w = welt([treffen("a", tag(12), [ME, "u1"])]);
    expect(wochenRueckblick(w, new Date(2026, 11, 12, 18))).toBeNull();
    expect(wochenRueckblick(w, SONNTAG)).not.toBeNull();
  });
  it("fehlt ganz, wenn ich bei keinem Treffen war", () => {
    expect(wochenRueckblick(welt([treffen("a", tag(12), ["u1", "u2"])]), SONNTAG)).toBeNull();
  });
  it("zählt die Treffen ab Montag, die Leute und wer neu ist", () => {
    const w = welt([
      treffen("alt", tag(1), [ME, "u1"]),
      treffen("mo", tag(7), [ME, "u1", "u2"]),
      treffen("sa", tag(12), [ME, "u2", "u3"]),
      treffen("verpasst", tag(10), [ME, "u4"], { missedIds: [ME] } as Partial<Meetup>),
      treffen("kommt", tag(13, 20), [ME, "u5"]),
    ]);
    const r = wochenRueckblick(w, SONNTAG)!;
    expect(r.runden.map((m) => m.id)).toEqual(["sa", "mo"]);
    expect(r.leute.sort()).toEqual(["u1", "u2", "u3"]);
    expect(r.neu.sort()).toEqual(["u2", "u3"]);
  });
});
