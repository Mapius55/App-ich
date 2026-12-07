// Die Regeln der App als reine Funktionen. Jede steht so im Heft «Gestaltungsprinzipien»
// oder im UX-Handbuch; die Nummer der Entscheidung steht dabei.

import type { Altersgruppe, Id, Meetup, Part, Reel, Story, User } from "./types";
import { fmtDate, fmtDay } from "./time";

// ---------- Namen ----------

/** «Andri Camenisch» wird «Andri C.»: erkennbar für die, die dabei sind. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Einzige Zahl über Menschen: eine gerundete Zeile in Worten (Regel 9). Unter zehn steht nichts. */
export function followersLine(n: number): string {
  if (n < 10) return "";
  const step = n < 100 ? 10 : n < 1000 ? 100 : 1000;
  return `rund ${Math.round(n / step) * step} bleiben dran`;
}

// ---------- Gast und Anmeldung (Entscheidung 15, Weg C) ----------

/** Wie die Altersgruppe eines Treffens dasteht: kurz, in der Rubrik und in Listen. */
export const FUER_WORT: Record<Altersgruppe, string> = { u18: "14–17", ab18: "ab 18" };
/** Warum man bei einem Treffen nicht zusagen kann. Ohne eigene Angabe: wo man sie macht. */
export function fuerSatz(fuer: Altersgruppe, eigene?: Altersgruppe): string {
  if (!eigene) return "Gib zuerst an, wie alt du bist: unter Ich, Bearbeiten.";
  return fuer === "u18" ? "Dieses Treffen ist nur für 14- bis 17-Jährige." : "Dieses Treffen ist nur für Erwachsene.";
}

export const GUEST_MIN_SECONDS = 20;
export const GUEST_MAX_SECONDS = 60;

export type GuestEvent = "tun" | "wechsel" | "zeit";

/**
 * Muss sich ein Gast jetzt anmelden?
 * Beim Tun sofort. Sonst beim ersten Wechsel zum nächsten Reel nach Sekunde 20, spätestens bei Sekunde 60.
 */
export function guestMustSignIn(seconds: number, event: GuestEvent): boolean {
  if (event === "tun") return true;
  if (event === "wechsel") return seconds >= GUEST_MIN_SECONDS;
  return seconds >= GUEST_MAX_SECONDS;
}

/**
 * Lässt sich das Blatt zur Anmeldung noch weglegen?
 * Ja, solange das Fenster des Gastes läuft: Wer in Sekunde 5 auf ein Herz tippt, darf weiterschauen.
 * Ab Sekunde 20 bleibt das Blatt stehen, bis das Konto da ist.
 */
export function guestMayDismiss(seconds: number): boolean {
  return seconds < GUEST_MIN_SECONDS;
}

// ---------- Konto: E-Mail-Adresse, Benutzername, Passwort ----------

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const PASSWORD_MIN = 8;

export const cleanEmail = (email: string): string => email.trim().toLowerCase();
/** Der Benutzername ist klein geschrieben und steht ohne das Zeichen @. */
export const cleanUsername = (name: string): string => name.trim().replace(/^@+/, "").toLowerCase();

/** Jede Prüfung gibt einen Satz zurück, der sagt, was fehlt. Leer heisst: gut. */
export function emailError(email: string): string {
  const e = cleanEmail(email);
  if (!e) return "Die E-Mail-Adresse fehlt.";
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(e) || e.length > 120) return "Das ist keine E-Mail-Adresse. Sie braucht ein @ und dahinter einen Punkt.";
  return "";
}

export function usernameError(name: string): string {
  const n = cleanUsername(name);
  if (n.length < USERNAME_MIN) return `Der Benutzername braucht mindestens ${USERNAME_MIN} Zeichen.`;
  if (n.length > USERNAME_MAX) return `Der Benutzername hat höchstens ${USERNAME_MAX} Zeichen.`;
  if (!/^[a-z0-9][a-z0-9._]*$/.test(n)) return "Im Benutzernamen gehen Buchstaben ohne Umlaut, Zahlen, Punkt und Unterstrich.";
  return "";
}

export function passwordError(password: string): string {
  if (password.length < PASSWORD_MIN) return `Das Passwort braucht mindestens ${PASSWORD_MIN} Zeichen.`;
  if (password.length > 200) return "Das Passwort ist zu lang.";
  return "";
}

