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
import type { Id, Media, Reel, World } from "../domain/types";
import { loadOlderReels } from "../app/sync";
import type { AppContext } from "../app/actions";
import type { UserState } from "../app/state";
import { buildWorld } from "../app/world";
import { AB, GRUND, HAIR, INK, INK3, M, RED, WHITE, blobStore, FLAECHE, setThema } from "./z";
import { besuch } from "./orte";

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
  /** Höhe der Bühne in Punkt: 844 auf dem Bezugstelefon, im niedrigen Fenster weniger (bis 664), auf hohen Telefonen mehr. */
  H: number;
  /** Was unten verankert ist, rückt um so viel tiefer. */
  dy: number;
  /** Massstab: so viele Pixel ist ein Punkt. */
  k: number;
  /** Am Computer steht die App in einem Telefonrahmen. */
  rahmen: boolean;
  /** So viele Punkt oben liegen ausserhalb des Bildschirms: der Streifen für die Uhr, wo das Gerät keinen braucht. */
  kante: number;
}

const BuehneCtx = createContext<Buehne>({ H: M.H, dy: 0, k: 1, rahmen: false, kante: 0 });
export const useBuehne = () => useContext(BuehneCtx);

/** Bis zu dieser Breite ist das Fenster ein Telefon hochkant. */
const SCHMAL = 520;
/** So kurz darf die Bühne werden: Darunter passt nicht mehr jeder Bildschirm. */
export const H_MIN = 664;

/** Was das Gerät oben und unten selbst belegt (Uhr, Kamera, Heim-Strich), in Pixeln. Im Browser meist 0. */
let probe: HTMLDivElement | null = null;
function systemRand(): { oben: number; unten: number } {
  if (typeof document === "undefined") return { oben: 0, unten: 0 };
  if (!probe) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
    document.body.appendChild(probe);
  }
  const st = getComputedStyle(probe);
  return { oben: parseFloat(st.paddingTop) || 0, unten: parseFloat(st.paddingBottom) || 0 };
}

/** Am Computer mit Maus: Dort steht die App als Telefon. Auf Telefon und Tablet ist sie eine App über den ganzen Bildschirm. */
const mitMaus = () => typeof matchMedia === "function" && matchMedia("(pointer: fine)").matches && !matchMedia("(pointer: coarse)").matches;

type Mass = Buehne & { links: number; oben: number; quer: boolean };

