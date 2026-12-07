// Alles, was eine Person in der App tun kann. Jede Aktion verändert den
// eigenen Zustand über den Store; die Regeln dazu kommen aus `domain/rules`.
// Was ein Konto braucht, tut ohne Konto nichts: Die Oberfläche öffnet dann die Anmeldung.
//
// Mit einem Server (`app.remote`) geht alles, was andere sehen, auch dorthin:
// Leichtes (Herz, Merken, Folgen, Kommentar, Zusage, Profil) zeigt die App sofort und schickt es nach.
// Ein Beitrag oder eine Story wartet, bis die Dateien oben sind.

import type { Altersgruppe, Comment, Id, Media, Meetup, Page, PageItem, Part, Reel, Song, Story, Track, World } from "../domain/types";
import { ME } from "../domain/types";
import { SLIDES_MAX, clampCaption, cleanEmail, cleanParts, cleanUsername, emailError, passwordError, placesLeft, usernameError } from "../domain/rules";
import { MONTHS } from "../domain/time";
import { RemoteError, type PasswordHasher, type PasswordRecord, type Persistence, type Provider, type Remote, type RemoteUser, type Rufe, type Snapshot } from "./ports";
import { GUEST_KEY, stateKey, type Store } from "./store";
import { STATE_VERSION, initialState, type UserState } from "./state";
import { chatOf } from "./chat";
import { applySnapshot, beside, createNotice, createShared, createSyncState, EMPTY_WORLD, mediaRow, queue, reason, refresh, send, songRow, type Notice, type Shared, type SyncState } from "./sync";
import { buildWorld } from "./world";

/** Ein Konto auf diesem Gerät (ohne Server). Vom Passwort liegt nur der Abdruck da. */
export interface Account {
  id: Id;
  email: string;
  username: string;
  password: PasswordRecord;
  createdAt: string;
}

export const ACCOUNTS_KEY = "accounts";
export const SESSION_KEY = "session";
/** Auf diesem Gerät war schon einmal jemand angemeldet: Die Anmeldung beginnt dann mit «Anmelden». */
export const KNOWN_KEY = "bekannt";

export interface AppContext {
  store: Store;
  persistence: Persistence;
  hasher: PasswordHasher;
  /** Ohne Server: die Konten dieses Geräts. Beim Start geladen, bei jeder Änderung gesichert. */
  accounts: Account[];
  /** Die Welt der anderen: vom Server, ohne Server die Beispiel-Welt. */
  shared: Shared;
  /** Der gemeinsame Server. null heisst: Alles lebt auf diesem Gerät. */
  remote: Remote | null;
  sync: SyncState;
  /** Eine Zeile für die Person, wenn etwas nicht geklappt hat. */
  notice: Notice;
  known: boolean;
  /** Eine Datei liegt jetzt im gemeinsamen Speicher: Die Oberfläche zeigt sie, ohne sie von dort zu holen. */
  onUpload?: (path: string, blob: Blob) => void;
  clock: () => Date;
  /** Rufe aufs Telefon. Fehlt, wo es keinen Server gibt. */
  rufe?: Rufe;
}

export function createContext(p: { store: Store; persistence: Persistence; hasher: PasswordHasher; clock: () => Date; seed?: World; remote?: Remote | null; accounts?: Account[]; known?: boolean }): AppContext {
  const remote = p.remote ?? null;
  return {
    store: p.store,
    persistence: p.persistence,
    hasher: p.hasher,
    accounts: p.accounts ?? [],
    shared: createShared(p.seed ?? EMPTY_WORLD, !remote || !!p.seed),
    remote,
    sync: createSyncState(),
    notice: createNotice(),
    known: p.known ?? false,
    clock: p.clock,
  };
}

