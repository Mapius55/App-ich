// Alles, was eine Person in der App tun kann. Jede Aktion verändert den
// eigenen Zustand über den Store; die Regeln dazu kommen aus `domain/rules`.
// Was ein Konto braucht, tut ohne Konto nichts: Die Oberfläche öffnet dann die Anmeldung.

import type { Comment, Id, Media, Meetup, Page, PageItem, Part, Reel, Track, World } from "../domain/types";
import { ME } from "../domain/types";
import { PARTS_PER_SLIDE, SLIDES_MAX, clampCaption, clampWord, placesLeft } from "../domain/rules";
import type { Persistence } from "./ports";
import type { Store } from "./store";
import type { SignInWay, UserState } from "./state";
import { buildWorld } from "./world";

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

/** Ändert den Zustand nur, wenn es ein Konto gibt. Gibt zurück, ob es eines gibt. */
function withAccount(app: AppContext, change: (s: UserState) => UserState): boolean {
  if (!app.store.getState().account) return false;
  app.store.update(change);
  return true;
}

// ---------- Konto ----------

/** Die Anmeldung ist im Prototyp gespielt: Es gibt keinen Server und keinen fremden Dienst. */
export function signIn(app: AppContext, via: SignInWay, name: string): void {
  app.store.update((s) => ({ ...s, account: { via }, me: { ...s.me, name: name.trim().replace(/\s+/g, " ").slice(0, 40) } }));
}

export function setName(app: AppContext, name: string): void {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 40);
  if (clean) withAccount(app, (s) => ({ ...s, me: { ...s.me, name: clean } }));
}

export async function storeBlob(app: AppContext, blob: Blob): Promise<Id> {
  const id = newId("b");
  try {
    await app.persistence.putBlob(id, blob);
  } catch {
    // Speicher voll oder gesperrt: Die Datei bleibt für diese Sitzung im Arbeitsspeicher (siehe withBlobCache).
  }
  return id;
}

export async function setPhoto(app: AppContext, blob: Blob | null): Promise<void> {
  const photo: Media | undefined = blob ? { kind: "photo", blob: await storeBlob(app, blob) } : undefined;
  withAccount(app, (s) => ({ ...s, me: { ...s.me, photo } }));
}

/** Abmelden löscht alles Eigene auf diesem Gerät. */
export async function signOut(app: AppContext): Promise<void> {
  await app.store.reset();
}

// ---------- Reel ----------

export function toggleLike(app: AppContext, reelId: Id): boolean {
  return withAccount(app, (s) => ({ ...s, liked: toggle(s.liked, reelId) }));
}

export function toggleSave(app: AppContext, reelId: Id): boolean {
  return withAccount(app, (s) => ({ ...s, saved: toggle(s.saved, reelId) }));
}

export function toggleSaveMeetup(app: AppContext, meetupId: Id): boolean {
  return withAccount(app, (s) => ({ ...s, savedMeetups: toggle(s.savedMeetups, meetupId) }));
}

export function toggleFollow(app: AppContext, userId: Id): boolean {
  if (userId === ME) return false;
  return withAccount(app, (s) => ({ ...s, following: toggle(s.following, userId) }));
}

export function addComment(app: AppContext, reelId: Id, text: string, loop?: Media): Comment | null {
  const clean = text.trim().slice(0, 280);
  if (!clean && !loop) return null;
  const c: Comment = { id: newId("c"), reelId, fromId: ME, text: clean, at: app.clock().toISOString(), loop };
  return withAccount(app, (s) => ({ ...s, comments: [...s.comments, c] })) ? c : null;
}

export interface ReelDraft {
  slides: Media[];
  parts: Part[][];
  caption: string;
  meetupId?: Id;
  track?: Track;
}