function messen(): Mass {
  const w = window.innerWidth, h = window.innerHeight;
  const breit = w > SCHMAL;
  // Am Computer: das Telefon in der Mitte, in voller Schriftgrösse. Ist das Fenster niedrig, wird es kürzer.
  if (breit && mitMaus()) {
    const rand = h > 700 ? 14 : 0, frei = h - 2 * rand;
    const H = frei >= M.H ? M.H : Math.max(H_MIN, Math.round(frei));
    const k = frei / H;
    return { H, dy: H - M.H, k, rahmen: true, kante: 0, links: (w - M.B * k) / 2, oben: rand, quer: false };
  }
  // Ein Telefon quer: Die App wäre ein Bild von 180 Punkt Breite. Lieber sagen, dass sie hochkant gemacht ist.
  if (breit && h < 520) {
    const k = h / M.H;
    return { H: M.H, dy: 0, k, rahmen: false, kante: 0, links: (w - M.B * k) / 2, oben: 0, quer: true };
  }
  // Telefon und Tablet: über den ganzen Bildschirm, ohne Rahmen. Die Bühne ist im Heft für ein Telefon gezeichnet,
  // auf dem oben die Uhr (59 Punkt) und unten der Heim-Strich (34 Punkt) liegen. Belegt das Gerät dort weniger,
  // etwa im Browser mit seinen eigenen Leisten, fallen die leeren Streifen weg: oben bis 14 Punkt über der Rubrik,
  // unten bis knapp unter die Worte der Leiste.
  const k = breit ? Math.min(w / M.B, h / M.H) : w / M.B;
  const sys = systemRand();
  const kante = Math.max(0, Math.round(M.oben - sys.oben / k - 14));
  const boden = Math.max(0, Math.round(M.unten - sys.unten / k - 4));
  const H = Math.round(h / k) + kante + boden;
  if (H >= H_MIN || breit) {
    const Hb = Math.max(H, H_MIN);
    return { H: Hb, dy: Hb - M.H, k, rahmen: false, kante, links: Math.max(0, (w - M.B * k) / 2), oben: -kante * k, quer: false };
  }
  // Sehr kleiner Bildschirm: Erst unter der kleinsten Höhe wird verkleinert.
  const k0 = h / (H_MIN - kante - boden);
  return { H: H_MIN, dy: H_MIN - M.H, k: k0, rahmen: false, kante, links: (w - M.B * k0) / 2, oben: -kante * k0, quer: false };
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
  const wert = useMemo(() => ({ H: b.H, dy: b.dy, k: b.k, rahmen: b.rahmen, kante: b.kante }), [b.H, b.dy, b.k, b.rahmen, b.kante]);
  return (
    <BuehneCtx.Provider value={wert}>
      <div className={b.rahmen ? "welt welt--rahmen" : "welt welt--app"}>
        <div className="buehne" style={{ width: M.B, height: b.H, transform: `translate(${b.links}px, ${b.oben}px) scale(${b.k})` }}>
          {children}
          {b.rahmen && <div className="insel" aria-hidden="true" />}
        </div>
        {/* Am Computer steht die App als Telefon in der Mitte. Daneben steht, was sie ist und wie sie sich hier bedienen lässt. */}
        {b.rahmen && !b.quer && b.links >= 340 && (
          <aside className="neben" style={{ left: Math.max(40, b.links - 348), width: 292 }} aria-label="Über inscunter">
            <p className="neben-name">inscunter</p>
            <p className="neben-satz">Zeigen, was du machst, und Leute für das Nächste finden.</p>
            <p className="neben-klein">Gemacht fürs Telefon. Hier geht es mit Maus und Tasten.</p>
            <dl className="neben-tasten">
              <div>
                <dt>↑ ↓</dt>
                <dd>nächster Einblick</dd>
              </div>
              <div>
                <dt>← →</dt>
                <dd>nächstes Bild</dd>
              </div>
              <div>
                <dt>Esc</dt>
                <dd>zurück, Blatt schliessen</dd>
              </div>
            </dl>
          </aside>
        )}
        {b.quer && (
          <div className="quer-hinweis" role="status">
            <p className="neben-name">Bitte hochkant.</p>
            <p className="neben-satz">inscunter ist für das Telefon in der Hand gemacht. Dreh es, dann geht es weiter.</p>
          </div>
        )}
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
  | { k: "treffen"; id: Id; neu?: boolean }
  | { k: "einladen" }
  | { k: "hinkommen"; id: Id; neu?: boolean }
  | { k: "danach"; id: Id }
  | { k: "ich" }
  | { k: "notiz"; pageId: Id; von?: "buch" | "links" }
  | { k: "schnitt" };

export type Sheet =
  | { k: "kommentare"; reelId: Id }
  | { k: "suche" }
  | { k: "treffensuche" }
  /** Wo du bist: welche Gegend die Woche zuerst zeigt. */
  | { k: "gegend" }
  /** `frei`: Das Blatt lässt sich weglegen, weil das Fenster des Gastes noch läuft. */
  | { k: "anmelden"; frei?: boolean }
  | { k: "ich" }
  | { k: "nachweise" }
  | { k: "neu" }
  /** Der eigene Beitrag: entfernen. */
  | { k: "beitrag"; reelId: Id }
  /** Wer zu einem Treffen kommt, mit Namen. */
  | { k: "dabei"; meetupId: Id }
  /** Nachrichten: alle Gespräche, und eines davon («t:<Treffen>» oder «d:<Mensch>»). */
  | { k: "gespraeche" }
  | { k: "gespraech"; key: string }
  | { k: "album"; meetupId: Id }
  /** Etwas dem Team melden. `was` steht im Titel («Einblick von Mia»), `wen` ist der Mensch dahinter. */
  | { k: "melden"; art: MeldeArt; sache: string; wen?: Id; was: string };

export type MeldeArt = "profil" | "einblick" | "zuruf" | "treffen";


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

const gespielt = new Set<string>();
/**
 * Ein seltener Moment spielt einmal: beim ersten Zeigen nach dem Tipp, nicht nach «Zurück» und nicht bei jedem Neuzeichnen.
 * Gibt true, solange die Bewegung läuft; danach zeichnet die Szene ohne sie (und sieht gleich aus).
 */
export function useEinmal(key: string, an: boolean | undefined, ms = 1100): boolean {
  const [frisch, setFrisch] = useState(() => !!an && !gespielt.has(key));
  useEffect(() => {
    if (!frisch) return;
    gespielt.add(key);
    const t = setTimeout(() => setFrisch(false), ms);
    return () => clearTimeout(t);
  }, [frisch, key, ms]);
  return frisch;
}
/** Teil einer Szene, der kurz nach dem Rest erscheint (CSS «.kommt»), solange ein Moment läuft. */
export const kommtNach = (an: boolean, sek: number, svg: string): string => (an ? `<g class="kommt" style="animation-delay:${(0.25 + sek).toFixed(2)}s">${svg}</g>` : svg);

/** Rechnet eine Zeichnung nur neu, wenn sich ihre Angaben ändern. */
// ---------- Hell oder dunkel: wie das Gerät ----------

let themaStand = 0;
const themaHoerer = new Set<() => void>();
if (typeof matchMedia === "function") {
  // Schaltet das Gerät um (etwa am Abend von selbst), zeichnet sich jede Szene in den neuen Farben neu.
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", (e) => {
    setThema(e.matches);
    themaStand++;
    themaHoerer.forEach((f) => f());
  });
}
const themaAbo = (f: () => void) => {
  themaHoerer.add(f);
  return () => void themaHoerer.delete(f);
};
/** Zählt jedes Umschalten zwischen hell und dunkel. Wer Farben zeichnet, hängt davon ab. */
export function useThema(): number {
  return useSyncExternalStore(themaAbo, () => themaStand);
}