export function newId(prefix: string): Id {
  const rnd =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rnd}`;
}

export function currentWorld(app: AppContext): World {
  return buildWorld(app.shared.get(), app.store.getState());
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
// Ohne Server liegt das Konto auf diesem Gerät: E-Mail-Adresse, Benutzername und der Abdruck des Passworts.
// Mit Server führt er die Konten; das Passwort sieht die App nur im Moment der Eingabe.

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
const isState = (v: unknown): v is UserState => !!v && typeof v === "object" && (v as UserState).version === STATE_VERSION;

/** Beim Start ohne Server: die Konten dieses Geräts, und wer zuletzt angemeldet war. */
export async function openSession(p: Persistence): Promise<{ accounts: Account[]; key: string; loaded: unknown }> {
  const raw = await load(p, ACCOUNTS_KEY);
  const accounts = Array.isArray(raw) ? raw.filter(isAccount) : [];
  const id = await load(p, SESSION_KEY);
  const acc = typeof id === "string" ? accounts.find((a) => a.id === id) : undefined;
  const key = stateKey(acc?.id ?? null);
  const loaded = await load(p, key);
  return { accounts, key, loaded: acc ? forAccount(loaded, acc) : loaded };
}

/**
 * Beim Start mit Server: Wer angemeldet ist, sagt der Server. Lässt es sich gerade nicht klären (kein Netz),
 * gilt, wer zuletzt auf diesem Gerät angemeldet war: So öffnet sich die App auch unterwegs.
 */
export async function openRemoteSession(p: Persistence, remote: Remote): Promise<{ key: string; loaded: unknown; known: boolean }> {
  const last = await load(p, SESSION_KEY);
  const known = (await load(p, KNOWN_KEY)) === true || typeof last === "string";
  let user: RemoteUser | null = null, unklar = false;
  try {
    user = await remote.user();
  } catch {
    unklar = true;
  }
  if (user) {
    const key = stateKey(user.id);
    await save(p, SESSION_KEY, user.id);
    return { key, loaded: forUser(await load(p, key), user), known: true };
  }
  if (unklar && typeof last === "string") {
    const loaded = await load(p, stateKey(last));
    if (isState(loaded) && loaded.account?.id === last) return { key: stateKey(last), loaded, known };
  }
  if (!unklar) await remove(p, SESSION_KEY);
  return { key: GUEST_KEY, loaded: await load(p, GUEST_KEY), known };
}

/** Der Stand eines Kontos trägt immer dessen Angaben, auch wenn er neu ist oder verloren ging. */
function forAccount(loaded: unknown, acc: Account, base: UserState = initialState()): UserState {
  const s = isState(loaded) ? loaded : base;
  return { ...s, account: { id: acc.id, email: acc.email, username: acc.username } };
}

/** Dasselbe für ein Konto beim Server. Der Benutzername kommt aus dem Profil; ohne Profil ist er noch leer. */
function forUser(loaded: unknown, user: RemoteUser, base: UserState = initialState()): UserState {
  const s = isState(loaded) && loaded.account?.id === user.id ? loaded : base;
  return { ...s, account: { id: user.id, email: user.email, username: s.account?.id === user.id ? s.account.username : "" } };
}

/** Öffnet den Stand eines Kontos beim Server und holt, was der Server von ihm weiss. */
async function enter(app: AppContext, remote: Remote, user: RemoteUser): Promise<void> {
  const key = stateKey(user.id);
  const [loaded, snap] = await Promise.all([load(app.persistence, key), remote.world().catch((): Snapshot | null => null)]);
  // Was ein Gast schon eingestellt hat, kommt mit.
  const guest = app.store.getState();
  const neu = !isState(loaded) || loaded.account?.id !== user.id;
  // Wer sein Profil schon hat, kennt die App: Der Rundgang ist für neue Konten.
  const kennt = !!snap?.mine?.profile && typeof snap.mine.profile.name === "string" && snap.mine.profile.name !== "";
  await app.store.use(key, forUser(loaded, user, { ...initialState(), stop: guest.stop, seenStories: guest.seenStories, gegend: guest.gegend, tourDone: neu && kennt }));
  if (snap) applySnapshot(app, snap);
  app.known = true;
  await app.store.flush();
  await save(app.persistence, SESSION_KEY, user.id);
  await save(app.persistence, KNOWN_KEY, true);
  // Den Chat-Schlüssel jetzt einrichten: Nur gleich nach dem Anmelden kennt das Gerät, was ihn öffnet.
  void chatOf(app).start();
}

/** Welche fremden Konten der Server annimmt. Ohne Server: keine. */
export async function providers(app: AppContext): Promise<Record<Provider, boolean>> {
  if (!app.remote) return { google: false, apple: false };
  try {
    return await app.remote.providers();
  } catch {
    return { google: false, apple: false };
  }
}

/** Führt zu Google oder Apple. Die Seite kommt danach neu zurück; angemeldet ist man beim nächsten Start. */
export async function loginWith(app: AppContext, provider: Provider): Promise<AccountResult> {
  if (!app.remote) return no("who", "Das geht hier nicht.");
  try {
    await app.store.flush();
    await app.remote.oauth(provider);
    return { ok: true };
  } catch (e) {
    return no("who", reason(e));
  }
}

export async function register(app: AppContext, d: { email: string; username: string; password: string; alter?: Altersgruppe }): Promise<AccountResult> {
  const email = cleanEmail(d.email), username = cleanUsername(d.username);
  const e1 = emailError(email);
  if (e1) return no("email", e1);
  const e2 = usernameError(username);
  if (e2) return no("username", e2);
  const e3 = passwordError(d.password);
  if (e3) return no("password", e3);
  const remote = app.remote;
  if (remote) {
    try {
      if (!(await remote.usernameFree(username))) return no("username", reason(new RemoteError("vergeben")));
      const user = await remote.signUp(email, d.password);
      if (!user) return no("email", "Wir haben dir eine E-Mail geschickt. Öffne den Link darin und melde dich dann an.");
      // Hat jemand den Namen in diesem Augenblick genommen, fragt die App gleich nach einem anderen.
      await remote.insert("profiles", { id: user.id, username }).catch((e: unknown) => {
        if (!(e instanceof RemoteError) || e.code !== "vergeben") throw e;
      });
      // Die Altersgruppe gilt ab jetzt: Der Server prüft sie bei jeder Zusage.
      if (d.alter) await remote.insert("alter_angabe", { gruppe: d.alter });
      await enter(app, remote, user);
      if (d.alter) app.store.update((s) => (s.alter ? s : { ...s, alter: d.alter }));
      return { ok: true };
    } catch (e) {
      const code = e instanceof RemoteError ? e.code : "unbekannt";
      return no(code === "schwach" ? "password" : "email", reason(e));
    }
  }
  if (app.accounts.some((a) => a.email === email)) return no("email", "Mit dieser E-Mail-Adresse gibt es auf diesem Gerät schon ein Konto.");
  if (app.accounts.some((a) => a.username === username)) return no("username", "Diesen Benutzernamen gibt es auf diesem Gerät schon.");
  const acc: Account = { id: newId("a"), email, username, password: await app.hasher.make(d.password), createdAt: app.clock().toISOString() };
  app.accounts = [...app.accounts, acc];
  await save(app.persistence, ACCOUNTS_KEY, app.accounts);
  // Was ein Gast schon eingestellt hat, kommt mit.
  const guest = app.store.getState();
  await app.store.use(stateKey(acc.id), forAccount(undefined, acc, { ...initialState(), stop: guest.stop, seenStories: guest.seenStories, gegend: guest.gegend, alter: d.alter }));
  await app.store.flush();
  await save(app.persistence, SESSION_KEY, acc.id);
  return { ok: true };
}

/**
 * Anmelden. Ohne Server mit E-Mail-Adresse oder Benutzername, mit Server mit der E-Mail-Adresse:
 * So verrät der Server niemandem, zu welcher Adresse ein Benutzername gehört.
 * Die Antwort sagt nicht, was von beidem falsch war.
 */
export async function login(app: AppContext, who: string, password: string): Promise<AccountResult> {
  const w = who.trim().toLowerCase();
  const remote = app.remote;
  if (!w) return no("who", remote ? "Die E-Mail-Adresse fehlt." : "E-Mail-Adresse oder Benutzername fehlt.");
  if (!password) return no("password", "Das Passwort fehlt.");
  if (remote) {
    const e1 = emailError(cleanEmail(w));
    if (e1) return no("who", "Melde dich mit deiner E-Mail-Adresse an.");
    try {
      await enter(app, remote, await remote.signIn(cleanEmail(w), password));
      return { ok: true };
    } catch (e) {
      return no("who", reason(e));
    }
  }
  const acc = app.accounts.find((a) => a.email === cleanEmail(w) || a.username === cleanUsername(w));
  // Auch ohne Treffer wird gerechnet: So dauert beides gleich lang.
  const ok = acc ? await app.hasher.check(password, acc.password) : (await app.hasher.make(password), false);
  if (!acc || !ok) return no("who", "Das passt nicht zusammen. Prüfe beides noch einmal.");
  await app.store.use(stateKey(acc.id), forAccount(await load(app.persistence, stateKey(acc.id)), acc));
  await save(app.persistence, SESSION_KEY, acc.id);
  return { ok: true };
}

/** Wer über Google oder Apple kam, hat noch keinen Benutzernamen: Hier wählt man ihn. */
export async function chooseUsername(app: AppContext, name: string): Promise<AccountResult> {
  const remote = app.remote, acc = app.store.getState().account;
  const username = cleanUsername(name);
  const e = usernameError(username);
  if (e) return no("username", e);
  if (!remote || !acc) return no("username", "Das geht hier nicht.");
  try {
    if (!(await remote.usernameFree(username))) return no("username", reason(new RemoteError("vergeben")));
    await queue(app, () => remote.insert("profiles", { id: acc.id, username }));
    app.store.update((s) => (s.account ? { ...s, account: { ...s.account, username } } : s));
    return { ok: true };
  } catch (err) {
    return no("username", reason(err));
  }
}

/** Der Server meldet, dass niemand mehr angemeldet ist (abgelaufen, anderswo abgemeldet): Die App ist wieder die eines Gastes. */
export async function sessionEnded(app: AppContext): Promise<void> {
  if (!app.store.getState().account) return;
  await app.store.use(GUEST_KEY, await load(app.persistence, GUEST_KEY));
  await remove(app.persistence, SESSION_KEY);
}

/** Abmelden: Alles Eigene bleibt, wo es ist. Die App ist wieder die eines Gastes. */
export async function signOut(app: AppContext): Promise<void> {
  // Das Gerät ruft nach dem Abmelden niemanden mehr: Sonst käme «X hat dir geschrieben» für ein Konto, das hier nicht mehr offen ist.
  if (app.rufe && app.remote) {
    const remote = app.remote;
    await app.rufe
      .abmelden()
      .then((endpoint) => (endpoint ? remote.remove("rufe_abos", { endpoint }) : undefined))
      .catch(() => undefined);
  }
  await app.store.use(GUEST_KEY, await load(app.persistence, GUEST_KEY));
  await remove(app.persistence, SESSION_KEY);
  if (app.remote) {
    await app.remote.signOut().catch(() => undefined);
    void refresh(app);
  }
}

function mediaOf(s: UserState): Media[] {
  const all: Media[] = [];
  const add = (m?: Media) => {
    if (m) all.push(m);
  };
  add(s.me.photo);
  add(s.me.avatar);
  for (const r of s.reels) {
    r.slides.forEach(add);
    add(tonAls(r.song));
  }
  for (const st of s.stories) {
    add(st.media);
    add(tonAls(st.song));
  }
  for (const m of s.meetups) add(m.cover);
  for (const c of s.comments) add(c.loop);
  for (const p of Object.values(s.pages)) for (const it of p.items) if (it.kind === "foto") add(it.media);
  return all;
}
/** Eine eigene Tondatei liegt wie ein Bild auf dem Gerät oder im gemeinsamen Speicher: So räumt dieselbe Hand sie weg. */
const tonAls = (s: Song | undefined): Media | undefined => (s && (s.blob || s.path) ? { kind: "video", blob: s.blob, path: s.path } : undefined);
const blobIds = (list: (Media | undefined)[]): Id[] => list.flatMap((m) => [m?.blob, m?.posterBlob]).filter((x): x is Id => !!x);
/** Dateien im gemeinsamen Speicher, die mir gehören: Ihr Ort beginnt mit meiner Kennung. */
const ownPaths = (list: (Media | undefined)[], uid: Id): string[] => list.flatMap((m) => [m?.path, m?.posterPath]).filter((x): x is string => !!x && x.startsWith(`${uid}/`));

async function dropBlobs(app: AppContext, ids: Id[]): Promise<void> {
  for (const b of ids) {
    try {
      await app.persistence.deleteBlob(b);
    } catch {
      // Die Datei bleibt liegen. Das stört nichts.
    }
  }
}

/** Löscht das Konto mit allem, was dazu gehört. Das lässt sich nicht zurückholen. Gibt zurück, ob es geklappt hat. */
export async function deleteAccount(app: AppContext): Promise<boolean> {
  const s = app.store.getState();
  if (!s.account) return false;
  const id = s.account.id;
  if (app.remote) {
    const remote = app.remote;
    try {
      await queue(app, async () => {
        // Erst die Dateien: Danach gibt es niemanden mehr, der sie entfernen dürfte.
        await remote.dropFiles(ownPaths(mediaOf(s), id)).catch(() => undefined);
        await remote.deleteAccount();
      });
    } catch (e) {
      app.notice.say(reason(e));
      return false;
    }
  }
  await app.store.use(GUEST_KEY, await load(app.persistence, GUEST_KEY), true);
  app.accounts = app.accounts.filter((a) => a.id !== id);
  await save(app.persistence, ACCOUNTS_KEY, app.accounts);
  await remove(app.persistence, SESSION_KEY);
  await remove(app.persistence, stateKey(id));
  await dropBlobs(app, blobIds(mediaOf(s)));
  if (app.remote) void refresh(app);
  return true;
}

// ---------- Dateien ----------

const ENDUNG: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm",
  "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/ogg": "ogg", "audio/webm": "weba",
};
const endung = (b: Blob): string | undefined => ENDUNG[b.type] ?? Object.values(ENDUNG).find((x) => x === ((b as File).name ?? "").split(".").pop()?.toLowerCase());

async function upload(app: AppContext, remote: Remote, blobId: Id): Promise<string> {
  const schon = app.sync.uploaded.get(blobId);
  if (schon) return schon;
  const blob = await app.persistence.getBlob(blobId).catch(() => undefined);
  if (!blob) throw new RemoteError("unbekannt");
  const ext = endung(blob);
  if (!ext) throw new RemoteError("format");
  const path = await remote.upload(blob, ext);
  app.sync.uploaded.set(blobId, path);
  app.onUpload?.(path, blob);
  return path;
}

/** Bringt ein Bild vom Gerät in den gemeinsamen Speicher. Was schon dort liegt oder mit der App kommt, bleibt, wie es ist. */
export async function toServer(app: AppContext, remote: Remote, m: Media): Promise<Media> {
  if (!m.blob) return m;
  const out: Media = { kind: m.kind, path: await upload(app, remote, m.blob) };
  if (m.posterBlob) out.posterPath = await upload(app, remote, m.posterBlob);
  if (m.duration) out.duration = m.duration;
  if (m.look) out.look = m.look;
  return out;
}

/** Dasselbe für eine eigene Tondatei. */
async function tonToServer(app: AppContext, remote: Remote, s: Song | undefined): Promise<Song | undefined> {
  if (!s || !s.blob) return s;
  return { title: s.title, path: await upload(app, remote, s.blob) };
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

// ---------- Profil ----------

const cleanLine = (text: string, max: number) => text.trim().replace(/\s+/g, " ").slice(0, max);
export const NAME_MAX = 40;
export const ABOUT_MAX = 40;

export function setName(app: AppContext, name: string): void {
  const clean = cleanLine(name, NAME_MAX);
  if (!clean || clean === app.store.getState().me.name) return;
  if (withAccount(app, (s) => ({ ...s, me: { ...s.me, name: clean } }))) void send(app, () => app.remote!.updateProfile({ name: clean }));
}

/** Ein Satz über mich. Leer ist erlaubt. */
export function setAbout(app: AppContext, about: string): void {
  const clean = cleanLine(about, ABOUT_MAX);
  if ((clean || undefined) === app.store.getState().me.about) return;
  if (withAccount(app, (s) => ({ ...s, me: { ...s.me, about: clean || undefined } }))) void send(app, () => app.remote!.updateProfile({ about: clean || null }));
}

/** Setzt ein Bild im Profil: sofort auf dem Gerät, dann beim Server. Das alte räumt die App dort weg. */
function setProfileMedia(app: AppContext, feld: "photo" | "avatar", next: Media | undefined): void {
  const s = app.store.getState();
  if (!s.account) return;
  const alt = s.me[feld], uid = s.account.id;
  app.store.update((st) => ({ ...st, me: { ...st.me, [feld]: next } }));
  const remote = app.remote;
  if (!remote) return;
  void send(
    app,
    async () => {
      const oben = next ? await toServer(app, remote, next) : undefined;
      await remote.updateProfile({ [feld]: mediaRow(oben) });
      app.store.update((st) => (st.me[feld] === next ? { ...st, me: { ...st.me, [feld]: oben } } : st));
      void dropBlobs(app, blobIds([next]));
      void remote.dropFiles(ownPaths([alt], uid)).catch(() => undefined);
    },
    true,
  );
}

export async function setPhoto(app: AppContext, blob: Blob | null): Promise<void> {
  if (!app.store.getState().account) return;
  setProfileMedia(app, "photo", blob ? { kind: "photo", blob: await storeBlob(app, blob) } : undefined);
}

/** Das runde Profilbild: ein Foto, das schon auf dem Gerät gespeichert ist. */
export function setAvatar(app: AppContext, avatar: Media | null): void {
  setProfileMedia(app, "avatar", avatar ?? undefined);
}

/** Der Rundgang ist gesehen oder übersprungen; `false` zeigt ihn noch einmal. */
export function setTourDone(app: AppContext, done: boolean): void {
  withAccount(app, (s) => (s.tourDone === done ? s : { ...s, tourDone: done }));
}

// ---------- Zeigen: Story und Beitrag ----------

/** Was beim Zeigen herauskommt: das Gezeigte, oder ein Satz, warum es nicht ging. Der Entwurf bleibt dann, wie er ist. */
export type Posted<T> = { ok: true; item: T } | { ok: false; error: string };
/** Meldet, welche Datei gerade hochgeht: die wievielte von wie vielen. */
export type Step = (n: number, of: number) => void;

export interface StoryDraft {
  media: Media;
  parts?: Part[];
  meetupId?: Id;
  song?: Song;
}

export const SONG_TITLE_MAX = 40;
const cleanSong = (s: Song | undefined): Song | undefined => (s && (s.id || s.blob || s.path || s.url || s.link) ? { ...s, title: s.title.trim().replace(/\s+/g, " ").slice(0, SONG_TITLE_MAX) || "Eigener Ton" } : undefined);

const OHNE_KONTO = "Dafür braucht es ein Konto.";

/** Eine Story zeigen: Sie steht 24 Stunden oben auf «Start». */
export async function postStory(app: AppContext, d: StoryDraft): Promise<Posted<Story>> {
  if (!app.store.getState().account) return { ok: false, error: OHNE_KONTO };
  const base: Story = { id: newId("s"), authorId: ME, media: d.media, parts: cleanParts(d.parts), at: app.clock().toISOString(), meetupId: d.meetupId, song: cleanSong(d.song) };
  const remote = app.remote;
  if (!remote) {
    app.store.update((s) => ({ ...s, stories: [...s.stories, base] }));
    return { ok: true, item: base };
  }
  try {
    const story = await beside(app, async () => {
      const item: Story = { ...base, media: await toServer(app, remote, d.media), song: await tonToServer(app, remote, base.song) };
      await remote.insert("stories", { id: item.id, media: mediaRow(item.media), parts: item.parts, meetup_id: item.meetupId ?? null, song: songRow(item.song) });
      app.store.update((s) => ({ ...s, stories: [...s.stories, item] }));
      return item;
    });
    void dropBlobs(app, blobIds([d.media]));
    return { ok: true, item: story };
  } catch (e) {
    return { ok: false, error: reason(e) };
  }
}

export function deleteStory(app: AppContext, storyId: Id): void {
  const s = app.store.getState(), story = s.stories.find((x) => x.id === storyId);
  if (!s.account || !story) return;
  const uid = s.account.id;
  app.store.update((st) => ({ ...st, stories: st.stories.filter((x) => x.id !== storyId) }));
  void send(app, async () => {
    await app.remote!.remove("stories", { id: storyId });
    // Eine Tondatei kann zu mehreren Stories gehören (ein Entwurf, mehrere Bilder): Sie geht erst mit der letzten.
    const nochGebraucht = app.store.getState().stories.some((x) => x.song?.path && x.song.path === story.song?.path);
    void app.remote!.dropFiles(ownPaths([story.media, nochGebraucht ? undefined : tonAls(story.song)], uid)).catch(() => undefined);
  });
}

/** Eine Story ist angesehen. Das merkt sich die App auch für einen Gast. */
export function seeStory(app: AppContext, storyId: Id): void {
  app.store.update((s) => (s.seenStories.includes(storyId) ? s : { ...s, seenStories: [...s.seenStories, storyId].slice(-400) }));
}

// ---------- Reel ----------

/** Schaltet etwas um, das nur aus «ja» oder «nein» besteht: sofort auf dem Gerät, dann beim Server. */
function flip(app: AppContext, read: (s: UserState) => Id[], write: (s: UserState, list: Id[]) => UserState, id: Id, on: (r: Remote) => Promise<void>, off: (r: Remote) => Promise<void>): boolean {
  const s = app.store.getState();
  if (!s.account) return false;
  const an = !read(s).includes(id);
  app.store.update((st) => write(st, toggle(read(st), id)));
  void send(app, () => (an ? on(app.remote!) : off(app.remote!)));
  return true;
}

export function toggleLike(app: AppContext, reelId: Id): boolean {
  return flip(app, (s) => s.liked, (s, liked) => ({ ...s, liked }), reelId, (r) => r.insert("likes", { reel_id: reelId }), (r) => r.remove("likes", { reel_id: reelId }));
}

export function toggleSave(app: AppContext, reelId: Id): boolean {
  return flip(app, (s) => s.saved, (s, saved) => ({ ...s, saved }), reelId, (r) => r.insert("saves", { kind: "reel", target: reelId }), (r) => r.remove("saves", { kind: "reel", target: reelId }));
}

export function toggleSaveMeetup(app: AppContext, meetupId: Id): boolean {
  return flip(app, (s) => s.savedMeetups, (s, savedMeetups) => ({ ...s, savedMeetups }), meetupId, (r) => r.insert("saves", { kind: "treffen", target: meetupId }), (r) => r.remove("saves", { kind: "treffen", target: meetupId }));
}

export function toggleFollow(app: AppContext, userId: Id): boolean {
  if (userId === ME) return false;
  return flip(app, (s) => s.following, (s, following) => ({ ...s, following }), userId, (r) => r.insert("follows", { followee: userId }), (r) => r.remove("follows", { followee: userId }));
}

export function addComment(app: AppContext, reelId: Id, text: string, loop?: Media): Comment | null {
  const clean = text.trim().slice(0, 280);
  if (!clean && !loop) return null;
  const c: Comment = { id: newId("c"), reelId, fromId: ME, text: clean, at: app.clock().toISOString(), loop };
  if (!withAccount(app, (s) => ({ ...s, comments: [...s.comments, c] }))) return null;
  const remote = app.remote;
  if (remote) {
    void send(
      app,
      async () => {
        const oben = loop ? await toServer(app, remote, loop) : undefined;
        await remote.insert("comments", { id: c.id, reel_id: reelId, body: clean, loop: mediaRow(oben) });
        if (oben) {
          app.store.update((s) => ({ ...s, comments: s.comments.map((x) => (x.id === c.id ? { ...x, loop: oben } : x)) }));
          void dropBlobs(app, blobIds([loop]));
        }
      },
      // Eine Schleife ist eine Datei: Auf sie warten die Herzen nicht.
      !!loop,
    );
  }
  return c;
}

export interface ReelDraft {
  slides: Media[];
  parts: Part[][];
  caption: string;
  meetupId?: Id;
  track?: Track;
  song?: Song;
}

/** Ein Reel zeigen. Wer zeigt, wird in der Suche gefunden (Entscheidung 20). */
export async function postReel(app: AppContext, d: ReelDraft, step?: Step): Promise<Posted<Reel>> {
  const slides = d.slides.slice(0, SLIDES_MAX);
  if (slides.length === 0) return { ok: false, error: "Kein Bild gewählt." };
  if (!app.store.getState().account) return { ok: false, error: OHNE_KONTO };
  const base: Reel = {
    id: newId("r"),
    authorId: ME,
    slides,
    parts: slides.map((_, i) => cleanParts(d.parts[i])),
    caption: clampCaption(d.caption.trim()),
    takenAt: app.clock().toISOString(),
    meetupId: d.meetupId,
    track: d.track,
    song: cleanSong(d.song),
  };
  const remote = app.remote;
  if (!remote) {
    app.store.update((s) => ({ ...s, reels: [base, ...s.reels] }));
    return { ok: true, item: base };
  }
  try {
    const reel = await beside(app, async () => {
      const oben: Media[] = [];
      for (let i = 0; i < slides.length; i++) {
        step?.(i + 1, slides.length);
        oben.push(await toServer(app, remote, slides[i]));
      }
      const item: Reel = { ...base, slides: oben, song: await tonToServer(app, remote, base.song) };
      await remote.insert("reels", { id: item.id, slides: oben.map(mediaRow), parts: item.parts, caption: item.caption, meetup_id: item.meetupId ?? null, track: item.track ?? null, song: songRow(item.song) });
      app.store.update((s) => ({ ...s, reels: [item, ...s.reels] }));
      return item;
    });
    void dropBlobs(app, blobIds([...slides, tonAls(base.song)]));
    return { ok: true, item: reel };
  } catch (e) {
    return { ok: false, error: reason(e) };
  }
}

export function deleteReel(app: AppContext, reelId: Id): void {
  const s = app.store.getState(), reel = s.reels.find((r) => r.id === reelId);
  if (!s.account || !reel) return;
  const uid = s.account.id;
  app.store.update((st) => ({ ...st, reels: st.reels.filter((r) => r.id !== reelId), comments: st.comments.filter((c) => c.reelId !== reelId) }));
  void send(app, async () => {
    await app.remote!.remove("reels", { id: reelId });
    void app.remote!.dropFiles(ownPaths([...reel.slides, tonAls(reel.song)], uid)).catch(() => undefined);
  });
}

/** Wer aufräumen darf, nimmt etwas von jemand anderem weg, das nicht hierher gehört. */
export function removeAsAdmin(app: AppContext, table: "reels" | "stories" | "comments" | "meetups", id: Id): void {
  if (!app.remote || !app.sync.admin) return;
  void send(app, () => app.remote!.remove(table, { id }, true)).then((ok) => ok && refresh(app));
}

// ---------- Treffen ----------

export type JoinResult = "dabei" | "voll" | "gast" | "alter";

/** Die eigene Altersgruppe angeben. Einmal: Danach bleibt sie. */
export function setAlter(app: AppContext, gruppe: Altersgruppe): void {
  const s = app.store.getState();
  if (!s.account || s.alter) return;
  app.store.update((st) => ({ ...st, alter: gruppe }));
  void send(app, () => app.remote!.insert("alter_angabe", { gruppe }));
}

export function join(app: AppContext, meetupId: Id): JoinResult {
  const s = app.store.getState();
  if (!s.account) return "gast";
  const m = currentWorld(app).meetups[meetupId];
  if (!m) return "voll";
  if (m.attendeeIds.includes(ME)) return "dabei";
  if (m.fuer && m.fuer !== s.alter) return "alter";
  if (placesLeft(m) === 0) return "voll";
  app.store.update((st) =>
    st.meetups.some((x) => x.id === meetupId)
      ? { ...st, meetups: st.meetups.map((x) => (x.id === meetupId ? { ...x, attendeeIds: [...x.attendeeIds, ME] } : x)) }
      : { ...st, joined: [...st.joined, meetupId] },
  );
  void send(app, () => app.remote!.insert("attendance", { meetup_id: meetupId }));
  return "dabei";
}

export function leave(app: AppContext, meetupId: Id): void {
  const ok = withAccount(app, (s) => ({
    ...s,
    joined: s.joined.filter((id) => id !== meetupId),
    meetups: s.meetups.map((m) => (m.id === meetupId && m.hostId !== ME ? { ...m, attendeeIds: m.attendeeIds.filter((id) => id !== ME) } : m)),
  }));
  if (ok) void send(app, () => app.remote!.remove("attendance", { meetup_id: meetupId }));
}

/** Die eigene Einladung absagen: Das Treffen fällt weg, für alle. */
export function cancelMeetup(app: AppContext, meetupId: Id): boolean {
  const s = app.store.getState(), m = s.meetups.find((x) => x.id === meetupId);
  if (!s.account || !m || m.hostId !== ME) return false;
  app.store.update((st) => ({ ...st, meetups: st.meetups.filter((x) => x.id !== meetupId), savedMeetups: st.savedMeetups.filter((id) => id !== meetupId) }));
  void send(app, () => app.remote!.remove("meetups", { id: meetupId }));
  return true;
}

export interface MeetupDraft {
  title: string;
  start: Date;
  durationMin: number;
  place: string;
  region: string;
  capacity: number;
  cover: Media;
  /** Nur für die eigene Altersgruppe */
  fuer?: Altersgruppe;
  /** Nur für deine Leute (mit Link) */
  privat?: boolean;
}

export function createMeetup(app: AppContext, d: MeetupDraft): Meetup | null {
  const title = d.title.trim().slice(0, 60);
  const s = app.store.getState();
  if (!title || !s.account) return null;
  // Nur die eigene Gruppe: So verlangt es auch der Server.
  const fuer = d.fuer && d.fuer === s.alter ? d.fuer : undefined;
  // Ein privates Treffen hat eine lange Kennung: Der Link ist der Schlüssel, niemand soll ihn erraten (der Server verlangt es).
  const privat = !!d.privat;
  const m: Meetup = {
    id: privat ? `m_${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`}` : newId("m"),
    title,
    short: title.split(" ")[0].slice(0, 40),
    group: "Deine Einladung",
    hostId: ME,
    start: d.start.toISOString(),
    durationMin: Math.max(30, d.durationMin),
    place: d.place.trim().slice(0, 80),
    region: d.region.slice(0, 40),
    facts: "",
    capacity: Math.min(12, Math.max(2, Math.round(d.capacity))),
    attendeeIds: [ME],
    cover: d.cover,
    form: "g",
    fuer,
    privat: privat || undefined,
  };
  app.store.update((st) => ({ ...st, meetups: [...st.meetups, m] }));
  const remote = app.remote;
  if (remote) {
    void send(app, async () => {
      const cover = await toServer(app, remote, m.cover);
      // Die Runde heisst für die anderen nach dem, was man vorhat: «Deine Einladung» gilt nur für mich.
      await remote.insert("meetups", { id: m.id, title: m.title, short: m.short, runde: "", start: m.start, duration_min: m.durationMin, place: m.place, region: m.region, capacity: m.capacity, cover: mediaRow(cover), form: m.form, fuer: m.fuer ?? "alle", privat });
      if (cover !== m.cover) app.store.update((s) => ({ ...s, meetups: s.meetups.map((x) => (x.id === m.id ? { ...x, cover } : x)) }));
    });
  }
  return m;
}

