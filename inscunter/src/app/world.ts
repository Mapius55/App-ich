// Setzt die Welt der anderen (vom Server oder die Beispiel-Welt) und den eigenen Zustand zu der Welt zusammen,
// die die App zeigt. Dazu Abfragen, die mehrere Bildschirme brauchen.

import type { Comment, Id, Meetup, Page, Reel, User, World } from "../domain/types";
import { ME } from "../domain/types";
import { isUpcoming, joinMeetup } from "../domain/rules";
import type { UserState } from "./state";

export function buildWorld(seed: World, s: UserState): World {
  const me: User = { id: ME, name: s.me.name || "Du", region: s.me.region ?? "Chur", followers: s.me.followers ?? 0, photo: s.me.photo, avatar: s.me.avatar, about: s.me.about, username: s.account?.username };
  const users: Record<Id, User> = { ...seed.users, [ME]: me };
  for (const id of s.following) {
    const u = users[id];
    if (u) users[id] = { ...u, followers: u.followers + 1 };
  }

  const joined = new Set(s.joined);
  const meetups: Record<Id, Meetup> = {};
  for (const m of Object.values(seed.meetups)) {
    // Ein Gast hat keine Geschichte: Die Beispiel-Runden gehören erst zu einem Konto.
    const base = s.account ? m : { ...m, attendeeIds: m.attendeeIds.filter((id) => id !== ME), missedIds: [] };
    meetups[m.id] = joined.has(m.id) ? joinMeetup(base, ME) : base;
  }
  for (const m of s.meetups) meetups[m.id] = m;

  const pages: Page[] = s.account ? seed.pages.map((p) => s.pages[p.id] ?? p) : [];
  for (const p of Object.values(s.pages)) if (!pages.some((x) => x.id === p.id)) pages.push(p);

  return {
    users,
    meetups,
    reels: [...s.reels, ...seed.reels],
    stories: [...s.stories, ...seed.stories],
    comments: [...seed.comments, ...s.comments],
    pages,
  };
}

// ---------- Abfragen ----------

const byStart = (a: Meetup, b: Meetup) => new Date(a.start).getTime() - new Date(b.start).getTime();

export function upcomingMeetups(w: World, now: Date): Meetup[] {
  return Object.values(w.meetups).filter((m) => isUpcoming(m, now)).sort(byStart);
}

export function pastMeetups(w: World, now: Date): Meetup[] {
  return Object.values(w.meetups).filter((m) => !isUpcoming(m, now)).sort(byStart);
}

/** Treffen, bei denen ich zugesagt habe, das nächste zuerst. */
export function myUpcoming(w: World, now: Date): Meetup[] {
  return upcomingMeetups(w, now).filter((m) => m.attendeeIds.includes(ME));
}

/** Meine vergangenen Treffen, das älteste zuerst: jedes ein Gipfel, ein verpasstes ein Tal. */
export function myHistory(w: World, now: Date): { meetup: Meetup; missed: boolean }[] {
  return pastMeetups(w, now)
    .filter((m) => m.attendeeIds.includes(ME) || (m.missedIds ?? []).includes(ME))
    .map((m) => ({ meetup: m, missed: (m.missedIds ?? []).includes(ME) }));
}

/**
 * Die Blätter des Notizbuchs, das neueste zuerst: ein Blatt je Treffen, bei dem ich war, dazu die freien Blätter.
 * Für ein Treffen, dem ich selbst zugesagt oder zu dem ich eingeladen habe, liegt danach ein leeres Blatt bereit.
 */
export function myPages(w: World, s: UserState, now: Date): Page[] {
  if (!s.account) return [];
  const pages = [...w.pages];
  const own = new Set([...s.joined, ...s.meetups.map((m) => m.id)]);
  for (const m of pastMeetups(w, now)) {
    if (!own.has(m.id) || !m.attendeeIds.includes(ME) || pages.some((p) => p.meetupId === m.id)) continue;
    pages.push({ id: `pg_${m.id}`, meetupId: m.id, title: m.title, items: [], shown: false });
  }
  const at = (p: Page) => new Date(p.at ?? w.meetups[p.meetupId]?.start ?? 0).getTime();
  return pages.sort((a, b) => at(b) - at(a));
}

/** Das letzte Treffen, bei dem ich war und noch nicht gesagt habe, wie es war. */
export function pendingAfter(w: World, s: UserState, now: Date): Meetup | undefined {
  if (!s.account) return undefined;
  return myPages(w, s, now)
    .map((p) => w.meetups[p.meetupId])
    .find((m): m is Meetup => !!m && m.attendeeIds.includes(ME) && !(m.id in s.answers));
}

export function reelsOf(w: World, authorId: Id): Reel[] {
  return w.reels.filter((r) => r.authorId === authorId).sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
}

export function commentsOf(w: World, reelId: Id): Comment[] {
  return w.comments.filter((c) => c.reelId === reelId).sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

/** Wie viele Menschen ich bei meinen Treffen getroffen habe: die Lichter unter der Bergkette. */
export function peopleMet(w: World, userId: Id, now: Date): number {
  const ids = new Set<Id>();
  for (const m of pastMeetups(w, now)) {
    if (!m.attendeeIds.includes(userId)) continue;
    for (const id of m.attendeeIds) if (id !== userId) ids.add(id);
  }
  return ids.size;
}