export function useSzene(make: () => string, deps: unknown[]): string {
  const thema = useThema();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(make, [...deps, thema]);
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
  /** Eine zweite Fläche für dasselbe: Der Finger trifft sie, Tastatur und Sprachausgabe überspringen sie. */
  stumm?: boolean;
}

/** Eine Tippfläche, mindestens 56 mal 56 Punkt (Regel 4). Sichtbar ist nur, was darunter gezeichnet ist. */
export function Tipp({ cx, cy, x, y, w = M.tipp, h = M.tipp, label, onTap, an, children, className, stumm }: TippProps) {
  const left = cx != null ? cx - w / 2 : (x ?? 0);
  const top = cy != null ? cy - h / 2 : (y ?? 0);
  return (
    <button type="button" className={className ? `tipp ${className}` : "tipp"} style={{ left, top, width: w, height: h }} aria-label={stumm ? undefined : label} aria-pressed={an} aria-hidden={stumm || undefined} tabIndex={stumm ? -1 : undefined} onClick={onTap}>
      {children}
    </button>
  );
}

/** Der Rand links: derselbe wie überall (erste der drei Linien). */
const ZX = M.rand + 7, ZY = M.rubrikY - 4;
/** So weit rückt die Rubrik nach rechts, wenn das Zeichen «zurück» davor steht. */
export const NACH_ZURUECK = 26;

/**
 * Der Weg zurück auf einem Bildschirm, der von rechts hereinkam: der Winkel oben links, das bekannte Zeichen (Regel 5).
 * Im Test fand niemand aus «Hinkommen» zurück. Über einem Foto ist er weiss mit dunklem Rand.
 */
