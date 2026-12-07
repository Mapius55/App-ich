// Der gemeinsame Server: Supabase (Anmeldung, Datenbank, Speicher für Fotos und Videos).
// Die Adresse und der öffentliche Schlüssel stehen im Build. Der Schlüssel darf jeder sehen:
// Was er erlaubt, regelt die Datenbank selbst (siehe supabase/migrations).

import { createClient, type Session } from "@supabase/supabase-js";
import { RemoteError, type ChatMessage, type ChatStatus, type Conversation, type Provider, type Remote, type RemoteCode, type RemoteUser, type Snapshot, type Table } from "../app/ports";
import { ableiten, ausschliessen, bindung, einschliessen, entschluesseln, neuesPaar, verschluesseln, type Paar } from "./krypto";

const BUCKET = "medien";
/** Die Art einer Datei nach ihrer Endung: Browser nennen dieselbe Datei verschieden («audio/mp3», «audio/x-m4a»), der Speicher nimmt nur diese. */
const ART: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
  mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", weba: "audio/webm",
};
/** Wem eine Zeile gehört: Entfernt wird nur mit dieser Angabe, auch wenn der Server mehr erlauben würde. */
const OWNER: Record<Table, string> = { profiles: "id", reels: "author", stories: "author", comments: "author", meetups: "host", attendance: "user_id", likes: "user_id", saves: "user_id", follows: "follower", ideen: "von", ideen_dabei: "user_id", album: "von", bestaetigt: "von", sperren: "wer", meldungen: "von", rufe_abos: "user_id", alter_angabe: "user_id" };
/** Hier ist «gibt es schon» kein Fehler: Das Herz ist dann einfach schon da. */
const DOPPELT_OK = new Set<Table>(["likes", "saves", "follows", "attendance", "ideen_dabei", "bestaetigt", "sperren", "meldungen", "rufe_abos", "alter_angabe"]);
/** Was die Datenbank in ihren eigenen Worten meldet (siehe die Auslöser in der Migration). */
const MELDUNG: Record<string, RemoteCode> = { voll: "voll", vorbei: "vorbei", weg: "vorbei", zu_viel: "zu_viel", zeit: "vorbei", alter_passt_nicht: "alter" };
/** Wo das Gerät den eigenen Chat-Schlüssel aufbewahrt, neben der Anmeldung selbst. */
const CHAT_KEY = (uid: string) => `inscunter.chat.${uid}`;
const lokal = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string | null) {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      // Ohne Speicher gilt der Schlüssel nur bis zum Neuladen.
    }
  },
};

interface Fehler {
  message?: string;
  code?: string;
  status?: number;
  statusCode?: string | number;
  name?: string;
}

const istNetz = (e: Fehler): boolean => e.name === "AuthRetryableFetchError" || e.status === 0 || /failed to fetch|networkerror|load failed|fetch failed|network request failed/i.test(e.message ?? "");

function vonAuth(e: Fehler): RemoteError {
  if (istNetz(e)) return new RemoteError("netz");
  const code = e.code ?? "", text = (e.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || text.includes("invalid login")) return new RemoteError("falsch");
  if (code === "user_already_exists" || code === "email_exists" || text.includes("already registered")) return new RemoteError("schon");
  if (code === "weak_password" || text.includes("password should")) return new RemoteError("schwach");
  if (code === "email_not_confirmed" || text.includes("not confirmed")) return new RemoteError("bestaetigen");
  if (e.status === 429 || code.startsWith("over_")) return new RemoteError("zu_viel");
  return new RemoteError("unbekannt", e.message);
}

function vonDaten(e: Fehler, table?: Table): RemoteError {
  if (istNetz(e)) return new RemoteError("netz");
  if (e.code === "23505") return new RemoteError(table === "profiles" ? "vergeben" : "unbekannt", e.message);
  const eigen = MELDUNG[e.message ?? ""];
  if (eigen) return new RemoteError(eigen);
  return new RemoteError("unbekannt", e.message);
}

