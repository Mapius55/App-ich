// Gerüst der Oberfläche: Zustand und Welt, die Bühne im Mass des Bezugstelefons,
// gezeichnete Flächen (Szene), Tippflächen, das Blatt von unten und die Leiste.

import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from "react";
import type { Id, Media, World } from "../domain/types";
import type { AppContext } from "../app/actions";
import type { UserState } from "../app/state";
import { buildWorld } from "../app/world";
import { AB, HAIR, INK, M, WHITE, blobStore } from "./z";

// ---------- App, Zustand, Welt ----------

const AppCtx = createContext<AppContext | null>(null);

export function AppProvider({ app, children }: { app: AppContext; children: ReactNode }) {
  return <AppCtx.Provider value={app}>{children}</AppCtx.Provider>;
}

export function useApp(): AppContext {
  const app = useContext(AppCtx);
  if (!app) throw new Error("AppProvider fehlt");
  return app;
}

export function useAppState(): UserState {
  const { store } = useApp();
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}

let lastWorld: { seed: World; state: UserState; world: World } | null = null;

export function useWorld(): World {
  const { shared } = useApp();
  // Die Welt der anderen kann sich ändern, während die App offen ist: Der Server meldet Neues.
  const seed = useSyncExternalStore(shared.subscribe, shared.get, shared.get);
  const state = useAppState();
  if (!lastWorld || lastWorld.seed !== seed || lastWorld.state !== state) lastWorld = { seed, state, world: buildWorld(seed, state) };
  return lastWorld.world;
}

/** Die Zeile, wenn etwas nicht geklappt hat. Leer heisst: nichts. Sie geht nach ein paar Sekunden von selbst. */
export function useNotice(): string {
  const { notice } = useApp();
  const text = useSyncExternalStore(notice.subscribe, notice.get, notice.get);
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(() => notice.say(""), 5000);
    return () => clearTimeout(t);
  }, [text, notice]);
  return text;
}

/** Aktuelle Zeit, wird regelmässig aufgefrischt. */
export function useNow(everyMs = 60_000): Date {
  const { clock } = useApp();
  const [now, setNow] = useState(() => clock());
  useEffect(() => {
    const t = setInterval(() => setNow(clock()), everyMs);
    return () => clearInterval(t);
  }, [clock, everyMs]);
  return now;
}

/** Zeichnet neu, sobald eine hochgeladene Datei geladen ist. */
export function useBlobs(): number {
  return useSyncExternalStore(blobStore.subscribe, blobStore.version, blobStore.version);
}

/** «Bewegung reduzieren» am Gerät: Dann blendet alles in 0,2 Sekunden über, nichts wächst oder dreht. */
export function useRuhig(): boolean {
  const [ruhig, setRuhig] = useState(() => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setRuhig(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return ruhig;
}

// ---------- Bühne: 390 Punkt breit, wie das Bezugstelefon ----------

export interface Buehne {
  /** Höhe der Bühne in Punkt. Mindestens 844. */
  H: number;
  /** Was unten verankert ist, rückt um so viel tiefer. */
  dy: number;
  /** Massstab: so viele Pixel ist ein Punkt. */
  k: number;
  /** Auf breiten Fenstern steht die App in einem Telefonrahmen. */
  rahmen: boolean;
}

const BuehneCtx = createContext<Buehne>({ H: M.H, dy: 0, k: 1, rahmen: false });
export const useBuehne = () => useContext(BuehneCtx);

function messen(): Buehne & { links: number; oben: number } {
  const w = window.innerWidth, h = window.innerHeight;
  if (w / M.B <= h / M.H) {
    const k = w / M.B, H = Math.round(h / k);
    return { H, dy: H - M.H, k, rahmen: false, links: 0, oben: 0 };
  }
  const rand = h > 700 ? 14 : 0;
  const k = (h - 2 * rand) / M.H;
  return { H: M.H, dy: 0, k, rahmen: true, links: (w - M.B * k) / 2, oben: rand };
}

export function BuehneRahmen({ children }: { children: ReactNode }) {
  const [b, setB] = useState(messen);
  useEffect(() => {
    let breite = window.innerWidth;
    const on = () => {
      // Die Tastatur verkleinert auf manchen Geräten das Fenster: Dann bleibt die Bühne, wie sie ist.
      const tippt = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
      if (tippt && window.innerWidth === breite) return;
      breite = window.innerWidth;
      setB(messen());
    };
    window.addEventListener("resize", on);
    // Bekommt ein Feld den Zeiger, schiebt mancher Browser die Fläche darunter. Sie gehört an ihren Ort zurück.
    const zurueck = () =>
      requestAnimationFrame(() => {
        for (const el of document.querySelectorAll(".welt, .buehne, .lage, .ansicht, .seite, .blatt-ebene, .blatt")) {
          if (el.scrollTop) el.scrollTop = 0;
          if (el.scrollLeft) el.scrollLeft = 0;
        }
        if (window.scrollY) window.scrollTo(0, 0);
      });
    document.addEventListener("focusin", zurueck);
    document.addEventListener("focusout", zurueck);
    return () => {
      window.removeEventListener("resize", on);
      document.removeEventListener("focusin", zurueck);
      document.removeEventListener("focusout", zurueck);
    };
  }, []);
  const wert = useMemo(() => ({ H: b.H, dy: b.dy, k: b.k, rahmen: b.rahmen }), [b.H, b.dy, b.k, b.rahmen]);
  return (
    <BuehneCtx.Provider value={wert}>
      <div className={b.rahmen ? "welt welt--rahmen" : "welt"}>
        <div className="buehne" style={{ width: M.B, height: b.H, transform: `translate(${b.links}px, ${b.oben}px) scale(${b.k})` }}>
          {children}
          {b.rahmen && <div className="insel" aria-hidden="true" />}
        </div>
      </div>
    </BuehneCtx.Provider>
  );
}

/** Verschiebt ein Blatt über die Tastatur: so viele Punkt verdeckt sie unten. */
export function useTastatur(): number {
  const { k } = useBuehne();
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setInset(Math.max(0, Math.round((window.innerHeight - vv.height - vv.offsetTop) / k)));
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
    };
  }, [k]);
  return inset;
}

