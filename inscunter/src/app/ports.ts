// Was die App von der Aussenwelt braucht. Die Umsetzung liegt in `infra/`;
// so hängt `app/` nicht vom Browser-Speicher ab und lässt sich ohne ihn testen.

export interface Persistence {
  /** false, wenn nur im Arbeitsspeicher gespeichert wird */
  readonly durable: boolean;
  load<T>(key: string): Promise<T | undefined>;
  save<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  putBlob(id: string, blob: Blob): Promise<void>;
  getBlob(id: string): Promise<Blob | undefined>;
  deleteBlob(id: string): Promise<void>;
  clear(): Promise<void>;
}

/** Was von einem Passwort gespeichert wird: nie das Passwort selbst. */
export interface PasswordRecord {
  algo: string;
  salt: string;
  hash: string;
  rounds: number;
}

export interface PasswordHasher {
  make(password: string): Promise<PasswordRecord>;
  check(password: string, record: PasswordRecord): Promise<boolean>;
}

// ---------- Der gemeinsame Server ----------
// Ohne ihn (kein Server eingerichtet) lebt alles auf dem Gerät, wie im Prototyp.

export type RemoteCode =
  | "netz" // keine Verbindung
  | "falsch" // E-Mail-Adresse und Passwort passen nicht
  | "schon" // diese E-Mail-Adresse hat schon ein Konto
  | "vergeben" // der Benutzername ist vergeben
  | "schwach" // das Passwort ist dem Server zu schwach
  | "bestaetigen" // die E-Mail-Adresse ist noch nicht bestätigt
  | "voll" // kein Platz mehr frei
  | "vorbei" // das Treffen ist vorbei oder weg
  | "zu_viel" // zu viel in kurzer Zeit
  | "alter" // das Treffen ist für eine andere Altersgruppe
  | "gross" // die Datei ist zu gross
  | "format" // diese Art Datei nimmt der Speicher nicht
  | "unbekannt";

export class RemoteError extends Error {
  constructor(
    public code: RemoteCode,
    message?: string,
  ) {
    super(message ?? code);
  }
}

export interface RemoteUser {
  id: string;
  email: string;
  /** Der Name aus einem fremden Konto (Google, Apple), wenn es einen gibt */
  name?: string;
}

/** Was welt() liefert: alles, was alle sehen, und unter `mine` das Eigene. Felder wie in der Datenbank. */
export interface Snapshot {
  now: string;
  me: string | null;
  users: Record<string, unknown>[];
  reels: Record<string, unknown>[];
  stories: Record<string, unknown>[];
  meetups: Record<string, unknown>[];
  comments: Record<string, unknown>[];
  mine: {
    profile: Record<string, unknown> | null;
    likes: string[];
    saves: string[];
    saved_meetups: string[];
    follows: string[];
    admin: boolean;
    alter?: string | null;
  } | null;
}

/** Eine Nachricht, auf dem Gerät entschlüsselt. `text` ist null, wenn sie sich hier nicht öffnen lässt. */
export interface ChatMessage {
  id: string;
  from: string;
  text: string | null;
  at: string;
}

/** Ein Gespräch: die Runde eines Treffens («t:<Treffen>») oder zu zweit («d:<Mensch>»). */
export interface Conversation {
  key: string;
  kind: "treffen" | "direkt";
  meetupId?: string;
  partner?: string;
  title?: string;
  start?: string;
  last?: ChatMessage;
  unread: number;
}

/** bereit: Der Chat-Schlüssel ist auf dem Gerät. neu_anmelden: Er liegt verschlüsselt auf dem Server, dafür braucht es das Passwort. */
export type ChatStatus = "bereit" | "neu_anmelden";

export type Table = "profiles" | "reels" | "stories" | "comments" | "meetups" | "attendance" | "likes" | "saves" | "follows" | "ideen" | "ideen_dabei" | "album" | "bestaetigt" | "sperren" | "meldungen" | "rufe_abos" | "alter_angabe";

/** Rufe aufs Telefon (Web Push). «homescreen»: Auf dem iPhone geht es erst, wenn die App auf dem Home-Bildschirm liegt. */
export type RufeLage = "an" | "aus" | "abgelehnt" | "homescreen" | "geht-nicht";
export interface RufeAbo {
  endpoint: string;
  p256dh: string;
  auth: string;
}
export interface Rufe {
  lage(): Promise<RufeLage>;
  /** Fragt um Erlaubnis und meldet das Gerät beim Push-Dienst an. Muss direkt aus einem Tippen kommen. */
  anmelden(): Promise<RufeAbo>;
  /** Meldet das Gerät ab und sagt, unter welcher Adresse es angemeldet war. */
  abmelden(): Promise<string | undefined>;
}
export type Provider = "google" | "apple";

