// Das Album eines Treffens: Alle, die dabei waren, legen Fotos und Videos dazu.
// 24 Stunden nach dem Ende sehen es alle mit Konto; davor nur die Runde (Regeln im Server, …_runden.sql).

import type { Id, Media } from "../domain/types";
import { ME } from "../domain/types";
import { newId, toServer, type AppContext } from "./actions";
import { beside, mediaFrom, mediaRow, nachgeladen, reason } from "./sync";

/** So viel legt eine Person höchstens in ein Album (wie der Server). */
export const ALBUM_MAX = 200;

export interface AlbumItem {
  id: Id;
  /** ME für mich */
  from: Id;
  media: Media;
  at: string;
}

export interface AlbumState {
  meetupId: Id | null;
  list: AlbumItem[];
  /** Alle mit Konto sehen es schon */
  open: boolean;
  /** Ich war dabei: Ich sehe es und darf dazulegen */
  inside: boolean;
  /** So viele liegen drin, auch wenn ich sie noch nicht sehen darf */
  count: number;
  laedt: boolean;
  /** Beim Hochladen: wie viele von wie vielen */
  hoch: { fertig: number; von: number } | null;
}

const LEER: AlbumState = { meetupId: null, list: [], open: false, inside: false, count: 0, laedt: false, hoch: null };

export interface AlbumStore {
  get(): AlbumState;
  subscribe(listener: () => void): () => void;
  load(meetupId: Id): Promise<void>;
  add(slides: Media[]): Promise<void>;
  remove(itemId: Id): Promise<void>;
}

const stores = new WeakMap<AppContext, AlbumStore>();

export function albumOf(app: AppContext): AlbumStore {
  let s = stores.get(app);
  if (!s) {
    s = createAlbum(app);
    stores.set(app, s);
  }
  return s;
}

function createAlbum(app: AppContext): AlbumStore {
  let state = LEER;
  const listeners = new Set<() => void>();
  const set = (next: Partial<AlbumState>) => {
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  };
  const meId = () => app.store.getState().account?.id ?? null;

  const store: AlbumStore = {
    get: () => state,
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async load(meetupId) {
      const r = app.remote;
      if (!r || !app.store.getState().account) return set({ ...LEER, meetupId });
      if (state.meetupId !== meetupId) set({ ...LEER, meetupId, laedt: true });
      try {
        const a = await r.album(meetupId);
        if (a.users.length) nachgeladen(app, { users: a.users });
        const ich = meId();
        const list: AlbumItem[] = [];
        for (const x of a.list) {
          const media = mediaFrom(x.medium);
          if (!media || typeof x.id !== "string") continue;
          list.push({ id: x.id, from: x.von === ich ? ME : String(x.von ?? ""), media, at: String(x.at ?? "") });
        }
        if (state.meetupId === meetupId) set({ list, open: a.open, inside: a.inside, count: a.count, laedt: false });
      } catch (e) {
        if (state.meetupId === meetupId) set({ laedt: false });
        app.notice.say(reason(e));
      }
    },
    async add(slides) {
      const r = app.remote, mid = state.meetupId;
      if (!r || !mid || !state.inside || slides.length === 0) return;
      let fertig = 0;
      set({ hoch: { fertig, von: slides.length } });
      try {
        await beside(app, async () => {
          for (const m of slides) {
            const oben = await toServer(app, r, m);
            const item: AlbumItem = { id: newId("a"), from: ME, media: oben, at: new Date().toISOString() };
            await r.insert("album", { id: item.id, meetup_id: mid, medium: mediaRow(oben) });
            fertig++;
            if (state.meetupId === mid) set({ list: [...state.list, item], count: state.count + 1, hoch: { fertig, von: slides.length } });
          }
        });
      } catch (e) {
        app.notice.say(fertig > 0 ? `${fertig} von ${slides.length} sind drin. ${reason(e)}` : reason(e));
      } finally {
        set({ hoch: null });
      }
    },
    async remove(itemId) {
      const r = app.remote, item = state.list.find((x) => x.id === itemId);
      if (!r || !item || item.from !== ME) return;
      set({ list: state.list.filter((x) => x.id !== itemId), count: Math.max(0, state.count - 1) });
      try {
        await r.remove("album", { id: itemId });
        const uid = meId();
        const eigene = [item.media.path, item.media.posterPath].filter((p): p is string => !!p && !!uid && p.startsWith(`${uid}/`));
        void r.dropFiles(eigene).catch(() => undefined);
      } catch (e) {
        app.notice.say(reason(e));
        if (state.meetupId) await store.load(state.meetupId);
      }
    },
  };
  return store;
}