export function Zurueck({ hell, label = "Zurück", onTap }: { hell?: boolean; label?: string; onTap?: () => void }) {
  const nav = useNav();
  const html = useSzene(() => `<g transform="translate(${2 * ZX} 0) scale(-1 1)">${AB.ikon("weiter", ZX, ZY, 20, { c: hell ? WHITE : INK, w: 2.2, rand: hell })}</g>`, [hell]);
  return (
    <>
      <Szene html={html} h={M.rubrikY + 24} />
      <Tipp cx={ZX} cy={ZY} label={label} onTap={onTap ?? (() => nav.pop())} />
    </>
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
  /** Ein Blatt aus Glas: Was darunter liegt (ein Foto), bleibt verschwommen sichtbar. Schrift darauf ist weiss. */
  glas?: boolean;
  /** Ein Blatt als Berg (Runde 24, simuliert: «Zeigen ist der Story-Editor mit Milchglas unten»): Seine obere Kante ist
   *  ein Grat (offener Pfad, y über dem Blatt negativ), darunter Nachthimmel, am Grat die Farbe. Schrift darauf ist weiss. */
  grat?: { d: string; farbe: string; gipfel?: [number, number] };
}

/** So weit oben darf ein Blatt höchstens beginnen: Darüber bleibt ein Streifen vom Bild, auch im niedrigen Fenster. */
export const BLATT_OBEN = 44;
/** Die obere Kante eines Blatts auf der Bühne. */
export const blattOben = (top: number, dy: number, kante = 0) => Math.max(BLATT_OBEN + kante * 0.6, top + dy);
/** So hoch ist ein Blatt wirklich. Hohe Blätter werden im niedrigen Fenster kürzer als im Heft. */
export function useBlattHoehe(top: number): number {
  const { H, dy, kante } = useBuehne();
  return H - blattOben(top, dy, kante);
}

/** Ein Blatt von unten: oben ein Griff, darüber bleibt das Bild sichtbar. Nach unten wischen schliesst es. */
export function Blatt({ top, onClose, fest, label, children, mitTastatur, grund = 0.38, glas, grat }: BlattProps) {
  const { H, dy, kante } = useBuehne();
  const ruhig = useRuhig();
  const tastatur = useTastatur();
  const [phase, setPhase] = useState<"rein" | "da" | "raus">("rein");
  const [zug, setZug] = useState(0);
  const start = useRef<number | null>(null);
  const y0 = blattOben(top, dy, kante);
  const h = H - y0;
  const dauer = ruhig ? M.bewegung.ruhig : M.bewegung.blatt;
  const schluss = useRef(onClose);
  schluss.current = onClose;

  useLayoutEffect(() => {
    const t = requestAnimationFrame(() => setPhase("da"));
    return () => cancelAnimationFrame(t);
  }, []);

  // Wer mit Tasten bedient, steht beim Öffnen im Blatt und nach dem Schliessen wieder dort, wo er war.
  const blatt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vorher = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!blatt.current?.contains(document.activeElement)) blatt.current?.focus({ preventScroll: true });
    return () => {
      if (vorher?.isConnected) requestAnimationFrame(() => vorher.focus({ preventScroll: true }));
    };
  }, []);

  // Wechselt der Inhalt und das Feld mit dem Fokus verschwindet, stünde er im Leeren. Dann steht er wieder im Blatt.
  useEffect(() => {
    if (document.activeElement === document.body) blatt.current?.focus({ preventScroll: true });
  });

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
    () => // Der Griff steht nur da, wenn sich das Blatt auch wegziehen lässt.
      (grat
        ? // Runde 32 (simuliert): «der orange Berg frisst das halbe Bild», «nur eine dünne Gratlinie ganz unten».
          // Über der Blattkante bleibt das Foto frei (nur ein Hauch der Farbe), der Grat ist eine helle Linie mit Schatten.
          `<defs><linearGradient id="blatt-kante" gradientUnits="userSpaceOnUse" x1="0" y1="-100" x2="0" y2="150"><stop offset="0" stop-color="${grat.farbe}" stop-opacity="0"/><stop offset="0.38" stop-color="${grat.farbe}" stop-opacity="0.22"/><stop offset="0.4" stop-color="${AB.misch(grat.farbe, 0.42, "#071319")}"/><stop offset="0.62" stop-color="#0D2A33"/><stop offset="1" stop-color="#071319"/></linearGradient></defs>` +
          `<path d="${grat.d}L${M.B + 40} ${h + 60}L-40 ${h + 60}Z" fill="url(#blatt-kante)"/>` +
          `<path d="${grat.d}" fill="none" stroke="#071319" stroke-opacity="0.35" stroke-width="5" stroke-linejoin="round"/>` +
          `<path d="${grat.d}" fill="none" stroke="#FFFFFF" stroke-opacity="0.95" stroke-width="2.2" stroke-linejoin="round"/>` +
          (grat.gipfel ? `<circle cx="${grat.gipfel[0]}" cy="${grat.gipfel[1]}" r="7" fill="#FFFFFF"/><circle cx="${grat.gipfel[0]}" cy="${grat.gipfel[1]}" r="5" fill="${RED}"/>` : "")
        : glas ? "" : AB.flaeche(-4, 0, M.B + 8, h + 60, FLAECHE, { r: M.radius.blatt, amp: 1, ecke: 0.6, seed: `blatt${top}` })) +
      (fest ? "" : AB.strecke(177, 14, 213, 14, { w: 4, c: glas || grat ? "rgba(255,255,255,.55)" : HAIR, wackel: 0.2 })),
    [h, top, fest, glas, grat],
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
      <div className="blatt" style={stil} ref={blatt} tabIndex={-1}>
        {glas && !grat && <div className="blatt-glas" style={{ height: h + 60 }} />}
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

