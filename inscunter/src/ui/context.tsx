// Verbindet die Oberfläche mit Zustand, Welt, Navigation und Hinweisen.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Id, Media, World } from "../domain/types";
import type { AppContext } from "../app/actions";
import type { UserState } from "../app/state";
import { buildWorld } from "../app/world";

// ---------- App, Zustand, Welt ----------

const Ctx = createContext<AppContext | null>(null);

export function AppProvider({ app, children }: { app: AppContext; children: ReactNode }) {
  return <Ctx.Provider value={app}>{children}</Ctx.Provider>;
}

export function useApp(): AppContext {
  const app = useContext(Ctx);
  if (!app) throw new Error("AppProvider fehlt");
  return app;
}

export function useAppState(): UserState {
  const { store } = useApp();
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}

const WORLD_FIELDS: (keyof UserState)[] = [
  "me",
  "reels",
  "meetups",
  "groups",
  "attendance",
  "memberships",
  "liked",
  "following",
  "met",
  "blocked",
  "messages",
];

let lastWorld: { seed: World; state: UserState; world: World } | null = null;

/** Die Welt bleibt dasselbe Objekt, solange sich nichts geändert hat, was sie betrifft. */
export function worldFor(seed: World, state: UserState): World {
  if (lastWorld && lastWorld.seed === seed) {
    const prev = lastWorld.state;
    if (prev === state || WORLD_FIELDS.every((f) => prev[f] === state[f])) {
      lastWorld.state = state;
      return lastWorld.world;
    }
  }
  const world = buildWorld(seed, state);
  lastWorld = { seed, state, world };
  return world;
}

export function useWorld(): World {
  const app = useApp();
  const state = useAppState();
  return worldFor(app.seed, state);
}

/** Aktuelle Zeit, wird regelmässig aufgefrischt (für Countdowns). */
export function useNow(everyMs = 30_000): Date {
  const { clock } = useApp();
  const [now, setNow] = useState(() => clock());
  useEffect(() => {
    const t = setInterval(() => setNow(clock()), everyMs);
    return () => clearInterval(t);
  }, [clock, everyMs]);
  return now;
}

// ---------- Medien ----------

export const MEDIA_BASE = "media/";

const blobUrls = new Map<Id, string>();

/** Adresse einer hochgeladenen Datei. `undefined`, solange sie geladen wird oder wenn sie fehlt. */
export function useBlobUrl(blobId: Id | undefined): string | undefined {
  const { persistence } = useApp();
  const [url, setUrl] = useState<string | undefined>(() => (blobId ? blobUrls.get(blobId) : undefined));
  useEffect(() => {
    if (!blobId) {
      setUrl(undefined);
      return;
    }
    const cached = blobUrls.get(blobId);
    if (cached) {
      setUrl(cached);
      return;
    }
    let alive = true;
    persistence
      .getBlob(blobId)
      .then((blob) => {
        if (!blob) return;
        const u = blobUrls.get(blobId) ?? URL.createObjectURL(blob);
        blobUrls.set(blobId, u);
        if (alive) setUrl(u);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [blobId, persistence]);
  return url;
}

/** Adresse des Bildes oder Videos selbst. */
export function useMediaUrl(media: Media | undefined): string | undefined {
  const blobUrl = useBlobUrl(media?.blob);
  if (!media) return undefined;
  return media.url ? MEDIA_BASE + media.url : blobUrl;
}

/** Adresse des Standbilds; bei Fotos das Foto selbst. */
export function usePosterUrl(media: Media | undefined): string | undefined {
  const main = useMediaUrl(media?.kind === "photo" ? media : undefined);
  const posterBlob = useBlobUrl(media?.kind === "video" ? media.posterBlob : undefined);
  if (!media) return undefined;
  if (media.kind === "photo") return main;
  return media.poster ? MEDIA_BASE + media.poster : posterBlob;
}

// ---------- Navigation ----------

export type Tab = "heute" | "entdecken" | "reels" | "gruppen" | "ich";

export type Route =
  | { name: "meetup"; id: Id }
  | { name: "newMeetup"; groupId?: Id; placeId?: Id }
  | { name: "place"; id: Id }
  | { name: "group"; id: Id }
  | { name: "newGroup" }
  | { name: "user"; id: Id }
  | { name: "messages" }
  | { name: "chat"; id: Id }
  | { name: "compose"; meetupId?: Id; groupId?: Id; placeId?: Id }
  | { name: "editProfile" }
  | { name: "settings" }
  | { name: "rules" }
  | { name: "credits" }
  | { name: "reelList"; ids: Id[]; index: number; title: string };

export interface Nav {
  tab: Tab;
  stack: Route[];
  /** Reel, das der Feed als Nächstes zeigen soll */
  focusReel: Id | null;
  go(tab: Tab): void;
  push(route: Route): void;
  replace(route: Route): void;
  pop(): void;
  showReel(reelId: Id): void;
  clearFocusReel(): void;
}

const NavCtx = createContext<Nav | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<Tab>("heute");
  const [stack, setStack] = useState<Route[]>([]);
  const [focusReel, setFocusReel] = useState<Id | null>(null);

  const nav = useMemo<Nav>(
    () => ({
      tab,
      stack,
      focusReel,
      go(t) {
        setStack([]);
        setTab(t);
      },
      push(route) {
        setStack((s) => [...s, route]);
      },
      replace(route) {
        setStack((s) => [...s.slice(0, -1), route]);
      },
      pop() {
        setStack((s) => s.slice(0, -1));
      },
      showReel(reelId) {
        setFocusReel(reelId);
        setStack([]);
        setTab("reels");
      },
      clearFocusReel() {
        setFocusReel(null);
      },
    }),
    [tab, stack, focusReel],
  );
  return <NavCtx.Provider value={nav}>{children}</NavCtx.Provider>;
}

export function useNav(): Nav {
  const nav = useContext(NavCtx);
  if (!nav) throw new Error("NavProvider fehlt");
  return nav;
}

// ---------- Hinweise (Toasts) ----------

export interface ToastOptions {
  action?: { label: string; run: () => void };
  ms?: number;
}

interface ToastState {
  id: number;
  text: string;
  action?: ToastOptions["action"];
}

const ToastCtx = createContext<(text: string, options?: ToastOptions) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const counter = useRef(0);

  const show = useCallback((text: string, options?: ToastOptions) => {
    if (timer.current) clearTimeout(timer.current);
    counter.current += 1;
    setToast({ id: counter.current, text, action: options?.action });
    timer.current = setTimeout(() => setToast(null), options?.ms ?? (options?.action ? 6000 : 3200));
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toast-zone" role="status" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                className="toast__action"
                onClick={() => {
                  toast.action?.run();
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
