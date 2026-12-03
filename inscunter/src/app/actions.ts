// Alles, was eine Person in der App tun kann. Jede Aktion verändert den
// eigenen Zustand über den Store; die Regeln dazu kommen aus `domain/rules`.

import type { Group, Id, InterestId, Level, Media, Meetup, Message, Reel, Settings, User, World } from "../domain/types";
import { ME } from "../domain/types";
import {
  CAPTION_MAX,
  GROUP_MAX_MEMBERS,
  REEL_MAX_SLIDES,
  canJoinGroup,
  joinBlockReason,
  joinMeetup,
  leaveMeetup,
  meetupRole,
  type MeetupRole,
} from "../domain/rules";
import { dayKey, fmtWhen } from "../domain/time";
import type { Persistence } from "./ports";
import type { Store } from "./store";
import type { UserState } from "./state";
import { buildWorld, meetupChatId } from "./world";

export interface AppContext {
  store: Store;
  persistence: Persistence;
  seed: World;
  clock: () => Date;
}

export function newId(prefix: string): Id {
  const rnd =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rnd}`;
}

export function currentWorld(app: AppContext): World {
  return buildWorld(app.seed, app.store.getState());
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

// ---------- Profil ----------

export function completeOnboarding(app: AppContext, profile: User): void {
  app.store.update((s) => ({ ...s, onboarded: true, me: { ...profile, id: ME } }));
}

export function saveProfile(app: AppContext, patch: Partial<User>): void {
  app.store.update((s) => ({ ...s, me: { ...s.me, ...patch, id: ME } }));
}

export async function storeBlob(app: AppContext, blob: Blob): Promise<Id> {
  const id = newId("b");
  try {
    await app.persistence.putBlob(id, blob);
  } catch {
    // Der Zwischenspeicher im Arbeitsspeicher hält die Datei für diese Sitzung.
  }
  return id;
}

export async function setAvatar(app: AppContext, blob: Blob | null): Promise<void> {
  const old = app.store.getState().me.avatar?.blob;
  const avatar: Media | undefined = blob ? { kind: "photo", blob: await storeBlob(app, blob) } : undefined;
  app.store.update((s) => ({ ...s, me: { ...s.me, avatar } }));
  if (old) app.persistence.deleteBlob(old).catch(() => undefined);
}

// ---------- Reels ----------

export function toggleLike(app: AppContext, reelId: Id): boolean {
  app.store.update((s) => ({ ...s, liked: toggle(s.liked, reelId) }));
  return app.store.getState().liked.includes(reelId);
}

export function like(app: AppContext, reelId: Id): void {
  app.store.update((s) => (s.liked.includes(reelId) ? s : { ...s, liked: [...s.liked, reelId] }));
}

/** «Ich komm mit» auf einem Reel ohne Treffen: Die Anfrage geht an die Person, die es gepostet hat. */
export function comeWith(app: AppContext, reelId: Id): void {
  app.store.update((s) => (s.comeWith.includes(reelId) ? s : { ...s, comeWith: [...s.comeWith, reelId] }));
}

export interface DraftSlide {
  kind: "photo" | "video";
  blob: Blob;
  poster?: Blob;
  duration?: number;
}

export interface ReelDraft {
  slides: DraftSlide[];
  caption: string;
  interest: InterestId;
  placeId?: Id;
  placeName: string;
  meetupId?: Id;
  groupId?: Id;
}

export async function postReel(app: AppContext, draft: ReelDraft): Promise<Reel> {
  if (draft.slides.length === 0) throw new Error("Wähle zuerst ein Foto oder Video.");
  const slides: Media[] = [];
  for (const d of draft.slides.slice(0, REEL_MAX_SLIDES)) {
    const blob = await storeBlob(app, d.blob);
    const posterBlob = d.poster ? await storeBlob(app, d.poster) : undefined;
    slides.push({ kind: d.kind, blob, posterBlob, duration: d.duration });
  }
  const reel: Reel = {
    id: newId("r"),
    authorId: ME,
    slides,
    caption: draft.caption.trim().slice(0, CAPTION_MAX),
    interest: draft.interest,
    placeId: draft.placeId,
    placeName: draft.placeName.trim(),
    takenAt: app.clock().toISOString(),
    meetupId: draft.meetupId,
    groupId: draft.groupId,
    likes: 0,
  };
  app.store.update((s) => ({ ...s, reels: [reel, ...s.reels] }));
  return reel;
}

export function deleteReel(app: AppContext, reelId: Id): void {
  const reel = app.store.getState().reels.find((r) => r.id === reelId);
  if (!reel) return;
  app.store.update((s) => ({ ...s, reels: s.reels.filter((r) => r.id !== reelId) }));
  for (const m of reel.slides) {
    if (m.blob) app.persistence.deleteBlob(m.blob).catch(() => undefined);
    if (m.posterBlob) app.persistence.deleteBlob(m.posterBlob).catch(() => undefined);
  }
}

// ---------- Menschen ----------

export function toggleFollow(app: AppContext, userId: Id): boolean {
  if (userId === ME) return false;
  app.store.update((s) => ({ ...s, following: toggle(s.following, userId) }));
  return app.store.getState().following.includes(userId);
}

export function requestContact(app: AppContext, userId: Id): void {
  app.store.update((s) => (s.requested.includes(userId) ? s : { ...s, requested: [...s.requested, userId] }));
}

export function blockUser(app: AppContext, userId: Id): void {
  app.store.update((s) => ({
    ...s,
    blocked: s.blocked.includes(userId) ? s.blocked : [...s.blocked, userId],
    following: s.following.filter((id) => id !== userId),
  }));
}

export function unblockUser(app: AppContext, userId: Id): void {
  app.store.update((s) => ({ ...s, blocked: s.blocked.filter((id) => id !== userId) }));
}

// ---------- Treffen ----------

function writeMeetup(s: UserState, m: Meetup): UserState {
  if (s.meetups.some((x) => x.id === m.id)) {
    return { ...s, meetups: s.meetups.map((x) => (x.id === m.id ? m : x)) };
  }
  return {
    ...s,
    attendance: { ...s.attendance, [m.id]: { attendeeIds: m.attendeeIds, waitlistIds: m.waitlistIds } },
  };
}

function addNotice(s: UserState, text: string, at: Date, meetupId?: Id): UserState {
  return { ...s, notices: [{ id: newId("n"), text, at: at.toISOString(), meetupId }, ...s.notices].slice(0, 30) };
}

export type JoinResult = { ok: true; role: MeetupRole } | { ok: false; reason: string };

/** Zusagen. Gibt zurück, ob ich dabei bin oder auf der Warteliste stehe. */
export function join(app: AppContext, meetupId: Id): JoinResult {
  const w = currentWorld(app);
  const m = w.meetups[meetupId];
  if (!m) return { ok: false, reason: "Dieses Treffen gibt es nicht mehr." };
  const blockReason = joinBlockReason(m, w.users[ME], w.users[m.hostId]);
  if (blockReason) return { ok: false, reason: blockReason };
  const next = joinMeetup(m, ME);
  const role = meetupRole(next, ME);
  const now = app.clock();
  app.store.update((s) => {
    let out = writeMeetup(s, next);
    if (role === "dabei") {
      out = addNotice(out, `Du bist dabei: ${m.title}, ${fmtWhen(new Date(m.start), now)}. Am Vorabend erinnern wir dich.`, now, m.id);
    }
    return out;
  });
  return { ok: true, role };
}

export function leave(app: AppContext, meetupId: Id): void {
  const m = currentWorld(app).meetups[meetupId];
  if (!m) return;
  const { meetup } = leaveMeetup(m, ME);
  app.store.update((s) => writeMeetup(s, meetup));
}

/**
 * Check-in vor Ort. Im Prototyp wird er per Knopf ausgelöst statt durch
 * aneinandergehaltene Handys. Danach gelten alle Anwesenden als getroffen.
 */
export function checkIn(app: AppContext, meetupId: Id): Id[] {
  const m = currentWorld(app).meetups[meetupId];
  if (!m) return [];
  const people = [m.hostId, ...m.attendeeIds].filter((id, i, all) => id !== ME && all.indexOf(id) === i);
  const before = app.store.getState().met;
  const fresh = people.filter((id) => !before.includes(id));
  app.store.update((s) => ({
    ...s,
    checkedIn: s.checkedIn.includes(meetupId) ? s.checkedIn : [...s.checkedIn, meetupId],
    met: [...s.met, ...fresh],
  }));
  return fresh;
}

/** Hält fest, welche Einladung heute gezeigt wird. */
export function rememberInvitation(app: AppContext, meetupId: Id | null): void {
  const today = dayKey(app.clock());
  app.store.update((s) => (s.invitation.day === today ? s : { ...s, invitation: { day: today, meetupId } }));
}

export function postponeInvitation(app: AppContext, meetupId: Id): void {
  const today = dayKey(app.clock());
  app.store.update((s) => {
    const ids = s.postponed.day === today ? s.postponed.meetupIds : [];
    return { ...s, postponed: { day: today, meetupIds: [...ids, meetupId] } };
  });
}

export function undoPostpone(app: AppContext, meetupId: Id): void {
  app.store.update((s) => ({
    ...s,
    postponed: { ...s.postponed, meetupIds: s.postponed.meetupIds.filter((id) => id !== meetupId) },
  }));
}

export interface MeetupDraft {
  title: string;
  interest: InterestId;
  start: Date;
  durationMin: number;
  placeId?: Id;
  placeName: string;
  meetPoint: string;
  lat: number;
  lon: number;
  level: Level;
  material: string[];
  capacity: number;
  travel?: string;
  note?: string;
  groupId?: Id;
}

export function createMeetup(app: AppContext, d: MeetupDraft): Meetup {
  const m: Meetup = {
    id: newId("m"),
    title: d.title.trim(),
    interest: d.interest,
    hostId: ME,
    groupId: d.groupId,
    start: d.start.toISOString(),
    durationMin: d.durationMin,
    placeId: d.placeId,
    placeName: d.placeName.trim(),
    meetPoint: d.meetPoint.trim(),
    lat: d.lat,
    lon: d.lon,
    level: d.level,
    material: d.material.map((x) => x.trim()).filter(Boolean),
    capacity: Math.max(2, Math.min(GROUP_MAX_MEMBERS, d.capacity)),
    attendeeIds: [ME],
    waitlistIds: [],
    travel: d.travel?.trim() || undefined,
    note: d.note?.trim() || undefined,
  };
  app.store.update((s) => ({ ...s, meetups: [...s.meetups, m] }));
  return m;
}

export function deleteMeetup(app: AppContext, meetupId: Id): void {
  const chatId = `meetup:${meetupId}`;
  app.store.update((s) => {
    const { [meetupId]: _gone, ...attendance } = s.attendance;
    const { [chatId]: _read, ...readAt } = s.readAt;
    return {
      ...s,
      meetups: s.meetups.filter((m) => m.id !== meetupId),
      attendance,
      readAt,
      checkedIn: s.checkedIn.filter((id) => id !== meetupId),
      messages: s.messages.filter((m) => m.chatId !== chatId),
      notices: s.notices.filter((n) => n.meetupId !== meetupId),
    };
  });
}

// ---------- Gruppen ----------

function writeGroupMembers(s: UserState, g: Group, memberIds: Id[]): UserState {
  if (s.groups.some((x) => x.id === g.id)) {
    return { ...s, groups: s.groups.map((x) => (x.id === g.id ? { ...x, memberIds } : x)) };
  }
  return { ...s, memberships: { ...s.memberships, [g.id]: memberIds } };
}

export function joinGroup(app: AppContext, groupId: Id): boolean {
  const g = currentWorld(app).groups[groupId];
  if (!g || !canJoinGroup(g, ME)) return false;
  app.store.update((s) => writeGroupMembers(s, g, [...g.memberIds, ME]));
  return true;
}

export function leaveGroup(app: AppContext, groupId: Id): void {
  const g = currentWorld(app).groups[groupId];
  if (!g) return;
  app.store.update((s) => writeGroupMembers(s, g, g.memberIds.filter((id) => id !== ME)));
}

export interface GroupDraft {
  name: string;
  interest: InterestId;
  region: string;
  kind: Group["kind"];
  about: string;
}

export function createGroup(app: AppContext, d: GroupDraft): Group {
  const g: Group = {
    id: newId("g"),
    name: d.name.trim(),
    interest: d.interest,
    region: d.region.trim(),
    kind: d.kind,
    about: d.about.trim(),
    memberIds: [ME],
    createdBy: ME,
  };
  app.store.update((s) => ({ ...s, groups: [...s.groups, g] }));
  return g;
}

// ---------- Nachrichten ----------

export function sendMessage(app: AppContext, chatId: Id, text: string, fromId: Id = ME): Message | null {
  const clean = text.trim();
  if (!clean) return null;
  const msg: Message = { id: newId("msg"), chatId, fromId, text: clean.slice(0, 500), at: app.clock().toISOString() };
  app.store.update((s) => ({
    ...s,
    messages: [...s.messages, msg],
    readAt: fromId === ME ? { ...s.readAt, [chatId]: msg.at } : s.readAt,
  }));
  return msg;
}

export function markRead(app: AppContext, chatId: Id): void {
  const at = app.clock().toISOString();
  app.store.update((s) => ({ ...s, readAt: { ...s.readAt, [chatId]: at } }));
}

export function openMeetupChatId(meetupId: Id): Id {
  return meetupChatId(meetupId);
}

// ---------- Einstellungen ----------

export function setSettings(app: AppContext, patch: Partial<Settings>): void {
  app.store.update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

/** Zählt die Zeit, in der die App offen und sichtbar ist. */
export function addScreenTime(app: AppContext, seconds: number): void {
  const today = dayKey(app.clock());
  app.store.update((s) => ({
    ...s,
    screen: { day: today, seconds: (s.screen.day === today ? s.screen.seconds : 0) + seconds },
  }));
}

export function screenSecondsToday(s: UserState, now: Date): number {
  return s.screen.day === dayKey(now) ? s.screen.seconds : 0;
}

export async function resetDemo(app: AppContext): Promise<void> {
  await app.store.reset();
}