export function nameError(name: string): string {
  return name.trim().length < 2 ? "Dein Name fehlt." : "";
}

// ---------- Stories: 24 Stunden, dann sind sie weg ----------

export const STORY_HOURS = 24;

/** Die Uhr eines Bildschirms geht bis zu einer Minute nach. Eine Story von eben ist trotzdem schon da. */
export const STORY_SLACK_MS = 5 * 60_000;

export function isStoryLive(s: Story, now: Date): boolean {
  const age = now.getTime() - new Date(s.at).getTime();
  return age > -STORY_SLACK_MS && age < STORY_HOURS * 3_600_000;
}

export interface StoryRow {
  authorId: Id;
  /** die älteste zuerst, so wie man sie ansieht */
  stories: Story[];
  /** alle schon angesehen */
  seen: boolean;
}

/** Eine Reihe je Mensch: zuerst die eigene, dann Ungesehenes, dann Gesehenes; darin die neueste Story zuerst. */
export function storyRows(stories: Story[], meId: Id | null, seen: Id[], now: Date): StoryRow[] {
  const by = new Map<Id, Story[]>();
  for (const s of stories) {
    if (!isStoryLive(s, now)) continue;
    by.set(s.authorId, [...(by.get(s.authorId) ?? []), s]);
  }
  const at = (s: Story) => new Date(s.at).getTime();
  const rows = [...by.entries()].map(([authorId, list]) => {
    const sorted = [...list].sort((a, b) => at(a) - at(b));
    return { authorId, stories: sorted, seen: sorted.every((s) => seen.includes(s.id)) };
  });
  const newest = (r: StoryRow) => at(r.stories[r.stories.length - 1]);
  return rows.sort((a, b) => Number(b.authorId === meId) - Number(a.authorId === meId) || Number(a.seen) - Number(b.seen) || newest(b) - newest(a));
}

/** Die erste Story einer Reihe, die noch niemand angesehen hat; sonst die erste. */
export function firstUnseen(row: StoryRow, seen: Id[]): number {
  const i = row.stories.findIndex((s) => !seen.includes(s.id));
  return i < 0 ? 0 : i;
}

// ---------- Treffen ----------

/** «Wer ist auch neu?» Erst ab zwei, sonst verrät die Zahl zu viel über eine einzelne Person. */
export function neuHierSatz(m: Pick<Meetup, "neuHier" | "attendeeIds" | "privat">): string {
  const n = m.neuHier ?? 0;
  if (m.privat || n < 2) return "";
  return n >= m.attendeeIds.length ? `Hier kennt sich noch niemand. ${n} kommen neu dazu.` : `${n} kennen hier noch niemanden.`;
}

export function placesLeft(m: Meetup): number {
  return Math.max(0, m.capacity - m.attendeeIds.length - (m.gaeste?.length ?? 0));
}

/** «Noch 2 Plätze», «Noch 1 Platz», «Voll» */
export function placesLine(m: Meetup): string {
  const n = placesLeft(m);
  if (n === 0) return "Voll";
  return n === 1 ? "Noch 1 Platz" : `Noch ${n} Plätze`;
}

export function isUpcoming(m: Meetup, now: Date): boolean {
  return new Date(m.start).getTime() + m.durationMin * 60_000 > now.getTime();
}

export function isAttending(m: Meetup, userId: Id): boolean {
  return m.attendeeIds.includes(userId);
}

export function joinMeetup(m: Meetup, userId: Id): Meetup {
  if (isAttending(m, userId) || placesLeft(m) === 0) return m;
  return { ...m, attendeeIds: [...m.attendeeIds, userId] };
}

export function leaveMeetup(m: Meetup, userId: Id): Meetup {
  if (!isAttending(m, userId)) return m;
  return { ...m, attendeeIds: m.attendeeIds.filter((id) => id !== userId) };
}

/** Das nächste Treffen einer Person, bei dem noch jemand mitkann oder bei dem sie dabei ist. */
export function nextMeetupOf(userId: Id, meetups: Meetup[], now: Date): Meetup | undefined {
  return meetups
    .filter((m) => isUpcoming(m, now) && (m.hostId === userId || m.attendeeIds.includes(userId)))
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0];
}

