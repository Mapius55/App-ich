// Der Abgleich mit dem gemeinsamen Server.
// Der Server ist die Wahrheit für alles, was andere sehen: Profile, Beiträge, Stories, Treffen, Zusagen, Kommentare.
// Die App zeigt sofort, was man tut, schickt es dem Server und richtet sich nach ihm, wenn er anders antwortet.
// Auf dem Gerät bleiben: das Notizbuch, «Wie war’s?», was schon angesehen ist, der Rundgang.

import type { Altersgruppe, Comment, Id, LineForm, Media, Meetup, Part, Reel, Song, Story, Track, User, World } from "../domain/types";
import { ME } from "../domain/types";
import { isLook } from "../domain/looks";
import { INK_COUNT, cleanParts } from "../domain/rules";
import { istLiedLink, istQuelle, istTonUrl } from "../data/musik";
import type { AppContext } from "./actions";
import { RemoteError, type RemoteCode, type Snapshot } from "./ports";
import type { UserState } from "./state";

export const EMPTY_WORLD: World = { users: {}, meetups: {}, reels: [], stories: [], comments: [], pages: [] };
export const WORLD_KEY = "welt";

// ---------- Die gemeinsame Welt: lesen und abonnieren ----------

export interface Shared {
  get(): World;
  set(world: World): void;
  subscribe(listener: () => void): () => void;
  /** false, solange noch nie etwas vom Server (oder aus dem Zwischenspeicher) da war */
  ready(): boolean;
}

