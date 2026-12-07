// Nachrichten: die Runde eines Treffens und zu zweit. Verschlüsselt wird auf dem Gerät (infra/krypto.ts);
// hier stehen nur Klartext und Abläufe. Was gezeigt wird, kommt vom Server, nichts davon bleibt auf dem Gerät.

import type { AppContext } from "./actions";
import type { ChatMessage, ChatStatus, Conversation } from "./ports";
import { RemoteError } from "./ports";
import { nachgeladen, reason } from "./sync";

export interface Offen {
  key: string;
  list: ChatMessage[];
  allowed: boolean;
  /** Noch nichts geladen */
  laedt: boolean;
  /** Ältere gibt es keine mehr */
  alles: boolean;
}

export interface ChatState {
  status: ChatStatus | "aus" | "laedt";
  list: Conversation[];
  unread: number;
  offen: Offen | null;
  /** Unterwegs: so lange grau, dann gesendet oder mit einem Satz zurück */
  unterwegs: ChatMessage[];
}

const LEER: ChatState = { status: "aus", list: [], unread: 0, offen: null, unterwegs: [] };

export interface ChatStore {
  get(): ChatState;
  subscribe(listener: () => void): () => void;
  /** Schlüssel prüfen und die Gespräche holen */
  start(): Promise<void>;
  refresh(): Promise<void>;
  open(key: string): Promise<void>;
  older(): Promise<void>;
  close(): void;
  send(text: string): Promise<boolean>;
}

const stores = new WeakMap<AppContext, ChatStore>();

/** Der eine Nachrichten-Stand dieser App. */
export function chatOf(app: AppContext): ChatStore {
  let s = stores.get(app);
  if (!s) {
    s = createChat(app);
    stores.set(app, s);
  }
  return s;
}

export const MAX_TEXT = 1000;

function createChat(app: AppContext): ChatStore {
  let state = LEER;
  const listeners = new Set<() => void>();
  const set = (next: Partial<ChatState>) => {
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  };
  let abmelden: (() => void) | null = null;
  let takt: ReturnType<typeof setInterval> | null = null;
  let spaeter: ReturnType<typeof setTimeout> | null = null;

  const menschen = (users: Record<string, unknown>[]) => {
    if (users.length) nachgeladen(app, { users });
  };

  const refresh = async () => {
    const r = app.remote;
    if (!r || !app.store.getState().account || state.status !== "bereit") return;
    try {
      const { list, users } = await r.conversations();
      menschen(users);
      set({ list, unread: list.reduce((n, g) => n + g.unread, 0) });
    } catch {
      // Ohne Netz bleibt die Liste, wie sie war.
    }
  };

  const ladeOffen = async (key: string) => {
    const r = app.remote;
    if (!r) return;
    try {
      const { list, allowed, users } = await r.messages(key);
      menschen(users);
      if (state.offen?.key !== key) return;
      // Nachrichten, die gerade erst angekommen sind, bleiben, auch wenn der Server sie noch nicht kennt.
      const ids = new Set(list.map((m) => m.id));
      set({ offen: { ...state.offen, list: [...list, ...state.unterwegs.filter((m) => !ids.has(m.id) && m.text !== null)].sort((a, b) => a.at.localeCompare(b.at)), allowed, laedt: false, alles: state.offen.alles || list.length < 50 } });
    } catch (e) {
      if (state.offen?.key === key) set({ offen: { ...state.offen, laedt: false, allowed: false } });
      if (!(e instanceof RemoteError && e.code === "netz")) app.notice.say(reason(e));
    }
  };

  // Kommt eine Nachricht an, holt die App kurz danach nach: Viele auf einmal ergeben nur einen Abruf.
  const angekommen = () => {
    if (spaeter) clearTimeout(spaeter);
    spaeter = setTimeout(() => {
      void refresh();
      if (state.offen) void ladeOffen(state.offen.key);
    }, 300);
  };

  const store: ChatStore = {
    get: () => state,
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async start() {
      const r = app.remote;
      if (!r || !app.store.getState().account) return set(LEER);
      if (state.status === "laedt") return;
      set({ status: "laedt" });
      try {
        set({ status: await r.chatReady() });
      } catch {
        set({ status: "aus" });
        return;
      }
      if (state.status !== "bereit") return;
      await refresh();
      if (!abmelden) abmelden = r.onMessage(angekommen);
      // Falls die Verbindung für sofort nicht steht: einmal in der halben Minute ohnehin.
      if (!takt) takt = setInterval(() => document.visibilityState === "visible" && angekommen(), 30_000);
    },
    refresh,
    async open(key) {
      set({ offen: { key, list: [], allowed: true, laedt: true, alles: false } });
      if (state.status !== "bereit") await store.start();
      await ladeOffen(key);
      void refresh();
    },
    async older() {
      const r = app.remote, o = state.offen;
      if (!r || !o || o.alles || o.list.length === 0) return;
      try {
        const { list, users } = await r.messages(o.key, o.list[0].at);
        menschen(users);
        if (state.offen?.key !== o.key) return;
        set({ offen: { ...state.offen, list: [...list, ...state.offen.list], alles: list.length < 50 } });
      } catch {
        // Dann eben später.
      }
    },
    close() {
      if (state.offen && app.remote) void app.remote.markRead(state.offen.key).catch(() => undefined);
      set({ offen: null });
      void refresh();
    },
    async send(text) {
      const r = app.remote, o = state.offen, t = text.trim().slice(0, MAX_TEXT);
      const me = app.store.getState().account?.id;
      if (!r || !o || !t || !me) return false;
      const vorlaeufig: ChatMessage = { id: `wartet-${Date.now()}`, from: me, text: t, at: new Date().toISOString() };
      set({ unterwegs: [...state.unterwegs, vorlaeufig], offen: { ...o, list: [...o.list, vorlaeufig] } });
      try {
        const m = await r.sendMessage(o.key, t);
        const ohne = (l: ChatMessage[]) => l.filter((x) => x.id !== vorlaeufig.id);
        set({ unterwegs: [...ohne(state.unterwegs), m], offen: state.offen?.key === o.key ? { ...state.offen, list: [...ohne(state.offen.list), m] } : state.offen });
        void refresh();
        return true;
      } catch (e) {
        set({ unterwegs: state.unterwegs.filter((x) => x.id !== vorlaeufig.id), offen: state.offen ? { ...state.offen, list: state.offen.list.filter((x) => x.id !== vorlaeufig.id) } : null });
        app.notice.say(reason(e));
        return false;
      }
    },
  };
  // Abmelden: Alles Gelesene vergessen.
  app.store.subscribe(() => {
    if (!app.store.getState().account && state !== LEER) {
      abmelden?.();
      abmelden = null;
      if (takt) clearInterval(takt);
      takt = null;
      set(LEER);
    }
  });
  return store;
}