/** Unter dem Namen steht, was als Nächstes kommt (Entscheidung 4): «Nächstes: Sa 5. Dez, Skitour» */
export function nextLine(m: Meetup): string {
  return `Nächstes: ${fmtDay(new Date(m.start))}, ${m.short}`;
}

// ---------- Suche (Entscheidung 20, Weg B) ----------

/** Wer mit mir in einer Runde war oder ist, neueste gemeinsame Runde zuerst. */
export function roundMates(meId: Id, meetups: Meetup[]): Id[] {
  const last = new Map<Id, number>();
  for (const m of meetups) {
    if (!m.attendeeIds.includes(meId)) continue;
    const at = new Date(m.start).getTime();
    for (const id of [m.hostId, ...m.attendeeIds]) {
      if (id !== meId && (last.get(id) ?? -Infinity) < at) last.set(id, at);
    }
  }
  return [...last.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** Das letzte vergangene Treffen, das zwei Menschen teilten. */
export function lastShared(a: Id, b: Id, meetups: Meetup[], now: Date): Meetup | undefined {
  return meetups
    .filter((m) => !isUpcoming(m, now) && m.attendeeIds.includes(a) && m.attendeeIds.includes(b))
    .sort((x, y) => new Date(y.start).getTime() - new Date(x.start).getTime())[0];
}

/** «Zuletzt mit dir: Zur Hütte, 18. Juli» */
export function lastSharedLine(m: Meetup): string {
  return `Zuletzt mit dir: ${m.title}, ${fmtDate(new Date(m.start))}`;
}

/** Gefunden wird, wer ein öffentliches Reel zeigt, und wer mit dir in einer Runde war. */
export function isFindable(userId: Id, viewerId: Id | null, reels: Reel[], meetups: Meetup[]): boolean {
  if (userId === viewerId) return false;
  if (reels.some((r) => r.authorId === userId)) return true;
  return viewerId !== null && roundMates(viewerId, meetups).includes(userId);
}

/** Passt die Eingabe zu diesem Menschen? Name, Benutzername, Ort, und ab drei Zeichen auch der Satz über sich. Mehrere Wörter: Jedes muss passen. */
function personHit(u: User, q: string): boolean {
  const worte = (t: string) => t.toLowerCase().split(/[\s/,.-]+/).filter(Boolean);
  const name = worte(u.name), ort = worte(u.region);
  const user = (u.username ?? "").toLowerCase(), ueber = (u.about ?? "").toLowerCase();
  const passt = (w: string) =>
    name.some((n) => n.startsWith(w)) || user.includes(w) || ort.some((o) => o.startsWith(w)) || (w.length >= 3 && ueber.includes(w));
  const teile = q.split(/\s+/).filter(Boolean);
  return teile.length > 0 && teile.every(passt);
}

/** Suche nach Name, Benutzername, Ort oder dem, was jemand macht. Ohne Eingabe: die Leute aus den eigenen Runden. */
export function searchPeople(query: string, viewerId: Id | null, users: User[], reels: Reel[], meetups: Meetup[]): User[] {
  const q = query.trim().toLowerCase().replace(/^@+/, "");
  const mates = viewerId ? roundMates(viewerId, meetups) : [];
  if (!q) return mates.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  const imNamen = (u: User) => Number(u.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)));
  return users
    .filter((u) => isFindable(u.id, viewerId, reels, meetups) && personHit(u, q))
    .sort((a, b) => imNamen(b) - imNamen(a) || Number(mates.includes(b.id)) - Number(mates.includes(a.id)) || a.name.localeCompare(b.name, "de"));
}

/** Wer zuletzt etwas gezeigt hat: der Vorschlag, solange man noch mit niemandem in einer Runde war. */
export function recentPosters(viewerId: Id | null, users: User[], reels: Reel[], limit = 6): User[] {
  const out: User[] = [];
  for (const r of [...reels].sort((a, b) => b.takenAt.localeCompare(a.takenAt))) {
    if (r.authorId === viewerId || out.some((u) => u.id === r.authorId)) continue;
    const u = users.find((x) => x.id === r.authorId);
    if (u) out.push(u);
    if (out.length >= limit) break;
  }
  return out;
}

// ---------- Treffen suchen ----------

/** Die Art eines Treffens: das erste Wort der Runde, «Klettern» aus «Klettern · Halle». */
export function meetupKind(m: Meetup): string {
  return m.group.split("·")[0].trim();
}