function vonSpeicher(e: Fehler): RemoteError {
  if (istNetz(e)) return new RemoteError("netz");
  const text = (e.message ?? "").toLowerCase(), status = Number(e.statusCode ?? e.status ?? 0);
  if (status === 413 || text.includes("maximum allowed size") || text.includes("too large")) return new RemoteError("gross");
  if (status === 415 || text.includes("mime type")) return new RemoteError("format");
  return new RemoteError("unbekannt", e.message);
}

type Teil = Pick<Snapshot, "users" | "reels" | "stories" | "meetups" | "comments">;
const FELDER = ["users", "reels", "stories", "meetups", "comments"] as const;
/** Was welt() wirklich schickt: den gemeinsamen Teil (null: unverändert seit `basis_at`) und das Eigene. */
export interface WeltAntwort {
  now: string;
  me: string | null;
  mine: Snapshot["mine"];
  basis_at: string;
  basis: Partial<Teil> | null;
  eigen: Partial<Teil> | null;
}
export interface Basis {
  at: string;
  me: string | null;
  teil: Teil;
}

/**
 * Setzt den Stand aus gemeinsamem Teil und Eigenem zusammen. Den gemeinsamen Teil schickt der Server nur, wenn er neu ist;
 * sonst gilt der vom letzten Mal. Gibt null zurück, wenn der fehlt (dann ohne `stand` noch einmal fragen).
 */
export function zusammensetzen(a: WeltAntwort, vorher: Basis | null): { snap: Snapshot; basis: Basis } | null {
  const liste = (t: Partial<Teil> | null | undefined, f: (typeof FELDER)[number]) => (Array.isArray(t?.[f]) ? t[f] : []);
  let basis: Basis;
  if (a.basis) basis = { at: a.basis_at, me: a.me, teil: { users: liste(a.basis, "users"), reels: liste(a.basis, "reels"), stories: liste(a.basis, "stories"), meetups: liste(a.basis, "meetups"), comments: liste(a.basis, "comments") } };
  else if (vorher && vorher.at === a.basis_at && vorher.me === a.me) basis = vorher;
  else return null;
  const snap: Snapshot = { now: a.now, me: a.me, mine: a.mine ?? null, users: [], reels: [], stories: [], meetups: [], comments: [] };
  for (const f of FELDER) snap[f] = [...basis.teil[f], ...liste(a.eigen, f)];
  return { snap, basis };
}

const person = (s: Session | null): RemoteUser | null => {
  const u = s?.user;
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
  const name = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : undefined;
  return { id: u.id, email: u.email ?? "", name };
};