export const ORTE: { zeichen: "sonne" | "fernglas" | "berg" | "kreis"; name: string }[] = [
  { zeichen: "sonne", name: "Start" },
  { zeichen: "fernglas", name: "Umschau" },
  { zeichen: "berg", name: "Treffen" },
  { zeichen: "kreis", name: "Ich" },
];

/** Eigene Zeichen für die Leiste (Runde 17, simuliert: «eigene Zeichen statt Haus und Play-Dreieck»):
 *  Start ist der Tag, der über dem Grat aufgeht; Umschau ist ein Feldstecher, mit dem man sich draussen umschaut. */
function eigenesZeichen(z: "sonne" | "fernglas", x: number, y: number, c: string, w: number, an: boolean): string {
  const st = `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  if (z === "sonne") {
    const by = y + 6, r = 7.5;
    return (
      `<path d="M${x - r} ${by}A${r} ${r} 0 0 1 ${x + r} ${by}" ${an ? `fill="${c}" stroke="${c}" stroke-width="${w}"` : st}/>` +
      `<path d="M${x - 12} ${by}H${x + 12}" ${st}/>` +
      [-50, 0, 50].map((g) => {
        const t = ((g - 90) * Math.PI) / 180, x1 = x + Math.cos(t) * (r + 4), y1 = by + Math.sin(t) * (r + 4), x2 = x + Math.cos(t) * (r + 7.5), y2 = by + Math.sin(t) * (r + 7.5);
        return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" ${st}/>`;
      }).join("")
    );
  }
  // Zwei Rohre, unten die Gläser.
  const r = 5.2, ly = y + 5;
  return (
    [-1, 1].map((k) => {
      const gx = x + k * 6.8;
      return `<path d="M${gx - 3.4} ${ly - 3}L${gx - 2.6} ${y - 8}H${gx + 2.6}L${gx + 3.4} ${ly - 3}" ${st}/>` +
        `<circle cx="${gx}" cy="${ly}" r="${r}" ${an ? `fill="${c}" stroke="${c}" stroke-width="${w}"` : st}/>`;
    }).join("") +
    `<path d="M${x - 2.6} ${y - 2}H${x + 2.6}" ${st}/>`
  );
}

/** Die Leiste ist ein Grat (Runde 17, simuliert: «Milchglas, schwebende Leiste: der Look, den gerade alle Apps haben»).
 *  Über jedem Ort ein kleiner Hügel; wo du bist, ist er höher und trägt den roten Punkt, wie dein Platz auf einem Gipfel.
 *  Darunter steht die Fläche der Seite, ohne Glas. Über Fotos bleibt nur ein Schatten unter den weissen Zeichen. */