/** Die Arten der Treffen, die häufigste zuerst. Nur einzelne Wörter: «Deine Einladung» ist keine Art. */
export function meetupKinds(meetups: Meetup[], limit = 8): string[] {
  const zahl = new Map<string, number>();
  for (const m of meetups) {
    const k = meetupKind(m);
    if (k && !k.includes(" ")) zahl.set(k, (zahl.get(k) ?? 0) + 1);
  }
  return [...zahl.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de")).slice(0, limit).map(([k]) => k);
}

const gemeinsam = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};
/** Passt ein Suchwort zu einem Wort im Text? In beide Richtungen: «Foto» findet «Fotorunde», «Fotografieren» findet «Foto», «Klettern» findet «Kletterhalle». */
const wordHit = (q: string, t: string) => t.includes(q) || (t.length >= 4 && q.includes(t)) || gemeinsam(q, t) >= 5;

/** Treffen zu einer Eingabe: Jedes Wort der Eingabe muss in Titel, Runde, Region (und mit Konto im Ort) vorkommen. */
export function searchMeetups(query: string, meetups: Meetup[], withPlace: boolean): Meetup[] {
  const teile = (t: string) => t.toLowerCase().split(/[\s,.;·/]+/).filter(Boolean);
  const worte = teile(query);
  if (worte.length === 0) return meetups;
  return meetups.filter((m) => {
    const text = teile([m.title, m.group, m.short, m.region, withPlace ? m.place : ""].join(" "));
    return worte.every((q) => text.some((t) => wordHit(q, t)));
  });
}

// ---------- Reel und Vorlagen (Entscheidungen 16 bis 18) ----------

export const SLIDES_MAX = 8;
export const PARTS_PER_SLIDE = 3;
export const WORD_MAX = 24;
export const CAPTION_MAX = 44;

/** Mit dem Stift gehen einige Striche dazu; sie zählen nicht zu den drei Teilen. */
export const STROKES_PER_SLIDE = 6;
export const STROKE_POINTS = 48;
/** So viele Farben hat die Reihe für Wort, Linie, Kreis und Stift. Die erste ist Weiss. */
export const INK_COUNT = 6;

const gesetzt = (parts: Part[]) => parts.filter((p) => p.kind !== "strich").length;
const gezogen = (parts: Part[]) => parts.length - gesetzt(parts);

export function canAddPart(parts: Part[]): boolean {
  return gesetzt(parts) < PARTS_PER_SLIDE;
}

export function canDraw(parts: Part[]): boolean {
  return gezogen(parts) < STROKES_PER_SLIDE;
}