/** «Wie war’s?» Die Antwort gehört zu einem vergangenen Treffen. */
export function answerAfter(app: AppContext, meetupId: Id, answer: "gern" | "nichts"): void {
  withAccount(app, (s) => ({ ...s, answers: { ...s.answers, [meetupId]: answer } }));
}

/** Die Gegend für die Woche. Mit Konto steht sie auch im Profil, wenn dort noch keine steht. */
export function setGegend(app: AppContext, gegend: string | null): void {
  const s = app.store.getState();
  if (s.gegend === gegend) return;
  app.store.update((st) => ({ ...st, gegend }));
  if (gegend && s.account && !s.me.region && app.remote) {
    app.store.update((st) => ({ ...st, me: { ...st.me, region: gegend } }));
    void send(app, () => app.remote!.updateProfile({ region: gegend }));
  }
}

export function setStop(app: AppContext, stop: string): void {
  const clean = stop.trim().slice(0, 60);
  if (clean) app.store.update((s) => ({ ...s, stop: clean }));
}

// ---------- Notizbuch ----------
// Das Notizbuch bleibt auf dem Gerät, auch mit Server: Es gehört dir, bis du ein Blatt zeigst.

export function savePage(app: AppContext, page: Page): void {
  withAccount(app, (s) => ({ ...s, pages: { ...s.pages, [page.id]: page } }));
}

/** Ein freies Blatt: Es gehört zu keinem Treffen. Als Titel steht der Tag da, bis du einen anderen schreibst. */
export function addPage(app: AppContext): Page | null {
  const now = app.clock();
  const page: Page = { id: newId("pg"), meetupId: "", title: `${now.getDate()}. ${MONTHS[now.getMonth()]}`, items: [], shown: false, at: now.toISOString() };
  return withAccount(app, (s) => ({ ...s, pages: { ...s.pages, [page.id]: page } })) ? page : null;
}

/** Nimmt ein freies Blatt aus dem Buch, mit allem, was darauf klebt. Ein Blatt zu einem Treffen bleibt. */
export function removePage(app: AppContext, pageId: Id): void {
  const page = app.store.getState().pages[pageId];
  if (!page || page.meetupId) return;
  app.store.update((s) => {
    const { [pageId]: _weg, ...pages } = s.pages;
    return { ...s, pages };
  });
  void dropBlobs(app, blobIds(page.items.flatMap((i) => (i.kind === "foto" ? [i.media] : []))));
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
