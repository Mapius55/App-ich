// Die Regeln von inscunter: «menschlich statt süchtig».
// Reine Funktionen, damit jede Regel einzeln geprüft werden kann.

import type { Group, Id, InterestId, Level, Meetup, Notice, Reel, User } from "./types";
import { DAY, dayKey, weekdayIndex } from "./time";

export const REEL_MAX_SECONDS = 30;
export const REEL_MAX_SLIDES = 8;
export const GROUP_MAX_MEMBERS = 12;
export const NOTICES_PER_DAY = 3;
export const CAPTION_MAX = 160;
export const QUIET_FROM = 22;
export const QUIET_UNTIL = 7;

/** Ruhe von 22 bis 7 Uhr: kein Feed, keine Mitteilungen. */
export function isQuietHour(d: Date): boolean {
  const h = d.getHours();
  return h >= QUIET_FROM || h < QUIET_UNTIL;
}

// ---------- Treffen ----------

export function placesLeft(m: Meetup): number {
  return Math.max(0, m.capacity - m.attendeeIds.length);
}

export type MeetupRole = "leitung" | "dabei" | "warteliste" | "frei" | "voll";

export function meetupRole(m: Meetup, userId: Id): MeetupRole {
  if (m.hostId === userId) return "leitung";
  if (m.attendeeIds.includes(userId)) return "dabei";
  if (m.waitlistIds.includes(userId)) return "warteliste";
  return placesLeft(m) > 0 ? "frei" : "voll";
}

/** Zusagen. Ist das Treffen voll, kommt man auf die Warteliste. */
export function joinMeetup(m: Meetup, userId: Id): Meetup {
  if (m.attendeeIds.includes(userId) || m.waitlistIds.includes(userId)) return m;
  if (placesLeft(m) > 0) return { ...m, attendeeIds: [...m.attendeeIds, userId] };
  return { ...m, waitlistIds: [...m.waitlistIds, userId] };
}

/** Absagen. Wird ein Platz frei, rückt die erste Person der Warteliste nach. */
export function leaveMeetup(m: Meetup, userId: Id): { meetup: Meetup; promoted?: Id } {
  if (m.waitlistIds.includes(userId)) {
    return { meetup: { ...m, waitlistIds: m.waitlistIds.filter((id) => id !== userId) } };
  }
  if (!m.attendeeIds.includes(userId) || m.hostId === userId) return { meetup: m };
  const attendeeIds = m.attendeeIds.filter((id) => id !== userId);
  const [promoted, ...rest] = m.waitlistIds;
  if (promoted) {
    return { meetup: { ...m, attendeeIds: [...attendeeIds, promoted], waitlistIds: rest }, promoted };
  }
  return { meetup: { ...m, attendeeIds } };
}

export function isUpcoming(m: Meetup, now: Date): boolean {
  return new Date(m.start).getTime() + m.durationMin * 60_000 > now.getTime();
}

/** Check-in geht von 30 Minuten vor Beginn bis zum Ende des Treffens. */
export function canCheckIn(m: Meetup, now: Date): boolean {
  const start = new Date(m.start).getTime();
  const t = now.getTime();
  return t >= start - 30 * 60_000 && t <= start + m.durationMin * 60_000;
}

/** Mit 15 bis 17 geht eine Zusage nur bei geprüfter Leitung. Gibt den Grund zurück oder `null`. */
export function joinBlockReason(m: Meetup, me: User, host: User | undefined): string | null {
  if (m.hostId === me.id) return null;
  if (me.ageGroup === "15-17" && !host?.verifiedHost) {
    return "Mit 15 bis 17 kannst du nur bei Treffen mit geprüfter Leitung zusagen.";
  }
  return null;
}

/** Passt das Niveau? Man sieht Treffen auf der eigenen Stufe und eine darüber. */
export function levelFits(own: Level | undefined, required: Level): boolean {
  return required <= (own ?? 1) + 1;
}

// ---------- Die eine Einladung pro Tag ----------

export interface Invitation {
  meetup: Meetup;
  reasons: string[];
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Warum ein Treffen zu einer Person passt, und wie gut. */
export function invitationFit(m: Meetup, me: User): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  if (me.interests.includes(m.interest)) {
    score += 4;
    reasons.push("Dein Interesse");
  }
  if (levelFits(me.levels[m.interest], m.level)) {
    score += 2;
    reasons.push("Dein Niveau");
  } else {
    score -= 3;
  }
  if (me.freeDays.includes(weekdayIndex(new Date(m.start)))) {
    score += 2;
    reasons.push("Du hast frei");
  }
  const left = placesLeft(m);
  if (left > 0) {
    score += 2;
    reasons.push(left === 1 ? "Noch 1 Platz" : `Noch ${left} Plätze`);
  } else {
    score -= 2;
    reasons.push("Warteliste");
  }
  return { score, reasons };
}

/**
 * Wählt genau ein Treffen für heute aus. Es zählt, was zur Person passt
 * (Interesse, Niveau, freie Tage) und ob noch Platz ist. Am selben Tag
 * kommt immer dieselbe Einladung, auch nach einem Neustart.
 */