/** Ein Strich mit höchstens `max` Punkten: Was die Form nicht trägt, fällt weg (Ramer, Douglas, Peucker). Ganze Punkt genügen. */
export function thinStroke(points: [number, number][], max = STROKE_POINTS): [number, number][] {
  const pts = points.map((p): [number, number] => [Math.round(p[0]), Math.round(p[1])]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  if (pts.length <= 2) return pts;
  const duenn = (eps: number): [number, number][] => {
    const bleibt = new Array<boolean>(pts.length).fill(false);
    bleibt[0] = bleibt[pts.length - 1] = true;
    const stapel: [number, number][] = [[0, pts.length - 1]];
    while (stapel.length) {
      const [a, b] = stapel.pop()!;
      const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
      let weit = 0, wo = -1;
      for (let i = a + 1; i < b; i++) {
        const d = dx === 0 && dy === 0 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / l;
        if (d > weit) [weit, wo] = [d, i];
      }
      if (wo >= 0 && weit > eps) {
        bleibt[wo] = true;
        stapel.push([a, wo], [wo, b]);
      }
    }
    return pts.filter((_, i) => bleibt[i]);
  };
  let eps = 1, out = duenn(eps);
  while (out.length > max && eps < 64) out = duenn((eps *= 1.6));
  return out.slice(0, max);
}

/** Was von einem Bild mit Vorlagen gezeigt wird: drei gesetzte Teile, einige Striche, Wörter ohne Leerraum. */
export function cleanParts(parts: Part[] | undefined): Part[] {
  let teile = 0, striche = 0;
  const out: Part[] = [];
  for (const p of parts ?? []) {
    const c = typeof p.c === "number" && p.c > 0 && p.c < INK_COUNT ? Math.floor(p.c) : undefined;
    if (p.kind === "strich") {
      const points = thinStroke(p.points);
      if (points.length < 2 || striche >= STROKES_PER_SLIDE) continue;
      striche++;
      out.push(c ? { ...p, points, c } : { kind: "strich", at: p.at, points });
      continue;
    }
    // Ein leeres Wort zählt nicht zu den dreien.
    const q = p.kind === "wort" ? { ...p, text: clampWord(p.text).trim() } : { ...p };
    if ((q.kind === "wort" && !q.text) || teile >= PARTS_PER_SLIDE) continue;
    teile++;
    if (c) q.c = c;
    else delete q.c;
    out.push(q);
  }
  return out;
}

/** Ein Wort: eine Zeile, höchstens 24 Zeichen. */
export function clampWord(text: string): string {
  return text.replace(/\s+/g, " ").slice(0, WORD_MAX);
}

/** Der Satz zum Bild: eine Zeile. */
export function clampCaption(text: string): string {
  return text.replace(/\s+/g, " ").slice(0, CAPTION_MAX);
}

/** Reihenfolge, in der die Teile kommen: Kreis, Linie, Striche, Wort. */
export const PART_ORDER: Part["kind"][] = ["kreis", "linie", "strich", "wort"];

/**
 * Wie weit ist ein Teil da, `elapsed` Sekunden nachdem das Bild kam (Foto) oder das Video seine Stelle erreichte?
 * Gezogenes zieht sich in 0,3 Sekunden, Gesetztes steht in 0,1 da. Mehrere kommen nacheinander.
 * Gibt je Teil 0 bis 1 zurück.
 */
export function partProgress(parts: Part[], elapsed: (p: Part) => number, drawn = 0.3, set = 0.1): number[] {
  const order = [...parts].sort((a, b) => PART_ORDER.indexOf(a.kind) - PART_ORDER.indexOf(b.kind) || a.at - b.at);
  const startOf = new Map<Part, number>();
  let free = -Infinity;
  for (const p of order) {
    // Ein Teil beginnt an seiner Stelle, aber nie, bevor das vorherige fertig ist.
    const begin = Math.max(p.at, free);
    startOf.set(p, begin - p.at);
    free = begin + (p.kind === "wort" ? set : drawn);
  }
  return parts.map((p) => {
    const len = p.kind === "wort" ? set : drawn;
    return Math.max(0, Math.min(1, (elapsed(p) - (startOf.get(p) ?? 0)) / len));
  });
}

// ---------- Einladen in eigenen Worten ----------

export interface WhenGuess {
  /** Tage ab heute, oder null, wenn kein Tag im Satz steht */
  dayOffset: number | null;
  /** Minuten ab Mitternacht, oder null */
  minutes: number | null;
  /** Ende, Minuten ab Mitternacht, oder null */
  endMinutes: number | null;
}

export interface InviteGuess extends WhenGuess {
  title: string;
  place: string;
  /** Wie viele mitkönnen, wenn es im Satz steht: «4 Plätze», «zwei Mitspieler», «zu viert» */
  seats: number | null;
}

/** Mit so vielen kann man höchstens einladen (ohne sich selbst). */
export const SEATS_MAX = 11;

const DAYS_LONG = ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"];
const DAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const MONTH_STEMS = ["jan", "feb", "mär", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "dez"];
const LETTER = "a-zäöüß";
/** Steht das Wort für sich im (klein geschriebenen) Text? Umlaute zählen als Buchstaben. */
const hasWord = (low: string, word: string) => new RegExp(`(^|[^${LETTER}])${word}([^${LETTER}]|$)`).test(low);
const FILL = /^(früh|frueh|morgen|morgens|abend|abends|nachmittag|mittag|vormittag|um|ab|gegen|am|an|auf|den|die|der|das|dem|eine|einen|ein|zur|zum|in|im|nach|bei|wir|ich|mit|und|uhr|heute|übermorgen|bis|etwa|zurück)$/i;
const isDayWord = (w: string) => DAYS_LONG.some((d) => w.toLowerCase().replace(/s$/, "") === d);

const clock = (h: string | undefined, m: string | undefined): number | null => {
  const hh = Number(h), mm = Number(m ?? 0);
  return h !== undefined && hh <= 23 && mm <= 59 ? hh * 60 + mm : null;
};

/**
 * Liest Tag und Zeit aus einem Stück Text: «Samstag früh 6:42, zurück gegen Mittag» oder «Sa 5. Dez, 06:42 bis etwa 12».
 */
export function parseWhen(text: string, now: Date): WhenGuess {
  let s = text.replace(/\s+/g, " ").trim();
  const low = s.toLowerCase();
  let dayOffset: number | null = null;

  // Ein Datum gewinnt: «5. Dez», «5. Dezember», «5.12.»
  const named = low.match(new RegExp(`(\\d{1,2})\\.\\s*(${MONTH_STEMS.join("|")}|maerz)[${LETTER}]*`));
  const numeric = s.match(/(\d{1,2})\.(\d{1,2})\.(?!\d)/);
  let month = -1, date = 0;
  if (named) {
    date = Number(named[1]);
    month = named[2] === "maerz" ? 2 : MONTH_STEMS.indexOf(named[2]);
  } else if (numeric) {
    date = Number(numeric[1]);
    month = Number(numeric[2]) - 1;
    s = s.replace(numeric[0], " ");
  }
  if (month >= 0 && month <= 11 && date >= 1 && date <= 31) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let target = new Date(now.getFullYear(), month, date);
    if (target.getTime() < today.getTime()) target = new Date(now.getFullYear() + 1, month, date);
    dayOffset = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  } else {
    let wd = DAYS_LONG.findIndex((d) => hasWord(low, `${d}s?`));
    if (wd < 0) wd = DAYS_SHORT.findIndex((d) => new RegExp(`(^|\\s)${d}\\.?(\\s|,|$)`).test(s));
    const today = (now.getDay() + 6) % 7;
    if (wd >= 0) dayOffset = (wd - today + 7) % 7 || 7;
    else if (hasWord(low, "übermorgen")) dayOffset = 2;
    else if (hasWord(low, "heute")) dayOffset = 0;
    else if (hasWord(low, "morgen")) dayOffset = 1;
  }

  // Das Ende zuerst, damit «bis etwa 12» nicht als Beginn gilt.
  let endMinutes: number | null = null;
  const end = s.match(/\b(?:bis|zurück)\s+(?:etwa\s+|gegen\s+|um\s+|ca\.?\s+)*(\d{1,2})(?:[:.](\d{2}))?(?:\s*uhr)?/i);
  if (end) {
    endMinutes = clock(end[1], end[2]);
    s = s.replace(end[0], " ");
  } else if (/(gegen|bis|am)\s+mittag/i.test(s)) endMinutes = 12 * 60;

  let minutes: number | null = null;
  const exact = s.match(/(?:^|[^\d.])(\d{1,2})[:.](\d{2})(?!\d|\.)/);
  const round = s.match(/\b(?:um|ab|gegen)\s+(\d{1,2})\b(?!\.)|(?:^|[^\d.:])(\d{1,2})\s*uhr\b/i);
  if (exact) minutes = clock(exact[1], exact[2]);
  else if (round) minutes = clock(round[1] ?? round[2], undefined);
  if (minutes !== null && endMinutes !== null && endMinutes <= minutes) endMinutes = null;
  return { dayOffset, minutes, endMinutes };
}