const zufall = (): string => {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/**
 * @param url Adresse des Supabase-Projekts
 * @param key der öffentliche Schlüssel
 * @param home wohin Google oder Apple nach der Anmeldung zurückführen: die Adresse der App
 */
export function createRemote(url: string, key: string, home: string): Remote {
  const base = url.replace(/\/+$/, "");
  const sb = createClient(base, key, { auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  let basis: Basis | null = null;
  // Nur zwischen Anmelden und dem Einrichten des Chat-Schlüssels: Er öffnet das Backup. Nie gespeichert.
  let tresor: Uint8Array | null = null;
  let paar: Paar | null = null;
  const meinPaar = (): Paar | null => {
    if (!uid) return null;
    if (paar) return paar;
    try {
      const p = JSON.parse(lokal.get(CHAT_KEY(uid)) ?? "null") as Paar | null;
      if (p && typeof p.pk === "string" && typeof p.sk === "string") paar = p;
    } catch {
      paar = null;
    }
    return paar;
  };
  /** Woran eine Nachricht gebunden ist. Zu zweit sehen beide dasselbe Gespräch, nur von der anderen Seite. */
  const gespraech = (key: string): string => {
    if (!key.startsWith("d:")) return key;
    return "d:" + [ich(), key.slice(2)].sort().join("+");
  };
  const oeffnen = async (key: string, roh: Record<string, unknown>): Promise<ChatMessage> => {
    const p = meinPaar();
    const id = String(roh.id ?? "");
    return {
      id,
      from: String(roh.von ?? ""),
      at: String(roh.at ?? ""),
      text: p ? await entschluesseln(roh.inhalt, ich(), p.sk, bindung(gespraech(key), id)) : null,
    };
  };
  let uid: string | null = null;
  const listeners = new Set<(u: RemoteUser | null) => void>();
  sb.auth.onAuthStateChange((event, session) => {
    uid = session?.user.id ?? null;
    if (event !== "SIGNED_OUT" && event !== "SIGNED_IN") return;
    // Nicht im Rückruf selbst weiterarbeiten: Die Anmeldung hält dabei eine Sperre.
    const u = person(session);
    setTimeout(() => listeners.forEach((l) => l(u)), 0);
  });
  const ich = (): string => {
    if (!uid) throw new RemoteError("unbekannt", "nicht angemeldet");
    return uid;
  };

  return {
    async providers() {
      const r = await fetch(`${base}/auth/v1/settings`, { headers: { apikey: key } });
      if (!r.ok) throw new RemoteError("unbekannt");
      const ext = ((await r.json()) as { external?: Record<string, unknown> }).external ?? {};
      return { google: ext.google === true, apple: ext.apple === true };
    },
    async user() {
      const { data, error } = await sb.auth.getSession();
      if (error) throw vonAuth(error);
      uid = data.session?.user.id ?? null;
      return person(data.session);
    },
    onUser(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    // Der Server bekommt nie das Passwort selbst, nur was das Gerät daraus ableitet (siehe krypto.ts).
    async signUp(email, password) {
      const a = await ableiten(password, email);
      const { data, error } = await sb.auth.signUp({ email, password: a.anmelden });
      if (error) throw vonAuth(error);
      uid = data.session?.user.id ?? null;
      tresor = a.tresor;
      paar = null;
      return person(data.session);
    },
    async signIn(email, password) {
      const a = await ableiten(password, email);
      const { data, error } = await sb.auth.signInWithPassword({ email, password: a.anmelden });
      if (error) throw vonAuth(error);
      const u = person(data.session);
      if (!u) throw new RemoteError("unbekannt");
      uid = u.id;
      tresor = a.tresor;
      paar = null;
      return u;
    },
    async oauth(provider: Provider) {
      const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: home } });
      if (error) throw vonAuth(error);
    },
    async signOut() {
      // Der Chat-Schlüssel bleibt nicht auf dem Gerät: Mit dem Passwort kommt er beim nächsten Anmelden zurück.
      if (uid) lokal.set(CHAT_KEY(uid), null);
      uid = null;
      tresor = null;
      paar = null;
      await sb.auth.signOut({ scope: "local" });
    },
    async deleteAccount() {
      const { error } = await sb.rpc("konto_loeschen");
      if (error) throw vonDaten(error);
      if (uid) lokal.set(CHAT_KEY(uid), null);
      uid = null;
      tresor = null;
      paar = null;
      await sb.auth.signOut({ scope: "local" }).catch(() => undefined);
    },
    async usernameFree(name) {
      const { data, error } = await sb.rpc("benutzername_frei", { name });
      if (error) throw vonDaten(error);
      return data === true;
    },
    async world() {
      const holen = async (stand: string | null) => {
        const { data, error } = await sb.rpc("welt", { stand });
        if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
        return data as WeltAntwort;
      };
      // Den gemeinsamen Teil nur, wenn er sich seit dem letzten Mal geändert hat. Er gilt nur für dieselbe Anmeldung.
      let r = zusammensetzen(await holen(basis?.at ?? null), basis);
      if (!r) r = zusammensetzen(await holen(null), null);
      if (!r) throw new RemoteError("unbekannt", "welt");
      basis = r.basis;
      return r.snap;
    },
    async moreReels(before) {
      const { data, error } = await sb.rpc("mehr_beitraege", { vor: before });
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      return data as Partial<Snapshot>;
    },
    async profile(id) {
      const { data, error } = await sb.rpc("profil", { wer: id });
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      return data as Partial<Snapshot>;
    },
    async searchPeople(q) {
      const { data, error } = await sb.rpc("leute_suchen", { q });
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      return data as Partial<Snapshot>;
    },
    async ideas() {
      const { data, error } = await sb.rpc("ideen_holen");
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      const d = data as { ideen?: unknown; users?: unknown };
      return { list: Array.isArray(d.ideen) ? d.ideen : [], users: Array.isArray(d.users) ? d.users : [] };
    },
    async meetup(id, schluessel) {
      const { data, error } = await sb.rpc("treffen_holen", schluessel ? { m: id, schluessel } : { m: id });
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      return data as Partial<Snapshot>;
    },
    async zusagenMitLink(id, vorname) {
      const { data, error } = await sb.rpc("zusagen_mit_link", { mid: id, vorname });
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      const d = data as { schluessel?: unknown; name?: unknown };
      if (typeof d.schluessel !== "string") throw vonDaten({});
      return { schluessel: d.schluessel, name: typeof d.name === "string" ? d.name : vorname };
    },
    async absagenMitLink(id, schluessel) {
      const { data, error } = await sb.rpc("absagen_mit_link", { mid: id, schluessel });
      if (error) throw vonDaten(error);
      return data === true;
    },
    async album(id) {
      const { data, error } = await sb.rpc("album_holen", { m: id });
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      const d = data as Record<string, unknown>;
      return { list: Array.isArray(d.album) ? d.album : [], open: d.offen === true, inside: d.drin === true, count: Number(d.zahl) || 0, users: Array.isArray(d.users) ? d.users : [] };
    },
    async trust(id) {
      const [z, g] = await Promise.all([sb.rpc("bestaetigt_zahl", { wer: id }), sb.from("sperren").select("wen").eq("wer", ich()).eq("wen", id)]);
      if (z.error) throw vonDaten(z.error);
      if (g.error) throw vonDaten(g.error);
      return { confirmed: Number(z.data) || 0, blocked: (g.data ?? []).length > 0 };
    },
    async confirmed(meetupId) {
      const { data, error } = await sb.from("bestaetigt").select("fuer").eq("meetup_id", meetupId).eq("von", ich());
      if (error) throw vonDaten(error);
      return (data ?? []).map((r) => String((r as { fuer: unknown }).fuer));
    },
    async chatReady(): Promise<ChatStatus> {
      const me = ich();
      if (meinPaar()) return "bereit";
      const { data, error } = await sb.from("chat_schluessel").select("pk, box").eq("user_id", me).maybeSingle();
      if (error) throw vonDaten(error);
      const zeile = data as { pk: string; box: string | null } | null;
      if (zeile) {
        // Es gibt schon einen Schlüssel: Das Passwort von eben öffnet sein Backup.
        const sk = zeile.box && tresor ? await ausschliessen(zeile.box, tresor) : null;
        if (!sk) return "neu_anmelden";
        paar = { pk: zeile.pk, sk };
      } else {
        // Der erste: auf diesem Gerät erzeugt. Ohne Passwort (Google, Apple) gibt es kein Backup.
        const neu = neuesPaar();
        const box = tresor ? await einschliessen(neu.sk, tresor) : null;
        const { error: e2 } = await sb.from("chat_schluessel").insert({ user_id: me, pk: neu.pk, box });
        if (e2) throw vonDaten(e2);
        paar = neu;
      }
      tresor = null;
      lokal.set(CHAT_KEY(me), JSON.stringify(paar));
      return "bereit";
    },
    async conversations() {
      const { data, error } = await sb.rpc("gespraeche");
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      const d = data as { gespraeche?: Record<string, unknown>[]; users?: Record<string, unknown>[] };
      const list: Conversation[] = [];
      for (const g of d.gespraeche ?? []) {
        const key = String(g.schluessel ?? "");
        if (!/^(t|d):[A-Za-z0-9_~-]{3,80}$/.test(key)) continue;
        list.push({
          key,
          kind: g.art === "direkt" ? "direkt" : "treffen",
          meetupId: typeof g.meetup_id === "string" ? g.meetup_id : undefined,
          partner: typeof g.partner === "string" ? g.partner : undefined,
          title: typeof g.titel === "string" ? g.titel : undefined,
          start: typeof g.start === "string" ? g.start : undefined,
          last: g.letzte && typeof g.letzte === "object" ? await oeffnen(key, g.letzte as Record<string, unknown>) : undefined,
          unread: typeof g.ungelesen === "number" ? g.ungelesen : 0,
        });
      }
      return { list, users: d.users ?? [] };
    },
    async messages(key, before) {
      const { data, error } = await sb.rpc("nachrichten_holen", { schluessel: key, vor: before ?? null });
      if (error || !data || typeof data !== "object") throw vonDaten(error ?? {});
      const d = data as { nachrichten?: Record<string, unknown>[]; darf?: boolean; users?: Record<string, unknown>[] };
      const list = await Promise.all((d.nachrichten ?? []).map((n) => oeffnen(key, n)));
      return { list, allowed: d.darf === true, users: d.users ?? [] };
    },
    async sendMessage(key, text) {
      const me = ich(), p = meinPaar();
      if (!p) throw new RemoteError("unbekannt", "kein Schlüssel");
      const { data, error } = await sb.rpc("schluessel_fuer", { schluessel: key });
      if (error || !Array.isArray(data)) throw vonDaten(error ?? {});
      const an = (data as { an: string; pk: string }[]).filter((x) => typeof x.an === "string" && typeof x.pk === "string");
      // Ich lese mein Eigenes auch später noch: Mein Umschlag ist immer dabei.
      if (!an.some((x) => x.an === me)) an.push({ an: me, pk: p.pk });
      const id = zufall();
      const inhalt = await verschluesseln(text, an, bindung(gespraech(key), id));
      const ziel = key.startsWith("t:") ? { meetup_id: key.slice(2) } : { an: key.slice(2) };
      const { error: e2 } = await sb.from("nachrichten").insert({ id, ...ziel, inhalt });
      if (e2) throw vonDaten(e2);
      return { id, from: me, text, at: new Date().toISOString() };
    },
    async markRead(key) {
      const { error } = await sb.rpc("gelesen_setzen", { schluessel: key });
      if (error) throw vonDaten(error);
    },
    onMessage(listener) {
      const kanal = sb
        .channel(`nachrichten-${zufall()}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "nachrichten" }, () => listener())
        .subscribe();
      return () => void sb.removeChannel(kanal);
    },
    async upload(blob, ext) {
      const path = `${ich()}/${zufall()}.${ext}`;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: ART[ext] ?? (blob.type || undefined), cacheControl: "31536000", upsert: false });
      if (error) throw vonSpeicher(error);
      return path;
    },
    async dropFiles(paths) {
      if (paths.length === 0) return;
      const { error } = await sb.storage.from(BUCKET).remove(paths);
      if (error) throw vonSpeicher(error);
    },
    mediaUrl: (path) => `${base}/storage/v1/object/public/${BUCKET}/${path}`,
    async insert(table, row) {
      const { error } = await sb.from(table).insert(row);
      if (!error || (error.code === "23505" && DOPPELT_OK.has(table))) return;
      throw vonDaten(error, table);
    },
    async updateProfile(row) {
      const { error } = await sb.from("profiles").update(row).eq("id", ich());
      if (error) throw vonDaten(error, "profiles");
    },
    async remove(table, match, fremd) {
      let q = sb.from(table).delete().match(match);
      if (!fremd) q = q.eq(OWNER[table], ich());
      const { error } = await q;
      if (error) throw vonDaten(error, table);
    },
  };
}