/** Ein Reel zeigen. Wer zeigt, wird in der Suche gefunden (Entscheidung 20). */
export function postReel(app: AppContext, d: ReelDraft): Reel | null {
  const slides = d.slides.slice(0, SLIDES_MAX);
  if (slides.length === 0) return null;
  const reel: Reel = {
    id: newId("r"),
    authorId: ME,
    slides,
    parts: slides.map((_, i) =>
      // Ein leeres Wort zählt nicht zu den dreien.
      (d.parts[i] ?? []).map((p) => (p.kind === "wort" ? { ...p, text: clampWord(p.text).trim() } : p)).filter((p) => p.kind !== "wort" || p.text).slice(0, PARTS_PER_SLIDE),
    ),
    caption: clampCaption(d.caption.trim()),
    takenAt: app.clock().toISOString(),
    meetupId: d.meetupId,
    track: d.track,
  };
  return withAccount(app, (s) => ({ ...s, reels: [reel, ...s.reels] })) ? reel : null;
}

export function deleteReel(app: AppContext, reelId: Id): void {
  withAccount(app, (s) => ({ ...s, reels: s.reels.filter((r) => r.id !== reelId), comments: s.comments.filter((c) => c.reelId !== reelId) }));
}

// ---------- Treffen ----------

export type JoinResult = "dabei" | "voll" | "gast";

export function join(app: AppContext, meetupId: Id): JoinResult {
  const s = app.store.getState();
  if (!s.account) return "gast";
  const m = currentWorld(app).meetups[meetupId];
  if (!m) return "voll";
  if (m.attendeeIds.includes(ME)) return "dabei";
  if (placesLeft(m) === 0) return "voll";
  app.store.update((st) =>
    st.meetups.some((x) => x.id === meetupId)
      ? { ...st, meetups: st.meetups.map((x) => (x.id === meetupId ? { ...x, attendeeIds: [...x.attendeeIds, ME] } : x)) }
      : { ...st, joined: [...st.joined, meetupId] },
  );
  return "dabei";
}

export function leave(app: AppContext, meetupId: Id): void {
  withAccount(app, (s) => ({
    ...s,
    joined: s.joined.filter((id) => id !== meetupId),
    meetups: s.meetups.map((m) => (m.id === meetupId && m.hostId !== ME ? { ...m, attendeeIds: m.attendeeIds.filter((id) => id !== ME) } : m)),
  }));
}

export interface MeetupDraft {
  title: string;
  start: Date;
  durationMin: number;
  place: string;
  region: string;
  capacity: number;
  cover: Media;
}

export function createMeetup(app: AppContext, d: MeetupDraft): Meetup | null {
  const title = d.title.trim().slice(0, 60);
  if (!title || !app.store.getState().account) return null;
  const m: Meetup = {
    id: newId("m"),
    title,
    short: title.split(" ")[0],
    group: "Deine Einladung",
    hostId: ME,
    start: d.start.toISOString(),
    durationMin: Math.max(30, d.durationMin),
    place: d.place.trim().slice(0, 80),
    region: d.region,
    facts: "",
    capacity: Math.min(12, Math.max(2, Math.round(d.capacity))),
    attendeeIds: [ME],
    cover: d.cover,
    form: "g",
  };
  app.store.update((s) => ({ ...s, meetups: [...s.meetups, m] }));
  return m;
}

/** «Wie war’s?» Die Antwort gehört zu einem vergangenen Treffen. */
export function answerAfter(app: AppContext, meetupId: Id, answer: "gern" | "nichts"): void {
  withAccount(app, (s) => ({ ...s, answers: { ...s.answers, [meetupId]: answer } }));
}

export function setStop(app: AppContext, stop: string): void {
  const clean = stop.trim().slice(0, 60);
  if (clean) app.store.update((s) => ({ ...s, stop: clean }));
}

// ---------- Notizbuch ----------

export function savePage(app: AppContext, page: Page): void {
  withAccount(app, (s) => ({ ...s, pages: { ...s.pages, [page.id]: page } }));
}

export function addPageItem(app: AppContext, page: Page, item: PageItem): Page {
  const next = { ...page, items: [...page.items, item] };
  savePage(app, next);
  return next;
}

/** Ein Blatt gehört dir, bis du es der Runde zeigst (Entscheidung 13). */
export function togglePageShown(app: AppContext, page: Page): Page {
  const next = { ...page, shown: !page.shown };
  savePage(app, next);
  return next;
}