export function createShared(initial: World, ready = true): Shared {
  let world = initial, da = ready;
  const listeners = new Set<() => void>();
  return {
    get: () => world,
    ready: () => da,
    set(next) {
      da = true;
      world = next;
      listeners.forEach((l) => l());
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/** Eine Zeile für die Person: was gerade nicht geklappt hat. Leer heisst: nichts. */
export interface Notice {
  get(): string;
  say(text: string): void;
  subscribe(listener: () => void): () => void;
}

export function createNotice(): Notice {
  let text = "";
  const listeners = new Set<() => void>();
  return {
    get: () => text,
    say(next) {
      if (next === text) return;
      text = next;
      listeners.forEach((l) => l());
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export interface SyncState {
  /** Änderungen, die gerade zum Server unterwegs sind */
  writes: number;
  /** zählt jede Änderung: Ein Stand vom Server, der älter ist, überschreibt nichts Eigenes */
  seq: number;
  /** hält die Änderungen in ihrer Reihenfolge */
  chain: Promise<void>;
  /** der letzte Stand vom Server als Text, um Gleiches nicht neu zu zeichnen */
  last: string;
  admin: boolean;
  /** Was schon hochgeladen ist: Kennung der Datei auf dem Gerät → Ort im gemeinsamen Speicher */
  uploaded: Map<string, string>;
  /** der letzte ganze Stand vom Server */
  snap: Snapshot | null;
  /** Nachgeladenes (ein Profil, eine Suche): Es bleibt, bis der Stand es selbst bringt oder zu viel wird. */
  extra: Teil;
}

/** Ein Stück Stand: was profil() und leute_suchen() liefern. */
export type Teil = Partial<Pick<Snapshot, "users" | "reels" | "stories" | "meetups" | "comments">>;

export const createSyncState = (): SyncState => ({ writes: 0, seq: 0, chain: Promise.resolve(), last: "", admin: false, uploaded: new Map(), snap: null, extra: {} });

const FELDER = ["users", "reels", "stories", "meetups", "comments"] as const;
/** Wie viel Nachgeladenes je Art höchstens bleibt; das Älteste geht zuerst. */
const EXTRA_MAX = 400;

/** Legt ein Stück zu einem Stand. Gleiche Kennung: Der Stand gewinnt, im Stand selbst das Spätere. */
export function vereinen(snap: Snapshot, extra: Teil): Snapshot {
  const out: Snapshot = { ...snap };
  for (const f of FELDER) {
    // Feldweise: Ein schlankes Profil aus dem Stand löscht nicht das Titelbild, das ein geöffnetes Profil mitgebracht hat.
    const nach = new Map<string, Record<string, unknown>>();
    const dazu = (row: Record<string, unknown>) => nach.set(String(row.id), { ...nach.get(String(row.id)), ...row });
    for (const row of extra[f] ?? []) dazu(row);
    for (const row of snap[f]) dazu(row);
    out[f] = [...nach.values()];
  }
  return out;
}

/** Merkt sich ein nachgeladenes Stück und zeigt es sofort. */
export function nachgeladen(app: AppContext, teil: Teil): void {
  for (const f of FELDER) {
    const neu = teil[f];
    if (!neu || neu.length === 0) continue;
    const ids = new Set(neu.map((r) => String(r.id)));
    app.sync.extra[f] = [...(app.sync.extra[f] ?? []).filter((r) => !ids.has(String(r.id))), ...neu].slice(-EXTRA_MAX);
  }
  // Nur die Welt der anderen: Der Stand, an dem das hängt, kann älter sein als das Eigene auf dem Gerät.
  const snap = app.sync.snap;
  if (!snap) return;
  applySnapshot(app, snap, app.sync.seq, false);
  // Treffen, die ich selbst ausgerichtet habe oder bei denen ich war, gehören zum Eigenen. Nur dazu, nie weg:
  // So erscheint ein altes Treffen aus einem Link sofort, ohne dass ein älterer Stand Eigenes überschreibt.
  const s = app.store.getState();
  if (!s.account || s.account.id !== snap.me || !teil.meetups?.length) return;
  const { mine } = splitSnapshot(vereinen({ ...snap, meetups: [] }, { meetups: teil.meetups, users: teil.users }));
  if (!mine) return;
  app.store.update((st) => {
    const da = new Set(st.meetups.map((m) => m.id));
    const dazu = mine.meetups.filter((m) => !da.has(m.id));
    const joined = [...new Set([...st.joined, ...mine.joined])];
    return dazu.length === 0 && joined.length === st.joined.length ? st : { ...st, meetups: [...st.meetups, ...dazu], joined };
  });
}

// ---------- Vom Server in die Sprache der App ----------

const str = (v: unknown, max = 400): string => (typeof v === "string" ? v.slice(0, max) : "");
const opt = (v: unknown, max = 400): string | undefined => (typeof v === "string" && v ? v.slice(0, max) : undefined);
const num = (v: unknown, fallback = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

const PATH = /^[A-Za-z0-9-]{1,40}\/[A-Za-z0-9._-]{1,80}$/;
const FILE = /^[A-Za-z0-9._-]{1,80}$/;
const ID = /^[A-Za-z0-9_~-]{3,80}$/;

/** Ein Bild vom Server. Was nicht nach einem Ort im eigenen Speicher oder einer mitgelieferten Datei aussieht, fällt weg. */
export function mediaFrom(v: unknown): Media | undefined {
  const m = obj(v);
  if (!m || (m.kind !== "photo" && m.kind !== "video")) return undefined;
  const path = typeof m.path === "string" && PATH.test(m.path) ? m.path : undefined;
  const url = typeof m.url === "string" && FILE.test(m.url) ? m.url : undefined;
  if (!path && !url) return undefined;
  const out: Media = { kind: m.kind };
  if (path) out.path = path;
  else out.url = url;
  if (typeof m.posterPath === "string" && PATH.test(m.posterPath)) out.posterPath = m.posterPath;
  if (typeof m.poster === "string" && FILE.test(m.poster)) out.poster = m.poster;
  if (typeof m.duration === "number" && m.duration > 0) out.duration = Math.min(m.duration, 3600);
  if (typeof m.credit === "string" && FILE.test(m.credit)) out.credit = m.credit;
  if (m.kind === "video" && isLook(m.look)) out.look = m.look;
  return out;
}

const LIED = /^l[0-9]{2}$/;

/** Ein Lied vom Server: eines der mitgelieferten oder eine Tondatei im eigenen Speicher. */
export function songFrom(v: unknown): Song | undefined {
  const s = obj(v);
  if (!s) return undefined;
  const title = str(s.title, 40).trim();
  if (typeof s.id === "string" && LIED.test(s.id)) return { id: s.id, title: title || "Lied" };
  if (typeof s.path === "string" && PATH.test(s.path)) return { path: s.path, title: title || "Eigener Ton" };
  if (istTonUrl(s.url) && typeof s.lizenz === "string" && LIZENZ_RE.test(s.lizenz)) {
    return { url: s.url, title: title || "Lied", von: str(s.von, 40).trim() || "unbekannt", lizenz: s.lizenz, quelle: istQuelle(s.quelle) ? s.quelle : undefined };
  }
  if (istLiedLink(s.link) && (s.dienst === "spotify" || s.dienst === "soundcloud")) return { link: s.link, dienst: s.dienst, title: title || "Lied" };
  return undefined;
}

const LIZENZ_RE = /^(cc0|pdm|by|by-sa)( [0-9.]{1,4})?$/;

/** Ein Lied für den Server: nur die Kennung, der Ort oder die geprüfte Adresse, nie etwas vom Gerät. */
export function songRow(s: Song | undefined): Record<string, unknown> | null {
  if (!s) return null;
  if (s.id) return { id: s.id, title: s.title };
  if (s.path) return { path: s.path, title: s.title };
  if (s.url && istTonUrl(s.url)) return { url: s.url, title: s.title, von: s.von ?? "", lizenz: s.lizenz ?? "", ...(s.quelle && istQuelle(s.quelle) ? { quelle: s.quelle } : {}) };
  if (s.link && istLiedLink(s.link)) return { link: s.link, dienst: s.dienst, title: s.title };
  return null;
}

/** Ein Bild für den Server: nur der Ort, nie etwas vom Gerät. */
export function mediaRow(m: Media | undefined): Record<string, unknown> | null {
  if (!m || (!m.path && !m.url)) return null;
  const out: Record<string, unknown> = { kind: m.kind };
  if (m.path) out.path = m.path;
  else out.url = m.url;
  if (m.posterPath) out.posterPath = m.posterPath;
  else if (m.poster) out.poster = m.poster;
  if (m.duration) out.duration = Math.round(m.duration * 10) / 10;
  if (m.credit) out.credit = m.credit;
  if (m.kind === "video" && isLook(m.look)) out.look = m.look;
  return out;
}

const FORMS: LineForm[] = ["g", "w", "d", "h", "ski"];
const KEIN_BILD: Media = { kind: "photo", url: "r09.jpg", credit: "r09" };

function partFrom(v: unknown): Part | null {
  const p = obj(v);
  if (!p) return null;
  const at = num(p.at);
  const farbe = typeof p.c === "number" && p.c > 0 && p.c < INK_COUNT ? { c: Math.floor(p.c) } : {};
  const pair = (x: unknown): [number, number] | null => (Array.isArray(x) && x.length === 2 && typeof x[0] === "number" && typeof x[1] === "number" ? [x[0], x[1]] : null);
  if (p.kind === "wort") {
    const align = p.align === "mitte" || p.align === "rechts" ? p.align : "links";
    return { kind: "wort", at, x: num(p.x), y: num(p.y), text: str(p.text, 60), align, ...farbe };
  }
  if (p.kind === "linie") {
    const a = pair(p.a), m = pair(p.m), b = pair(p.b);
    return a && m && b ? { kind: "linie", at, a, m, b, ...farbe } : null;
  }
  if (p.kind === "kreis") return { kind: "kreis", at, x: num(p.x), y: num(p.y), r: num(p.r, 40), wide: num(p.wide, 1), ...farbe };
  if (p.kind === "strich") {
    const points = list(p.points).map(pair).filter((x): x is [number, number] => !!x);
    return points.length >= 2 ? { kind: "strich", at, points, ...farbe } : null;
  }
  return null;
}
/** Die Grenzen (drei Teile, einige Striche, Punkte je Strich) zieht dieselbe Regel wie beim Zeigen. */
const partsFrom = (v: unknown): Part[] => cleanParts(list(v).map(partFrom).filter((p): p is Part => !!p));

function trackFrom(v: unknown): Track | undefined {
  const t = obj(v);
  if (!t) return undefined;
  const points = list(t.points).filter((p): p is [number, number] => Array.isArray(p) && p.length === 2 && typeof p[0] === "number" && typeof p[1] === "number");
  if (points.length < 2) return undefined;
  const hoehen = list(t.hoehen).filter((n): n is number => typeof n === "number" && n >= 0 && n <= 1).slice(0, 64);
  return {
    km: num(t.km),
    up: num(t.up),
    minutes: num(t.minutes),
    points: points.slice(0, 200),
    pins: list(t.pins).filter((n): n is number => typeof n === "number").slice(0, 8),
    ...(hoehen.length >= 2 ? { hoehen } : {}),
  };
}

const iso = (v: unknown): string => {
  const d = new Date(typeof v === "string" ? v : NaN);
  return Number.isNaN(d.getTime()) ? new Date(0).toISOString() : d.toISOString();
};

/** Alles Eigene, wie es der Server kennt. */
export interface Mine {
  username: string;
  me: UserState["me"];
  reels: Reel[];
  stories: Story[];
  comments: Comment[];
  meetups: Meetup[];
  liked: Id[];
  saved: Id[];
  savedMeetups: Id[];
  following: Id[];
  joined: Id[];
  admin: boolean;
  alter?: Altersgruppe;
  /** Es gibt das Konto, aber noch kein Profil (zum Beispiel nach der ersten Anmeldung mit einem fremden Konto). */
  ohneProfil: boolean;
}

/** Teilt einen Stand vom Server in die Welt der anderen und in das Eigene. */
export function splitSnapshot(roh: Snapshot): { world: World; mine: Mine | null } {
  // Der Server kann ein Treffen zweimal schicken (gemeinsam und mit dem Eigenen): Das Spätere gilt.
  const snap = vereinen(roh, {});
  const me = snap.me;
  const who = (id: unknown): Id => (me && id === me ? ME : str(id, 80));
  const fremd = (id: unknown) => !me || id !== me;

  const users: Record<Id, User> = {};
  let meineFollower = 0;
  for (const raw of snap.users) {
    const id = str(raw.id, 80);
    if (id && !fremd(id)) meineFollower = Math.max(0, num(raw.followers));
    if (!id || !fremd(id)) continue;
    users[id] = {
      id,
      name: str(raw.name, 40) || `@${str(raw.username, 20)}`,
      region: str(raw.region, 40),
      about: opt(raw.about, 40),
      followers: num(raw.followers),
      photo: mediaFrom(raw.photo),
      avatar: mediaFrom(raw.avatar),
      username: opt(raw.username, 20),
      sample: raw.sample === true,
    };
  }

  const reel = (raw: Record<string, unknown>): Reel | null => {
    const id = str(raw.id, 80);
    const slides = list(raw.slides).map(mediaFrom).filter((m): m is Media => !!m);
    if (!ID.test(id) || slides.length === 0) return null;
    return {
      id,
      authorId: who(raw.author),
      slides,
      parts: slides.map((_, i) => partsFrom(list(raw.parts)[i])),
      caption: str(raw.caption, 80),
      takenAt: iso(raw.taken_at),
      meetupId: opt(raw.meetup_id, 80),
      track: trackFrom(raw.track),
      song: songFrom(raw.song),
    };
  };
  const story = (raw: Record<string, unknown>): Story | null => {
    const id = str(raw.id, 80), media = mediaFrom(raw.media);
    if (!ID.test(id) || !media) return null;
    return { id, authorId: who(raw.author), media, parts: partsFrom(raw.parts), at: iso(raw.at), meetupId: opt(raw.meetup_id, 80), song: songFrom(raw.song) };
  };
  const comment = (raw: Record<string, unknown>): Comment | null => {
    const id = str(raw.id, 80);
    if (!ID.test(id)) return null;
    return { id, reelId: str(raw.reel_id, 80), fromId: who(raw.author), text: str(raw.body, 280), at: iso(raw.at), loop: mediaFrom(raw.loop), meetupId: opt(raw.meetup_id, 80) };
  };
  const meetup = (raw: Record<string, unknown>): Meetup | null => {
    const id = str(raw.id, 80), title = str(raw.title, 60);
    if (!ID.test(id) || !title) return null;
    const way = obj(raw.way);
    return {
      id,
      title,
      short: str(raw.short, 40) || title.split(" ")[0],
      // Eine Einladung ohne Runde: für mich «Deine Einladung», für die anderen einfach «Einladung».
      group: str(raw.runde, 60) || (who(raw.host) === ME ? "Deine Einladung" : "Einladung"),
      hostId: who(raw.host),
      start: iso(raw.start),
      durationMin: Math.max(30, num(raw.duration_min, 120)),
      place: str(raw.place, 80),
      region: str(raw.region, 40),
      facts: str(raw.facts, 120),
      capacity: Math.max(2, num(raw.capacity, 6)),
      attendeeIds: list(raw.with).map(who).filter(Boolean),
      missedIds: list(raw.missed).map(who).filter(Boolean),
      cover: mediaFrom(raw.cover) ?? KEIN_BILD,
      form: FORMS.includes(raw.form as LineForm) ? (raw.form as LineForm) : "g",
      after: opt(raw.after, 60),
      way: way ? { line: str(way.line, 40), from: str(way.from, 60), to: str(way.to, 60), wait: num(way.wait) } : undefined,
      sample: raw.sample === true,
      fuer: raw.fuer === "u18" || raw.fuer === "ab18" ? raw.fuer : undefined,
      privat: raw.privat === true ? true : undefined,
      gaeste: raw.privat === true && list(raw.gaeste).length ? list(raw.gaeste).map((x) => str(x, 30)).filter(Boolean).slice(0, 20) : undefined,
      ichGast: raw.ich_dabei === true ? true : undefined,
      neuHier: num(raw.neu_hier) > 0 ? Math.min(99, Math.round(num(raw.neu_hier))) : undefined,
    };
  };

  const alleReels = snap.reels.map(reel).filter((r): r is Reel => !!r);
  const alleStories = snap.stories.map(story).filter((s): s is Story => !!s);
  const alleKommentare = snap.comments.map(comment).filter((c): c is Comment => !!c);
  const alleTreffen = snap.meetups.map(meetup).filter((m): m is Meetup => !!m);

  const meetups: Record<Id, Meetup> = {};
  for (const m of alleTreffen) {
    if (m.hostId === ME) continue;
    // Die eigene Zusage steht im eigenen Stand; hier stehen die anderen.
    meetups[m.id] = { ...m, attendeeIds: m.attendeeIds.filter((id) => id !== ME) };
  }
  const world: World = {
    users,
    meetups,
    // Neueste zuerst: Gemeinsames, Eigenes und Nachgeladenes kommen in einer Reihe.
    reels: alleReels.filter((r) => r.authorId !== ME).sort((a, b) => b.takenAt.localeCompare(a.takenAt)),
    stories: alleStories.filter((s) => s.authorId !== ME),
    comments: alleKommentare.filter((c) => c.fromId !== ME),
    pages: [],
  };

  if (!me || !snap.mine) return { world, mine: null };
  const p = snap.mine.profile;
  // Der Server zählt mein Folgen schon mit. Die App zählt es selbst dazu (siehe buildWorld): darum hier ohne mich.
  for (const id of snap.mine.follows) {
    const u = users[id];
    if (u) users[id] = { ...u, followers: Math.max(0, u.followers - 1) };
  }
  const mine: Mine = {
    username: str(p?.username, 20),
    me: { name: str(p?.name, 40), about: opt(p?.about, 40), region: str(p?.region, 40), followers: meineFollower, photo: mediaFrom(p?.photo), avatar: mediaFrom(p?.avatar) },
    reels: alleReels.filter((r) => r.authorId === ME),
    stories: alleStories.filter((s) => s.authorId === ME),
    comments: alleKommentare.filter((c) => c.fromId === ME),
    meetups: alleTreffen.filter((m) => m.hostId === ME),
    liked: snap.mine.likes.filter((x) => typeof x === "string"),
    saved: snap.mine.saves.filter((x) => typeof x === "string"),
    savedMeetups: snap.mine.saved_meetups.filter((x) => typeof x === "string"),
    following: snap.mine.follows.filter((x) => typeof x === "string"),
    joined: alleTreffen.filter((m) => m.hostId !== ME && m.attendeeIds.includes(ME)).map((m) => m.id),
    admin: snap.mine.admin === true,
    alter: snap.mine.alter === "u18" || snap.mine.alter === "ab18" ? snap.mine.alter : undefined,
    ohneProfil: !p,
  };
  return { world, mine };
}

const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Setzt das Eigene vom Server in den Stand auf dem Gerät. Was nur auf dem Gerät lebt, bleibt. */
export function mergeMine(s: UserState, mine: Mine): UserState {
  if (!s.account) return s;
  const next: UserState = {
    ...s,
    account: mine.ohneProfil || mine.username === s.account.username ? s.account : { ...s.account, username: mine.username },
    me: mine.ohneProfil ? s.me : mine.me,
    reels: mine.reels,
    stories: mine.stories,
    comments: mine.comments,
    meetups: mine.meetups,
    liked: mine.liked,
    saved: mine.saved,
    savedMeetups: mine.savedMeetups,
    following: mine.following,
    joined: mine.joined,
    alter: mine.alter ?? s.alter,
  };
  return gleich(next, s) ? s : next;
}

// ---------- Hin und her ----------

const SATZ: Record<RemoteCode, string> = {
  netz: "Keine Verbindung. Das ist noch nicht gesichert.",
  falsch: "Das passt nicht zusammen. Prüfe beides noch einmal.",
  schon: "Mit dieser E-Mail-Adresse gibt es schon ein Konto.",
  vergeben: "Diesen Benutzernamen gibt es schon.",
  schwach: "Dieses Passwort ist zu leicht zu erraten. Nimm ein anderes.",
  bestaetigen: "Öffne zuerst den Link in der E-Mail, die wir dir geschickt haben.",
  voll: "Der letzte Platz ist gerade weggegangen.",
  vorbei: "Das Treffen ist schon vorbei.",
  zu_viel: "Das war viel in kurzer Zeit. Versuch es später noch einmal.",
  alter: "Dieses Treffen ist für eine andere Altersgruppe.",
  gross: "Diese Datei ist zu gross. Bis 50 MB geht es.",
  format: "Dieses Format geht hier nicht. JPG, PNG, MP4 und MOV gehen.",
  unbekannt: "Das hat nicht geklappt. Versuch es noch einmal.",
};

/** Ein Satz für die Person, was nicht geklappt hat. */
export const reason = (e: unknown): string => SATZ[e instanceof RemoteError ? e.code : "unbekannt"];

/** Holt den Stand vom Server und richtet die App danach. Gibt zurück, ob es geklappt hat. */
export async function refresh(app: AppContext): Promise<boolean> {
  if (!app.remote) return true;
  const seq = app.sync.seq;
  let snap: Snapshot;
  try {
    snap = await app.remote.world();
  } catch {
    return false;
  }
  applySnapshot(app, snap, seq);
  return true;
}

/** Beim Start: die Welt vom letzten Mal, damit die App auch ohne Netz etwas zeigt. Gibt zurück, ob es eine gab. */
export async function openCache(app: AppContext): Promise<boolean> {
  let raw: unknown;
  try {
    raw = await app.persistence.load(WORLD_KEY);
  } catch {
    raw = undefined;
  }
  const snap = raw as Snapshot | undefined;
  if (!snap || typeof snap !== "object" || !Array.isArray(snap.users) || !Array.isArray(snap.reels) || !Array.isArray(snap.stories) || !Array.isArray(snap.meetups) || !Array.isArray(snap.comments)) return false;
  // Der Vorrat kennt niemanden als «ich»: Das Eigene liegt im Stand des Kontos.
  app.shared.set(splitSnapshot({ ...snap, me: null, mine: null }).world);
  return true;
}

export function applySnapshot(app: AppContext, snap: Snapshot, seq = app.sync.seq, eigenes = true): void {
  app.sync.snap = snap;
  const { world, mine } = splitSnapshot(vereinen(snap, app.sync.extra));
  const text = JSON.stringify(world);
  if (text !== app.sync.last || !app.shared.ready()) {
    app.sync.last = text;
    app.shared.set(world);
    // Für den nächsten Start ohne Netz. Ohne das Eigene: Das liegt im Stand des Kontos.
    void app.persistence.save(WORLD_KEY, { ...snap, me: null, mine: null }).catch(() => undefined);
  }
  const s = app.store.getState();
  if (!eigenes || !mine || !s.account || s.account.id !== snap.me) return;
  // Ist inzwischen etwas Eigenes unterwegs, wäre dieser Stand schon veraltet: Der nächste gilt.
  if (app.sync.writes > 0 || app.sync.seq !== seq) return;
  app.sync.admin = mine.admin;
  app.store.update((st) => mergeMine(st, mine));
}

/**
 * Stellt eine Änderung in die Reihe: Sie geht zum Server, wenn die vor ihr fertig ist.
 * Solange etwas unterwegs ist, und für jeden Stand, der vorher geholt wurde, gilt das Eigene auf dem Gerät.
 */
export function queue<T>(app: AppContext, work: () => Promise<T>): Promise<T> {
  app.sync.writes++;
  app.sync.seq++;
  const run = app.sync.chain.then(work);
  app.sync.chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run.finally(() => {
    app.sync.writes--;
    app.sync.seq++;
  });
}

/** Wie `queue`, aber neben der Reihe: für Langes wie eine Datei, auf das die Herzen nicht warten sollen. */
export function beside<T>(app: AppContext, work: () => Promise<T>): Promise<T> {
  app.sync.writes++;
  app.sync.seq++;
  return work().finally(() => {
    app.sync.writes--;
    app.sync.seq++;
  });
}

/**
 * Schickt eine Änderung zum Server, die die App schon zeigt.
 * Klappt sie nicht, sagt die App einen Satz und richtet sich wieder nach dem Server.
 */
export function send(app: AppContext, work: () => Promise<void>, frei = false): Promise<boolean> {
  if (!app.remote) return Promise.resolve(true);
  return (frei ? beside(app, work) : queue(app, work)).then(
    () => true,
    async (e: unknown) => {
      app.notice.say(reason(e));
      if (app.sync.writes === 0) await refresh(app);
      return false;
    },
  );
}

// ---------- Nachladen ----------

/** Holt einen Menschen mit seinen Beiträgen und Treffen dazu, wenn man sein Profil öffnet. */
export async function loadProfile(app: AppContext, id: Id): Promise<void> {
  if (!app.remote || !app.store.getState().account || id === ME) return;
  try {
    nachgeladen(app, await app.remote.profile(id));
  } catch {
    // Dann zeigt das Profil, was der Stand schon kennt.
  }
}

/** Sucht Leute auf dem ganzen Server. Die Treffer kommen in die Welt; die Suche auf dem Gerät findet sie dann. */
export async function findPeople(app: AppContext, q: string): Promise<void> {
  if (!app.remote || q.trim().replace(/^@+/, "").length < 2) return;
  try {
    nachgeladen(app, await app.remote.searchPeople(q.trim()));
  } catch {
    // Ohne Netz bleibt die Suche bei dem, was schon da ist.
  }
}

/** Holt ältere Beiträge für den endlosen Feed. Gibt zurück, ob noch welche kamen. */
export async function loadOlderReels(app: AppContext, before: string): Promise<boolean> {
  if (!app.remote) return false;
  try {
    const teil = await app.remote.moreReels(before);
    nachgeladen(app, teil);
    return (teil.reels ?? []).length > 0;
  } catch {
    return false;
  }
}