// ---------- Wege durch die App ----------

/** Die vier Orte der Leiste, in ihrer Reihenfolge. */
export const ORT = { start: 0, entdecken: 1, treffen: 2, ich: 3 } as const;

export type View =
  | { k: "start" }
  | { k: "story"; authorId: Id }
  | { k: "reel" }
  | { k: "profil"; userId: Id }
  | { k: "woche" }
  | { k: "treffen"; id: Id }
  | { k: "einladen" }
  | { k: "hinkommen"; id: Id }
  | { k: "danach"; id: Id }
  | { k: "ich" }
  | { k: "notiz"; pageId: Id; von?: "buch" | "links" }
  | { k: "schnitt" };

export type Sheet =
  | { k: "kommentare"; reelId: Id }
  | { k: "suche" }
  | { k: "treffensuche" }
  | { k: "anmelden" }
  | { k: "ich" }
  | { k: "nachweise" }
  | { k: "neu" };


/** Was aus den gewählten Bildern wird: ein Beitrag, der bleibt, oder eine Story für 24 Stunden. */
export type ZeigeArt = "beitrag" | "story";

export interface Nav {
  tab: number;
  /** Zu einem der vier Orte. Der Ort, an dem man schon ist, führt an seinen Anfang zurück. `still`: ohne die Frage «Wie war’s?». */
  go(tab: number, still?: boolean): void;
  push(view: View): void;
  /** Zurück. `sofort` ohne Bewegung: wenn der Bildschirm seinen Abgang selbst gezeigt hat. */
  pop(sofort?: boolean): void;
  replace(view: View): void;
  sheet: Sheet | null;
  open(sheet: Sheet): void;
  close(): void;
  /** Führt etwas aus, das ein Konto braucht. Ein Gast sieht zuerst die Anmeldung; danach geschieht es von selbst. */
  tun(action: () => void): void;
  /** Ein Reel im Ort «Entdecken» zeigen. */
  zeigeReel(reelId: Id): void;
  /** Die Stories eines Menschen ansehen, über dem Ort, an dem man ist. */
  zeigeStory(authorId: Id): void;
  /** Ein Treffen gehört zum Ort «Treffen»: dorthin wechseln und es zeigen. `hin` öffnet gleich den Weg dorthin. */
  zeigeTreffen(id: Id, hin?: boolean): void;
  /** Ein Blatt des Notizbuchs aufschlagen. `von` sagt, ob das Buch dabei aufgeht. */
  zeigeNotiz(pageId: Id, von?: "buch"): void;
  /** Fotos und Videos zum Zeigen: Damit beginnt das Bearbeiten. `als` wählt vor, was daraus wird. */
  bearbeite(slides: Media[], als?: ZeigeArt): void;
  entwurf: Media[] | null;
  entwurfAls: ZeigeArt;
}

export const NavCtx = createContext<Nav | null>(null);
export function useNav(): Nav {
  const nav = useContext(NavCtx);
  if (!nav) throw new Error("Nav fehlt");
  return nav;
}

// ---------- Gezeichnete Fläche ----------