export const KAPSEL = { b: 4 * 76, h: 62, schritt: 76 };
export const kapselX = (i: number) => M.B / 2 + (i - 1.5) * KAPSEL.schritt;
export function Leiste({ dunkel, ruht }: { dunkel: boolean; ruht?: boolean }) {
  const { H, dy, rahmen } = useBuehne();
  const nav = useNav();
  const L = LEISTE;
  useEffect(() => besuch(nav.tab), [nav.tab]);
  const cy = L.y + dy - 4, oben = cy - KAPSEL.h / 2;
  const html = useSzene(() => {
    const on = dunkel ? WHITE : INK, off = dunkel ? "#E4E6EA" : INK3;
    const yb = cy - 20, hw = 30;
    let d = `M0 ${yb}`;
    ORTE.forEach((_, i) => {
      const x = kapselX(i), hp = i === nav.tab ? 11 : 5;
      d += `L${x - hw} ${yb}C${x - 13} ${yb} ${x - 9} ${yb - hp} ${x} ${yb - hp}C${x + 9} ${yb - hp} ${x + 13} ${yb} ${x + hw} ${yb}`;
    });
    d += `L${M.B} ${yb}`;
    const ax = kapselX(nav.tab), ay = yb - 11;
    const grund = dunkel
      ? `<defs><linearGradient id="leiste-schatten" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></linearGradient></defs>` +
        `<rect x="0" y="${yb - 40}" width="${M.B}" height="${H - yb + 40}" fill="url(#leiste-schatten)"/>`
      : `<path d="${d}L${M.B} ${H}L0 ${H}Z" fill="${GRUND}"/>` + `<path d="${d}" fill="none" stroke="${HAIR}" stroke-width="1.4"/>`;
    return (
      grund +
      (dunkel ? `<path d="${d}" fill="none" stroke="${WHITE}" stroke-opacity="0.5" stroke-width="1.2"/>` : "") +
      `<circle cx="${ax}" cy="${ay}" r="6.2" fill="${dunkel ? "#000" : GRUND}" fill-opacity="${dunkel ? 0.3 : 1}"/><circle cx="${ax}" cy="${ay}" r="4.6" fill="${RED}"/>` +
      ORTE.map((o, i) => {
        const c = i === nav.tab ? on : off, w = i === nav.tab ? M.strich.laut : M.strich.leise;
        // Runde 30: Auf Wunsch steht unter jedem Zeichen sein Wort («ich musste raten, was Feldstecher und Kreis heissen»).
        const iy = cy - 3;
        return (
          (o.zeichen === "sonne" || o.zeichen === "fernglas" ? eigenesZeichen(o.zeichen, kapselX(i), iy, c, w, i === nav.tab) : AB.ikon(o.zeichen, kapselX(i), iy, L.feld, { c, w })) +
          `<text x="${kapselX(i)}" y="${cy + 24}" font-size="11" font-weight="${i === nav.tab ? 700 : 600}" fill="${c}" text-anchor="middle" font-family="Inter, sans-serif" aria-hidden="true">${o.name}</text>`
        );
      }).join("") +
      (rahmen ? AB.heim(on) : "")
    );
  }, [dunkel, nav.tab, H, dy, rahmen]);
  return (
    <nav className="leiste" aria-label="Orte" inert={ruht}>
      <Szene html={html} h={H} />
      {ORTE.map((o, i) => (
        <Tipp key={o.name} cx={kapselX(i)} y={oben} w={KAPSEL.schritt} h={KAPSEL.h} label={o.name} an={i === nav.tab} onTap={() => nav.go(i)} />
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

/**
 * Der Feed ist endlos: Ist man nah am Ende, holt die App die nächsten Beiträge vom Server.
 * Gibt zurück, ob es keine mehr gibt (ohne Server: sofort).
 */
export function useEndlos(reels: Reel[], nahAmEnde: boolean): boolean {
  const app = useApp();
  const laeuft = useRef(false);
  const [fertig, setFertig] = useState(!app.remote);
  const aelteste = reels.length ? reels[reels.length - 1].takenAt : "";
  useEffect(() => {
    if (!nahAmEnde || !aelteste || laeuft.current || fertig) return;
    laeuft.current = true;
    void loadOlderReels(app, aelteste).then((mehr) => {
      laeuft.current = false;
      if (!mehr) setFertig(true);
    });
  }, [nahAmEnde, aelteste, app, fertig]);
  return fertig;
}