export interface Remote {
  /** Welche fremden Konten der Server annimmt. Was hier nicht steht, zeigt die App nicht. */
  providers(): Promise<Record<Provider, boolean>>;
  /** Wer angemeldet ist; null, wenn niemand. Wirft `netz`, wenn es sich gerade nicht klären lässt. */
  user(): Promise<RemoteUser | null>;
  onUser(listener: (user: RemoteUser | null) => void): () => void;
  /** Gibt null zurück, wenn zuerst die E-Mail-Adresse bestätigt werden muss. */
  signUp(email: string, password: string): Promise<RemoteUser | null>;
  signIn(email: string, password: string): Promise<RemoteUser>;
  /** Führt zum fremden Konto und danach zurück in die App. */
  oauth(provider: Provider): Promise<void>;
  signOut(): Promise<void>;
  /** Löscht das Konto mit allem Eigenen, auch die hochgeladenen Dateien. */
  deleteAccount(): Promise<void>;
  usernameFree(name: string): Promise<boolean>;
  world(): Promise<Snapshot>;
  /** Ein Mensch mit seinen Beiträgen und Treffen, auch wenn er im Stand nicht vorkommt. */
  profile(id: string): Promise<Partial<Snapshot>>;
  /** Die nächsten Beiträge vor einem Zeitpunkt: Der Feed ist endlos. */
  moreReels(before: string): Promise<Partial<Snapshot>>;
  /** Leute auf dem ganzen Server, mit ihrem neuesten Beitrag. */
  searchPeople(q: string): Promise<Partial<Snapshot>>;
  /** Kommende Ideen («Wer will auch?»), Felder wie in der Datenbank, mit den Menschen dazu. */
  ideas(): Promise<{ list: Record<string, unknown>[]; users: Record<string, unknown>[] }>;
  /** Ein Treffen über einen Einladungslink, auch für einen Gast (dann ohne genauen Ort). */
  meetup(id: string, schluessel?: string): Promise<Partial<Snapshot>>;
  /** «Nur deine Leute»: ohne Konto mit dem Vornamen zusagen. Der Schlüssel bleibt auf dem Gerät. */
  zusagenMitLink(id: string, vorname: string): Promise<{ schluessel: string; name: string }>;
  absagenMitLink(id: string, schluessel: string): Promise<boolean>;
  /** Das Album eines Treffens. `open`: Alle mit Konto sehen es schon. `inside`: Ich war dabei und darf dazulegen. */
  album(id: string): Promise<{ list: Record<string, unknown>[]; open: boolean; inside: boolean; count: number; users: Record<string, unknown>[] }>;
  /** Vertrauen: wie viele bestätigt haben, dass jemand dabei war, und ob ich diesen Menschen gesperrt habe. */
  trust(id: string): Promise<{ confirmed: number; blocked: boolean }>;
  /** Wen ich bei einem Treffen als «war dabei» bestätigt habe. */
  confirmed(meetupId: string): Promise<string[]>;
  /** Holt oder erzeugt den eigenen Chat-Schlüssel. */
  chatReady(): Promise<ChatStatus>;
  conversations(): Promise<{ list: Conversation[]; users: Record<string, unknown>[] }>;
  /** Die letzten fünfzig Nachrichten (vor `before`), älteste zuerst. `allowed`: Ich darf hier schreiben. */
  messages(key: string, before?: string): Promise<{ list: ChatMessage[]; allowed: boolean; users: Record<string, unknown>[] }>;
  /** Verschlüsselt auf dem Gerät und schickt. */
  sendMessage(key: string, text: string): Promise<ChatMessage>;
  markRead(key: string): Promise<void>;
  /** Meldet sich, wenn eine Nachricht ankommt, die ich lesen darf. Gibt das Abmelden zurück. */
  onMessage(listener: () => void): () => void;
  /** Lädt eine Datei in den eigenen Ordner und gibt ihren Ort zurück. */
  upload(blob: Blob, ext: string): Promise<string>;
  dropFiles(paths: string[]): Promise<void>;
  /** Die Adresse einer Datei im gemeinsamen Speicher */
  mediaUrl(path: string): string;
  insert(table: Table, row: Record<string, unknown>): Promise<void>;
  /** Ändert das eigene Profil. */
  updateProfile(row: Record<string, unknown>): Promise<void>;
  /** Entfernt eigene Zeilen, auf die alle Angaben passen. Mit `fremd` auch die von anderen: Das erlaubt der Server nur, wer aufräumen darf. */
  remove(table: Table, match: Record<string, string>, fremd?: boolean): Promise<void>;
}