/** «Sa 5. Dez, 06:42 bis etwa 12». Leer, solange der Tag fehlt. */
export function whenLine(g: WhenGuess, now: Date): string {
  if (g.dayOffset === null) return "";
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + g.dayOffset);
  if (g.minutes === null) return fmtDay(d);
  const hm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  const end = g.endMinutes === null ? "" : ` bis etwa ${g.endMinutes % 60 === 0 ? g.endMinutes / 60 : hm(g.endMinutes)}`;
  return `${fmtDay(d)}, ${hm(g.minutes)}${end}`;
}

const COUNT_WORDS = ["ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf"];
const GROUP_WORDS = ["zweit", "dritt", "viert", "fünft", "sechst", "siebt", "acht", "neunt", "zehnt", "elft", "zwölft"];
const SEAT_NOUN = "Plätze|Platz|Leute|Personen|Menschen|Mitspielerinnen|Mitspieler|Mitspielende|Gäste|Mitfahrende|Mitfahrer";

/**
 * Wie viele mitkönnen: «4 Plätze», «zwei Mitspieler», «für drei Leute». «Zu viert» heisst: drei können mit.
 * `rest` ist der Text ohne diese Angabe, damit «Plätze» nicht im Titel landet.
 */
export function parseSeats(text: string): { seats: number | null; rest: string } {
  const ok = (n: number) => (Number.isInteger(n) && n >= 1 && n <= SEATS_MAX ? n : null);
  const zahl = text.match(new RegExp(`(?:^|[^\\d${LETTER}])(?:noch\\s+|für\\s+)?(\\d{1,2}|eine?n?|${COUNT_WORDS.slice(1).join("|")})\\s+(?:freie\\s+|weitere\\s+)?(?:${SEAT_NOUN})(?![${LETTER}])`, "i"));
  if (zahl) {
    const wort = zahl[1].toLowerCase(), n = /^\d/.test(wort) ? Number(wort) : wort.startsWith("ein") ? 1 : COUNT_WORDS.indexOf(wort) + 1;
    return { seats: ok(n), rest: text.replace(zahl[0], " ") };
  }
  const gruppe = text.match(new RegExp(`(?:^|[^${LETTER}])zu\\s+(${GROUP_WORDS.join("|")})(?![${LETTER}])`, "i"));
  if (gruppe) return { seats: ok(GROUP_WORDS.indexOf(gruppe[1].toLowerCase()) + 1), rest: text.replace(gruppe[0], " ") };
  return { seats: null, rest: text };
}