/** Eine Zeichnung im Mass der Bühne. Der Inhalt kommt aus dem Zeichenwerkzeug des Hefts. */
export const Szene = memo(function Szene({ html, h, w = M.B, className, style }: { html: string; h: number; w?: number; className?: string; style?: CSSProperties }) {
  return <svg className={className ? `sz ${className}` : "sz"} viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={style} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Rechnet eine Zeichnung nur neu, wenn sich ihre Angaben ändern. */
export function useSzene(make: () => string, deps: unknown[]): string {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(make, deps);
}

// ---------- Tippfläche ----------

interface TippProps {
  /** Mitte der Fläche */
  cx?: number;
  cy?: number;
  /** oder linke obere Ecke */
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  label: string;
  onTap: () => void;
  an?: boolean;
  children?: ReactNode;
  className?: string;
}

/** Eine Tippfläche, mindestens 56 mal 56 Punkt (Regel 4). Sichtbar ist nur, was darunter gezeichnet ist. */
export function Tipp({ cx, cy, x, y, w = M.tipp, h = M.tipp, label, onTap, an, children, className }: TippProps) {
  const left = cx != null ? cx - w / 2 : (x ?? 0);
  const top = cy != null ? cy - h / 2 : (y ?? 0);
  return (
    <button type="button" className={className ? `tipp ${className}` : "tipp"} style={{ left, top, width: w, height: h }} aria-label={label} aria-pressed={an} onClick={onTap}>
      {children}
    </button>
  );
}

// ---------- Blatt von unten ----------

interface BlattProps {
  /** Obere Kante auf dem Bezugstelefon, zum Beispiel 328 */
  top: number;
  /** Wird gerufen, wenn das Blatt unten angekommen ist. */
  onClose: () => void;
  /** Lässt sich nicht wegwischen (Anmeldung). Es schliesst nur, wenn sein Inhalt `zu` ruft. */
  fest?: boolean;
  label: string;
  children: (zu: (danach?: () => void) => void) => ReactNode;
  /** Das Blatt rückt über die Tastatur. */
  mitTastatur?: boolean;
  /** So dunkel wird das Bild dahinter. */
  grund?: number;
}

/** Ein Blatt von unten: oben ein Griff, darüber bleibt das Bild sichtbar. Nach unten wischen schliesst es. */
export function Blatt({ top, onClose, fest, label, children, mitTastatur, grund = 0.38 }: BlattProps) {
  const { H, dy } = useBuehne();
  const ruhig = useRuhig();
  const tastatur = useTastatur();
  const [phase, setPhase] = useState<"rein" | "da" | "raus">("rein");
  const [zug, setZug] = useState(0);
  const start = useRef<number | null>(null);
  const y0 = top + dy;
  const h = H - y0;
  const dauer = ruhig ? M.bewegung.ruhig : M.bewegung.blatt;
  const schluss = useRef(onClose);
  schluss.current = onClose;

  useLayoutEffect(() => {
    const t = requestAnimationFrame(() => setPhase("da"));
    return () => cancelAnimationFrame(t);
  }, []);

  const zu = useCallback(
    (danach?: () => void) => {
      setPhase("raus");
      setTimeout(() => {
        schluss.current();
        danach?.();
      }, dauer * 1000);
    },
    [dauer],
  );

  useEffect(() => {
    if (fest) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") zu();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [zu, fest]);

  const flaeche = useSzene(
    () => AB.flaeche(-4, 0, M.B + 8, h + 60, WHITE, { r: M.radius.blatt, amp: 1, ecke: 0.6, seed: `blatt${top}` }) + AB.strecke(177, 14, 213, 14, { w: 4, c: HAIR, wackel: 0.2 }),
    [h, top],
  );

  const down = (e: RPointerEvent) => {
    if (fest) return;
    start.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent) => {
    if (start.current != null) setZug(Math.max(0, e.clientY - start.current));
  };
  const up = () => {
    if (start.current == null) return;
    start.current = null;
    if (zug > 90) zu();
    setZug(0);
  };

  const versatz = phase === "da" ? zug - (mitTastatur ? Math.min(tastatur, y0 - 40) : 0) : h + 60;
  const stil: CSSProperties = ruhig
    ? { top: y0, height: h, opacity: phase === "da" ? 1 : 0, transform: mitTastatur && tastatur ? `translateY(${-Math.min(tastatur, y0 - 40)}px)` : undefined, transition: `opacity ${dauer}s linear` }
    : { top: y0, height: h, transform: `translateY(${versatz}px)`, transition: zug ? "none" : `transform ${dauer}s cubic-bezier(.2,.8,.2,1)` };

  return (
    <div className="blatt-ebene" role="dialog" aria-modal="true" aria-label={label}>
      <div className="blatt-grund" style={{ background: `rgba(8,16,26,${grund})`, opacity: phase === "da" ? 1 : 0, transition: `opacity ${dauer}s linear` }} onClick={fest ? undefined : () => zu()} />
      <div className="blatt" style={stil}>
        <Szene html={flaeche} h={h + 60} className="blatt-flaeche" />
        <div className="blatt-griff" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {children(zu)}
      </div>
    </div>
  );
}

/** Eine Tippfläche, die aus der App hinausführt: ein echter Verweis, in einem neuen Fenster. */
export function Verweis({ x, y, w, h = M.tipp, href, label }: { x: number; y: number; w: number; h?: number; href: string; label: string }) {
  return <a className="tipp" style={{ left: x, top: y, width: w, height: h }} href={href} target="_blank" rel="noreferrer" aria-label={label} />;
}

/** Ein Feld zum Schreiben an einem festen Ort. Die Form darunter ist gezeichnet. */
export function Feld(p: {
  x: number;
  y: number;
  w: number;
  h?: number;
  wert: string;
  onWert: (v: string) => void;
  label: string;
  leer?: string;
  art?: string;
  max?: number;
  onFertig?: () => void;
  onLos?: () => void;
  zahl?: boolean;
  /** «password» verbirgt, was geschrieben wird. */
  typ?: string;
  /** Was der Browser hier vorschlagen darf: «email», «username», «new-password» … */
  auto?: string;
  /** Welche Tastatur das Telefon zeigt: «email» … */
  tastatur?: "email" | "text";
  fokus?: boolean;
  feldRef?: (el: HTMLInputElement | null) => void;
  stil?: CSSProperties;
}) {
  // Den Zeiger setzt die App selbst, ohne dass der Browser dafür etwas verschiebt (ein Blatt ist beim Erscheinen noch unterwegs).
  const el = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (p.fokus) el.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <input
      ref={(x) => {
        el.current = x;
        p.feldRef?.(x);
      }}
      type={p.typ ?? "text"}
      className={p.art ? `feld ${p.art}` : "feld"}
      style={{ left: p.x, top: p.y, width: p.w, height: p.h ?? 48, ...p.stil }}
      value={p.wert}
      onChange={(e) => p.onWert(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          p.onFertig?.();
        }
      }}
      onBlur={p.onLos}
      placeholder={p.leer}
      aria-label={p.label}
      maxLength={p.max}
      inputMode={p.zahl ? "numeric" : p.tastatur}
      enterKeyHint="done"
      autoComplete={p.auto ?? "off"}
      autoCapitalize={p.auto || p.tastatur ? "none" : undefined}
      autoCorrect="off"
      spellCheck={false}
    />
  );
}

// ---------- Leiste unten ----------

/** Die Masse der Leiste mit vier Orten. */
export const LEISTE = { ...M.leiste, ...M.leiste.vier };

export const ORTE: { zeichen: "haus" | "spiel" | "berg" | "kreis"; name: string }[] = [
  { zeichen: "haus", name: "Start" },
  { zeichen: "spiel", name: "Entdecken" },
  { zeichen: "berg", name: "Treffen" },
  { zeichen: "kreis", name: "Ich" },
];

/** Vier Zeichen, fünf gleiche Lücken. Wo du bist, ist der Strich dicker. Kein Punkt, kein Wort. */
export function Leiste({ dunkel }: { dunkel: boolean }) {
  const { H, dy, rahmen } = useBuehne();
  const nav = useNav();
  const L = LEISTE;
  const html = useSzene(() => {
    const on = dunkel ? WHITE : INK, off = dunkel ? "#C9CED3" : AB.GRAU;
    const grund = dunkel ? "" : `<rect x="0" y="${L.oben + dy}" width="${M.B}" height="${H - L.oben - dy}" fill="#fff"/>` + AB.haar(0, L.oben + dy, M.B);
    return (
      grund +
      ORTE.map((o, i) => AB.ikon(o.zeichen, L.xs[i], L.y + dy, L.feld, { c: i === nav.tab ? on : off, w: i === nav.tab ? M.strich.laut : M.strich.leise })).join("") +
      (rahmen ? AB.heim(on) : "")
    );
  }, [dunkel, nav.tab, H, dy, rahmen]);
  return (
    <nav className="leiste" aria-label="Orte">
      <Szene html={html} h={H} />
      {ORTE.map((o, i) => (
        <Tipp key={o.name} cx={L.xs[i]} y={L.oben + dy} w={L.luecke + L.feld} h={M.sicherUnten - L.oben} label={o.name} an={i === nav.tab} onTap={() => nav.go(i)} />
      ))}
    </nav>
  );
}

/** Der Strich unten am Telefon, wo es keine Leiste gibt. Nur im Rahmen: Auf einem Telefon zeichnet ihn das System. */
export function Heim({ hell }: { hell?: boolean }) {
  const { H, dy, rahmen } = useBuehne();
  const html = useSzene(() => `<g transform="translate(0 ${dy})">${AB.heim(hell ? WHITE : INK)}</g>`, [dy, hell]);
  return rahmen ? <Szene html={html} h={H} className="fest" /> : null;
}
