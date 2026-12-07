// «Wer will auch?»: Jemand hat eine Idee, noch kein Treffen. Sagen zwei weitere «ich auch»,
// macht der Server daraus ein Treffen mit allen dreien (supabase/migrations/…_ideen_einladung.sql).

import type { Id, LineForm, Media } from "../domain/types";
import { ME } from "../domain/types";
import { newId, toServer, type AppContext } from "./actions";
import { beside, mediaFrom, mediaRow, nachgeladen, reason, refresh } from "./sync";

/** So viele, mit der Person, die die Idee hatte, braucht es für ein Treffen. */
export const IDEE_AB = 3;

export interface Idea {
  id: Id;
  /** ME, wenn es meine ist */
  from: Id;
  title: string;
  start: string;
  durationMin: number;
  place: string;
  region: string;
  form: LineForm;
  cover?: Media;
  /** Wer «ich auch» gesagt hat (ME für mich), in der Reihenfolge */
  joined: Id[];
}

export interface IdeenState {
  list: Idea[];
  /** Schon einmal geholt */
  da: boolean;
}

export interface IdeenStore {
  get(): IdeenState;
  subscribe(listener: () => void): () => void;
  refresh(): Promise<void>;
  propose(d: IdeaDraft): Promise<{ ok: true; idea: Idea } | { ok: false; error: string }>;
  /** Ich auch, oder doch nicht. Gibt zurück, ob daraus gerade ein Treffen wurde. */
  toggle(id: Id): Promise<boolean>;
  remove(id: Id): Promise<void>;
}

export interface IdeaDraft {
  title: string;
  start: Date;
  durationMin: number;
  place: string;
  region: string;
  cover: Media;
}

/** Wie viele es noch braucht, bis es stattfindet. */
export const nochFehlen = (i: Idea): number => Math.max(0, IDEE_AB - 1 - i.joined.filter((x) => x !== i.from).length);

const FORMEN: LineForm[] = ["g", "w", "d", "h", "ski"];
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

/** Eine Zeile vom Server in die Sprache der App. Unvollständiges fällt weg. */
export function ideaFrom(raw: Record<string, unknown>, meId: string | null): Idea | null {
  const id = str(raw.id, 60), title = str(raw.titel, 60), start = str(raw.start, 40);
  if (!id || !title || Number.isNaN(Date.parse(start))) return null;
  const wer = (x: unknown): Id => (meId && x === meId ? ME : str(x, 80));
  const form = FORMEN.includes(raw.form as LineForm) ? (raw.form as LineForm) : "g";
  const dauer = typeof raw.duration_min === "number" && raw.duration_min >= 30 ? raw.duration_min : 120;
  return {
    id,
    from: wer(raw.von),
    title,
    start,
    durationMin: dauer,
    place: str(raw.ort, 80),
    region: str(raw.region, 40),
    form,
    cover: mediaFrom(raw.cover),
    joined: Array.isArray(raw.dabei) ? raw.dabei.map(wer).filter(Boolean) : [],
  };
}

const stores = new WeakMap<AppContext, IdeenStore>();

export function ideenOf(app: AppContext): IdeenStore {
  let s = stores.get(app);
  if (!s) {
    s = createIdeen(app);
    stores.set(app, s);
  }
  return s;
}

function createIdeen(app: AppContext): IdeenStore {
  let state: IdeenState = { list: [], da: false };
  const listeners = new Set<() => void>();
  const set = (next: Partial<IdeenState>) => {
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  };
  const meId = () => app.store.getState().account?.id ?? null;
  const tausche = (id: Id, f: (i: Idea) => Idea | null) =>
    set({ list: state.list.map((i) => (i.id === id ? f(i) : i)).filter((i): i is Idea => !!i) });

  const store: IdeenStore = {
    get: () => state,
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async refresh() {
      const r = app.remote;
      if (!r) return;
      try {
        const { list, users } = await r.ideas();
        if (users.length) nachgeladen(app, { users });
        const ich = meId();
        set({ list: list.map((x) => ideaFrom(x, ich)).filter((x): x is Idea => !!x), da: true });
      } catch {
        // Ohne Netz bleibt, was da ist.
      }
    },
    async propose(d) {
      const r = app.remote;
      if (!r || !app.store.getState().account) return { ok: false, error: "Dafür braucht es ein Konto." };
      const title = d.title.trim().slice(0, 60);
      if (!title) return { ok: false, error: "Schreib, was du vorhast." };
      try {
        const idea = await beside(app, async () => {
          const cover = await toServer(app, r, d.cover);
          const item: Idea = { id: newId("i"), from: ME, title, start: d.start.toISOString(), durationMin: Math.max(30, Math.min(1440, d.durationMin)), place: d.place.trim().slice(0, 80), region: d.region.slice(0, 40), form: "g", cover, joined: [] };
          await r.insert("ideen", { id: item.id, titel: item.title, start: item.start, duration_min: item.durationMin, ort: item.place, region: item.region, form: item.form, cover: mediaRow(cover) });
          return item;
        });
        set({ list: [...state.list, idea].sort((a, b) => a.start.localeCompare(b.start)) });
        return { ok: true, idea };
      } catch (e) {
        return { ok: false, error: reason(e) };
      }
    },
    async toggle(id) {
      const r = app.remote, i = state.list.find((x) => x.id === id);
      if (!r || !i || i.from === ME || !app.store.getState().account) return false;
      const dabei = i.joined.includes(ME);
      tausche(id, (x) => ({ ...x, joined: dabei ? x.joined.filter((y) => y !== ME) : [...x.joined, ME] }));
      try {
        if (dabei) await r.remove("ideen_dabei", { idee_id: id });
        else await r.insert("ideen_dabei", { idee_id: id });
      } catch (e) {
        app.notice.say(reason(e));
        await store.refresh();
        return false;
      }
      // Wer als Dritter «ich auch» sagt, macht daraus ein Treffen: Dann steht es in der Woche, die Idee nicht mehr.
      if (!dabei && nochFehlen({ ...i, joined: [...i.joined, ME] }) === 0) {
        await refresh(app);
        await store.refresh();
        return true;
      }
      return false;
    },
    async remove(id) {
      const r = app.remote;
      if (!r) return;
      tausche(id, () => null);
      try {
        await r.remove("ideen", { id });
      } catch (e) {
        app.notice.say(reason(e));
        await store.refresh();
      }
    },
  };
  return store;
}