/** Die Region zu einem Treffpunkt: was nach dem Komma oder nach «in» steht, sonst die eigene. */
export function regionOf(place: string, own: string): string {
  const komma = place.includes(",") ? place.split(",").pop()!.trim() : "";
  if (komma) return komma;
  const drin = place.match(/\sin\s+([A-ZÄÖÜ][^,]*)$/);
  return drin ? drin[1].trim() : own;
}

/**
 * Liest aus einem Satz, was, wann und wo. Das ist ein Vorschlag: Die Person prüft jede Zeile.
 */
export function guessInvite(sentence: string, now: Date): InviteGuess {
  const ganz = sentence.replace(/-\s*\n\s*/g, "").replace(/\s+/g, " ").trim();
  const when = parseWhen(ganz, now);
  const { seats, rest: s } = parseSeats(ganz);

  // Wo: was nach «bei der», «vor dem», «im» … mit grossem Anfang steht. Ein Wochentag ist kein Ort.
  let place = "";
  // «bei mir in Wiedikon», «bei uns daheim»: Der Ort ist ein Zuhause, die Gegend steht dahinter.
  const daheim = s.match(/(?:^|\s)bei (mir|uns|dir)(?:\s+(?:zu ?hause|daheim))?(?:\s+in\s+([A-ZÄÖÜ][^,.;!?]*))?/i);
  if (daheim) {
    const gegend = (daheim[2] ?? "").replace(/\s+(?:um|ab|gegen|bis)\s+\d.*$/i, "").trim();
    place = `Bei ${daheim[1].toLowerCase()}${gegend ? `, ${gegend}` : ""}`;
  }
  const where = /(?:^|\s)(?:bei der|bei dem|beim|bei|vor dem|vor der|am|an der|im|in der|in)\s+([A-ZÄÖÜ][^,.;!?]*)/g;
  for (let m = place ? null : where.exec(s); m; m = where.exec(s)) {
    const found = m[1].replace(/\s+(?:um|ab|gegen|bis)\s+\d.*$/i, "").trim();
    const head = found.split(" ")[0];
    if (isDayWord(head)) {
      // «am Mittwoch um 19 Uhr in der Werkstatt»: nach dem Tag weitersuchen.
      where.lastIndex = m.index + m[0].indexOf(m[1]) + head.length;
      continue;
    }
    if (found) {
      place = found;
      break;
    }
  }

  // Was: die ersten Hauptwörter des ersten Satzes, ohne Tag, Zeit, Ort und Füllwörter.
  const first = s.split(/[.!?](?:\s|$)/)[0] ?? "";
  const placeWords = new Set(place.split(/[\s,]+/));
  const title = first
    .split(" ")
    .map((w) => w.replace(/[,;:]+$/, ""))
    .filter((w) => w && !FILL.test(w) && !isDayWord(w) && !placeWords.has(w) && !/^\d/.test(w) && /^[A-ZÄÖÜ]/.test(w))
    .slice(0, 3)
    .join(" ");
  return { title, place, seats, ...when };
}
