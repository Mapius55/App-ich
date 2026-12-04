// Alles, was eine Person in der App tun kann. Jede Aktion verändert den
// eigenen Zustand über den Store; die Regeln dazu kommen aus `domain/rules`.
// Was ein Konto braucht, tut ohne Konto nichts: Die Oberfläche öffnet dann die Anmeldung.

import type { Comment, Id, Media, Meetup, Page, PageItem, Part, Reel, Story, Track, World } from "../domain/types";
import { ME } from "../domain/types";
import { PARTS_PER_SLIDE, SLIDES_MAX, clampCaption, clampWord, cleanEmail, cleanUsername, emailError, passwordError, placesLeft, usernameError } from "../domain/rules";
import type { PasswordHasher, PasswordRecord, Persistence } from "./ports";
import { GUEST_KEY, stateKey, type Store } from "./store";
import { initialState, type UserState } from "./state";
import { buildWorld } from "./world";

/** Ein Konto auf diesem Gerät. Vom Passwort liegt nur der Abdruck da. */
export interface Account {
  id: Id;
  email: string;
  username: string;
  password: PasswordRecord;
  createdAt: string;
}

export const ACCOUNTS_KEY = "accounts";
export const SESSION_KEY = "session";

export interface AppContext {
  store: Store;
  persistence: Persistence;
  hasher: PasswordHasher;
  /** Die Konten dieses Geräts. Beim Start geladen, bei jeder Änderung gesichert. */
  accounts: Account[];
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
// Das Konto liegt auf diesem Gerät: E-Mail-Adresse, Benutzername und der Abdruck des Passworts.
// Es gibt keinen Server. Darum geht keine E-Mail hinaus und ein vergessenes Passwort lässt sich nicht zurückholen.

export type AccountField = "email" | "username" | "password" | "who";
export type AccountResult = { ok: true } | { ok: false; field: AccountField; error: string };
const no = (field: AccountField, error: string): AccountResult => ({ ok: false, field, error });

async function load(p: Persistence, key: string): Promise<unknown> {
  try {
    return await p.load(key);
  } catch {
    return undefined;
  }
}
async function save(p: Persistence, key: string, value: unknown): Promise<void> {
  try {
    await p.save(key, value);
  } catch {
    // Speicher voll oder gesperrt: Die App läuft mit dem Stand im Arbeitsspeicher weiter.
  }
}
async function remove(p: Persistence, key: string): Promise<void> {
  try {
    await p.remove(key);
  } catch {
    // siehe oben
  }
}

const isAccount = (a: unknown): a is Account => !!a && typeof a === "object" && typeof (a as Account).id === "string" && typeof (a as Account).email === "string" && typeof (a as Account).username === "string" && !!(a as Account).password;

/** Beim Start: die Konten dieses Geräts, und wer zuletzt angemeldet war. */
export async function openSession(p: Persistence): Promise<{ accounts: Account[]; key: string; loaded: unknown }> {
  const raw = await load(p, ACCOUNTS_KEY);
  const accounts = Array.isArray(raw) ? raw.filter(isAccount) : [];
  const id = await load(p, SESSION_KEY);
  const acc = typeof id === "string" ? accounts.find((a) => a.id === id) : undefined;
  const key = stateKey(acc?.id ?? null);
  const loaded = await load(p, key);
  return { accounts, key, loaded: acc ? forAccount(loaded, acc) : loaded };
}

/** Der Stand eines Kontos trägt immer dessen Angaben, auch wenn er neu ist oder verloren ging. */
function forAccount(loaded: unknown, acc: Account, base: UserState = initialState()): UserState {
  const s = loaded && typeof loaded === "object" && (loaded as UserState).version === base.version ? (loaded as UserState) : base;
  return { ...s, account: { id: acc.id, email: acc.email, username: acc.username } };
}

export async function register(app: AppContext, d: { email: string; username: string; password: string }): Promise<AccountResult> {
  const email = cleanEmail(d.email), username = cleanUsername(d.username);
  const e1 = emailError(email);
  if (e1) return no("email", e1);
  const e2 = usernameError(username);
  if (e2) return no("username", e2);
  const e3 = passwordError(d.password);
  if (e3) return no("password", e3);
  if (app.accounts.some((a) => a.email === email)) return no("email", "Mit dieser E-Mail-Adresse gibt es auf diesem Gerät schon ein Konto.");
  if (app.accounts.some((a) => a.username === username)) return no("username", "Diesen Benutzernamen gibt es auf diesem Gerät schon.");
  const acc: Account = { id: newId("a"), email, username, password: await app.hasher.make(d.password), createdAt: app.clock().toISOString() };
  app.accounts = [...app.accounts, acc];
  await save(app.persistence, ACCOUNTS_KEY, app.accounts);
  // Was ein Gast schon eingestellt hat, kommt mit.
  const guest = app.store.getState();
  await app.store.use(stateKey(acc.id), forAccount(undefined, acc, { ...initialState(), stop: guest.stop, seenStories: guest.seenStories }));
  await app.store.flush();
  await save(app.persistence, SESSION_KEY, acc.id);
  return { ok: true };
}

/** Anmelden mit E-Mail-Adresse oder Benutzername. Die Antwort verrät nicht, was von beidem falsch war. */
export async function login(app: AppContext, who: string, password: string): Promise<AccountResult> {
  const w = who.trim().toLowerCase();
  if (!w) return no("who", "E-Mail-Adresse oder Benutzername fehlt.");
  if (!password) return no("password", "Das Passwort fehlt.");
  const acc = app.accounts.find((a) => a.email === cleanEmail(w) || a.username === cleanUsername(w));
  // Auch ohne Treffer wird gerechnet: So dauert beides gleich lang.
  const ok = acc ? await app.hasher.check(password, acc.password) : (await app.hasher.make(password), false);
  if (!acc || !ok) return no("who", "Das passt nicht zusammen. Prüfe beides noch einmal.");
  await app.store.use(stateKey(acc.id), forAccount(await load(app.persistence, stateKey(acc.id)), acc));
  await save(app.persistence, SESSION_KEY, acc.id);
  return { ok: true };
}

/** Abmelden: Das Konto und alles Eigene bleiben auf dem Gerät. Die App ist wieder die eines Gastes. */
export async function signOut(app: AppContext): Promise<void> {
  await app.store.use(GUEST_KEY, await load(app.persistence, GUEST_KEY));
  await remove(app.persistence, SESSION_KEY);
}

function blobsOf(s: UserState): Id[] {
  const ids: Id[] = [];
  const add = (m?: Media) => {
    if (m?.blob) ids.push(m.blob);
    if (m?.posterBlob) ids.push(m.posterBlob);
  };
  add(s.me.photo);
  add(s.me.avatar);
  for (const r of s.reels) r.slides.forEach(add);
  for (const st of s.stories) add(st.media);
  for (const m of s.meetups) add(m.cover);
  for (const c of s.comments) add(c.loop);
  for (const p of Object.values(s.pages)) for (const it of p.items) if (it.kind === "foto") add(it.media);
  return ids;
}

/** Löscht das Konto mit allem, was dazu auf diesem Gerät liegt. Das lässt sich nicht zurückholen. */
export async function deleteAccount(app: AppContext): Promise<void> {
  const s = app.store.getState();
  if (!s.account) return;
  const id = s.account.id;
  await app.store.use(GUEST_KEY, await load(app.persistence, GUEST_KEY), true);
  app.accounts = app.accounts.filter((a) => a.id !== id);
  await save(app.persistence, ACCOUNTS_KEY, app.accounts);
  await remove(app.persistence, SESSION_KEY);
  await remove(app.persistence, stateKey(id));
  for (const b of blobsOf(s)) {
    try {
      await app.persistence.deleteBlob(b);
    } catch {
      // Die Datei bleibt liegen, das Konto ist trotzdem weg.
    }
  }
}

const cleanLine = (text: string, max: number) => text.trim().replace(/\s+/g, " ").slice(0, max);
export const NAME_MAX = 40;
export const ABOUT_MAX = 40;

export function setName(app: AppContext, name: string): void {
  const clean = cleanLine(name, NAME_MAX);
  if (clean) withAccount(app, (s) => ({ ...s, me: { ...s.me, name: clean } }));
}

/** Ein Satz über mich. Leer ist erlaubt. */
export function setAbout(app: AppContext, about: string): void {
  const clean = cleanLine(about, ABOUT_MAX);
  withAccount(app, (s) => ({ ...s, me: { ...s.me, about: clean || undefined } }));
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

/** Das runde Profilbild: ein Foto, das schon auf dem Gerät gespeichert ist. */
export function setAvatar(app: AppContext, avatar: Media | null): void {
  withAccount(app, (s) => ({ ...s, me: { ...s.me, avatar: avatar ?? undefined } }));
}

/** Der Rundgang ist gesehen oder übersprungen; `false` zeigt ihn noch einmal. */
export function setTourDone(app: AppContext, done: boolean): void {
  withAccount(app, (s) => (s.tourDone === done ? s : { ...s, tourDone: done }));
}

// ---------- Story ----------

export interface StoryDraft {
  media: Media;
  parts?: Part[];
  meetupId?: Id;
}

const cleanParts = (parts: Part[] | undefined): Part[] =>
  // Ein leeres Wort zählt nicht zu den dreien.
  (parts ?? []).map((p) => (p.kind === "wort" ? { ...p, text: clampWord(p.text).trim() } : p)).filter((p) => p.kind !== "wort" || p.text).slice(0, PARTS_PER_SLIDE);

/** Eine Story zeigen: Sie steht 24 Stunden oben auf «Start». */
export function postStory(app: AppContext, d: StoryDraft): Story | null {
  const story: Story = { id: newId("s"), authorId: ME, media: d.media, parts: cleanParts(d.parts), at: app.clock().toISOString(), meetupId: d.meetupId };
  return withAccount(app, (s) => ({ ...s, stories: [...s.stories, story] })) ? story : null;
}

export function deleteStory(app: AppContext, storyId: Id): void {
  withAccount(app, (s) => ({ ...s, stories: s.stories.filter((x) => x.id !== storyId) }));
}

/** Eine Story ist angesehen. Das merkt sich die App auch für einen Gast. */
export function seeStory(app: AppContext, storyId: Id): void {
  app.store.update((s) => (s.seenStories.includes(storyId) ? s : { ...s, seenStories: [...s.seenStories, storyId].slice(-400) }));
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
    parts: slides.map((_, i) => cleanParts(d.parts[i])),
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