export function dailyInvitation(meetups: Meetup[], me: User, now: Date): Invitation | null {
  const today = dayKey(now);
  let best: { score: number; tie: number; inv: Invitation } | null = null;
  for (const m of meetups) {
    if (!isUpcoming(m, now)) continue;
    if (m.hostId === me.id || m.attendeeIds.includes(me.id) || m.waitlistIds.includes(me.id)) continue;
    if (new Date(m.start).getTime() <= now.getTime()) continue;
    const inDays = (new Date(m.start).getTime() - now.getTime()) / DAY;
    if (inDays > 8) continue;
    const { score, reasons } = invitationFit(m, me);
    const tie = hash(`${today}:${m.id}`);
    if (!best || score > best.score || (score === best.score && tie > best.tie)) {
      best = { score, tie, inv: { meetup: m, reasons } };
    }
  }
  return best?.inv ?? null;
}

// ---------- Feed ----------

export type FeedSource = "eigen" | "gruppe" | "gefolgt" | "interesse" | "region";

export interface FeedItem {
  reel: Reel;
  source: FeedSource;
}

export interface FeedContext {
  now: Date;
  meId: Id;
  myGroupIds: Id[];
  followingIds: Id[];
  myInterests: InterestId[];
  blockedIds?: Id[];
}

const SOURCE_ORDER: FeedSource[] = ["eigen", "gruppe", "gefolgt", "interesse", "region"];

/**
 * Der Feed zeigt nur, was in den letzten 24 Stunden aufgenommen wurde, und
 * hört dann auf. Reihenfolge: eigene Reels, Gruppen, Gefolgte, Interessen,
 * Region. Innerhalb davon das Neueste zuerst. Es gibt keine Sortierung nach
 * Verweildauer.
 */
export function todaysFeed(reels: Reel[], ctx: FeedContext): FeedItem[] {
  const cutoff = ctx.now.getTime() - DAY;
  const blocked = new Set(ctx.blockedIds ?? []);
  const items: FeedItem[] = [];
  for (const reel of reels) {
    const t = new Date(reel.takenAt).getTime();
    if (t < cutoff || t > ctx.now.getTime() + 60_000) continue;
    if (blocked.has(reel.authorId)) continue;
    let source: FeedSource = "region";
    if (reel.authorId === ctx.meId) source = "eigen";
    else if (reel.groupId && ctx.myGroupIds.includes(reel.groupId)) source = "gruppe";
    else if (ctx.followingIds.includes(reel.authorId)) source = "gefolgt";
    else if (ctx.myInterests.includes(reel.interest)) source = "interesse";
    items.push({ reel, source });
  }
  return items.sort((a, b) => {
    const s = SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source);
    if (s !== 0) return s;
    return new Date(b.reel.takenAt).getTime() - new Date(a.reel.takenAt).getTime();
  });
}

export const FEED_SOURCE_LABEL: Record<FeedSource, string> = {
  eigen: "Dein Reel",
  gruppe: "Aus deiner Gruppe",
  gefolgt: "Du folgst",
  interesse: "Dein Interesse",
  region: "Aus der Region",
};

/** Ein Video darf höchstens 30 Sekunden zeigen. */
export function playableSeconds(duration: number | undefined): number {
  if (!duration || !Number.isFinite(duration)) return REEL_MAX_SECONDS;
  return Math.min(duration, REEL_MAX_SECONDS);
}

// ---------- Menschen ----------

export function sharedGroups(a: Id, b: Id, groups: Group[]): Group[] {
  return groups.filter((g) => g.memberIds.includes(a) && g.memberIds.includes(b));
}

export type Contact = "offen" | "anfrage" | "zu";

/**
 * Direktnachrichten gehen erst nach einer Begegnung. Vorher bleibt nur die
 * Anfrage über eine gemeinsame Gruppe.
 */
export function contactState(meId: Id, otherId: Id, metIds: Id[], groups: Group[]): Contact {
  if (metIds.includes(otherId)) return "offen";
  return sharedGroups(meId, otherId, groups).length > 0 ? "anfrage" : "zu";
}

/** Fotos von anderen sieht man erst, wenn man sich getroffen hat. */
export function showsPhoto(viewerId: Id, user: User, metIds: Id[]): boolean {
  if (!user.avatar) return false;
  return user.id === viewerId || metIds.includes(user.id);
}

export function canJoinGroup(g: Group, userId: Id): boolean {
  return !g.memberIds.includes(userId) && g.memberIds.length < GROUP_MAX_MEMBERS;
}

// ---------- Mitteilungen ----------

/** Höchstens drei Mitteilungen pro Tag, und nur zu Treffen. */
export function noticesForToday(notices: Notice[], now: Date): Notice[] {
  const today = dayKey(now);
  return notices
    .filter((n) => dayKey(new Date(n.at)) === today)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, NOTICES_PER_DAY);
}

// ---------- Profil ----------

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function suggestHandle(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 20)
    .replace(/\.+$/, "");
}

/** Gibt eine Fehlermeldung zurück oder `null`, wenn der Name geht. */
export function handleProblem(handle: string, taken: string[]): string | null {
  if (handle.length < 3) return "Mindestens 3 Zeichen.";
  if (handle.length > 20) return "Höchstens 20 Zeichen.";
  if (!/^[a-z0-9._]+$/.test(handle)) return "Nur Kleinbuchstaben, Zahlen, Punkt und Unterstrich.";
  if (taken.includes(handle)) return "Dieser Name ist schon vergeben.";
  return null;
}
