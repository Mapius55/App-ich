// Das Notizbuch (AB_notiz): ein Blatt je Treffen, dazu freie Blätter, auf Papier. Bilder einkleben, schreiben, zeichnen.
// Das Buch geht in 0,6 Sekunden auf (Entscheidung 14): steigen, Band ab, Deckel um den Rücken, Papier füllt die Fläche.
// Papier und Leder gibt es nur hier (Regel 11).

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import type { Id, Page, PageItem } from "../../domain/types";
import { ME } from "../../domain/types";
import { MONTHS_SHORT, fmtDay } from "../../domain/time";
import { addPage, newId, removePage, savePage } from "../../app/actions";
import { myPages } from "../../app/world";
import { Heim, Szene, Tipp, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useRuhig, useSzene, useWorld } from "../basis";
import { aufnehmen, beschreibung } from "../bild";
import { AB, BR, M, R, RE, RED, TINTE, breite, dot, formOf, grenze, stempel, stillOf, yAt } from "../z";

/** Auf Papier ist die Tinte dunkel, auch im dunklen Modus. */
const { INK, INK2, INK3 } = TINTE;
import { BUCH_KLEIN, BUCH_Y, buchArt } from "./Ich";

const vorname = (name: string) => name.trim().split(/\s+/)[0] ?? "";
const ZETTEL_B = 94;
const zettelH = (zeilen: number) => 22 + zeilen * 16;
const ASC = 0.84; // so hoch über der Grundlinie beginnt die Handschrift

/** Das Feld ist nur so gross wie das Geschriebene: Ein Tipp daneben beendet das Schreiben. */
function Schreibfeld({ stil, text, lh, onFertig }: { stil: CSSProperties; text: string; lh: number; onFertig: (text: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const mass = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.max(lh, el.scrollHeight)}px`;
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    mass();
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  return <textarea ref={ref} className="feld feld--hand" style={{ ...stil, overflow: "hidden" }} defaultValue={text} maxLength={240} aria-label="Dein Text" spellCheck={false} onInput={mass} onBlur={(e) => onFertig(e.target.value)} />;
}

function fotoHtml(it: Extract<PageItem, { kind: "foto" }>): string {
  const src = stillOf(it.media), { x, y, w, h, rot } = it;
  if (!src) return "";
  // Statt Klebeband ein Gipfelstempel auf der Ecke (Runde 17, simuliert).
  return AB.kleb(src, x, y, w, h, rot) + stempel(x + w - 12, y + 10, w > 180 ? 17 : 13, (it.id.length % 7) * 4 - 14);
}

function zettelHtml(it: Extract<PageItem, { kind: "zettel" }>): string {
  const { x, y, rot, lines } = it, h = zettelH(lines.length), n = lines.length;
  return (
    `<g transform="rotate(${rot} ${x + ZETTEL_B / 2} ${y + h / 2})">` +
    AB.flaeche(x + 1.5, y + 2.5, ZETTEL_B, h, AB.DUNKEL, { r: 1, opacity: 0.14, seed: "zs" + it.id }) +
    AB.flaeche(x, y, ZETTEL_B, h, "#FFFFFF", { r: 1, amp: 0.7, ecke: 1.2, seed: "zt" + it.id }) +
    lines.slice(0, -1).map((l, i) => AB.t(x + 11, y + 20 + i * 16, l, "rubrik", { fill: INK2, ls: 0.6, size: 11, weight: 700 })).join("") +
    (n > 1 ? AB.strecke(x + 11, y + 12 + (n - 1) * 16, x + 83, y + 12 + (n - 1) * 16, { w: 0.9, c: INK3, wackel: 0.3 }) : "") +
    AB.t(x + 11, y + 20 + (n - 1) * 16 + (n > 1 ? 8 : 0), lines[n - 1] ?? "", "rubrik", { fill: INK, ls: 0.6, size: 11, weight: 700 }) +
    `</g>` +
    // Ein Zettel steckt mit einer roten Nadel, wie ein Gipfelpunkt.
    `<circle cx="${x + 46}" cy="${y + 4}" r="6" fill="#000" fill-opacity="0.16"/><circle cx="${x + 45}" cy="${y + 2}" r="5.5" fill="${RED}"/>`
  );
}

const strichHtml = (pts: [number, number][]) => (pts.length < 2 ? "" : AB.zieh("M" + pts.map((p) => `${p[0]} ${p[1]}`).join("L"), { w: 1.5, c: INK2, wackel: 0.2, glatt: 1, spitz: [false, true], spitzLen: 8 }));

// ====================== Ein Blatt ======================

/** Die Werkzeuge unten stehen im gleichen Schritt. */
const WX = (i: number) => R + 14 + i * 56;

interface SeiteProps {
  page: Page;
  /** das wievielte Blatt, von wie vielen: das neueste ist das erste */
  stelle: number;
  anzahl: number;
  zu: () => void;
  nachbar: (richtung: 1 | -1) => void;
  /** ein freies Blatt dazu */
  neu: () => void;
  /** dieses freie Blatt aus dem Buch nehmen */
  weg: () => void;
}

function Seite({ page, stelle, anzahl, zu, nachbar, neu, weg }: SeiteProps) {
  const app = useApp();
  const w = useWorld();
  const { H, dy, k } = useBuehne();
  const blobs = useBlobs();
  const m = w.meetups[page.meetupId];
  const [stift, setStift] = useState(false);
  const [schreibt, setSchreibt] = useState<Id | null>(null);
  const [zug, setZug] = useState<{ id: Id; dx: number; dy: number } | null>(null);
  const [strich, setStrich] = useState<[number, number][] | null>(null);
  const [titel, setTitel] = useState(page.title);
  const [hinweis, setHinweis] = useState("");
  const [sicher, setSicher] = useState(false);
  /** Ein freies Blatt gehört zu keinem Treffen: Es bleibt bei dir und lässt sich entfernen. */
  const frei = !page.meetupId;
  const rubrik = `Notizbuch · ${stelle + 1} von ${anzahl}`;
  const pfeilX = R + breite(rubrik, "rubrik") + 26;
  const datei = useRef<HTMLInputElement>(null);
  const ebene = useRef<HTMLDivElement>(null);
  const greif = useRef<{ id: Id; x: number; y: number; weit: boolean } | null>(null);
  const wisch = useRef<number | null>(null);
  const geschriebenUm = useRef(0);
  const Y = M.hauptOhneY + dy, UNTEN = 734 + dy;

  useEffect(() => setTitel(page.title), [page.title]);
  const sichern = (next: Page) => savePage(app, next);
  const ort = (e: RPointerEvent): [number, number] => {
    const r = ebene.current?.getBoundingClientRect();
    return r ? [Math.round(((e.clientX - r.left) / k) * 10) / 10, Math.round(((e.clientY - r.top) / k) * 10) / 10] : [0, 0];
  };

  const grund = useSzene(() => AB.papier(M.B, H) + AB.ruecken(H), [H]);
  const fest = useSzene(() => {
    const datum = m ? new Date(m.start) : null, angelegt = frei && page.at ? new Date(page.at) : null;
    const runde = m ? m.attendeeIds : [];
    const namen = runde.filter((x) => x !== ME).map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean);
    const d = AB.linie(formOf(m?.form ?? "g"), 52, 300, 596, 92);
    const werkzeug = (x: number, name: "foto" | "wort" | "stift" | "plus", wort: string, an = false) => AB.ikon(name, x, Y, 24, { c: INK, w: an ? M.strich.laut : M.strich.zeichen }) + AB.t(x, Y + 29, wort, "klein", { anchor: "middle", stark: an, fill: INK });
    return (
      AB.rubrik(rubrik, { fill: INK2 }) +
      // Zwei kleine Pfeile blättern: nach links zum neueren Blatt, nach rechts zum älteren. Wischen geht auch.
      (stelle > 0 ? `<g transform="translate(${2 * pfeilX} 0) scale(-1 1)">${AB.ikon("weiter", pfeilX, M.rubrikY - 4, 14, { c: INK2, w: 1.9 })}</g>` : "") +
      (stelle < anzahl - 1 ? AB.ikon("weiter", pfeilX + 36, M.rubrikY - 4, 14, { c: INK2, w: 1.9 }) : "") +
      AB.t(RE, M.rubrikY + 2, "Fertig", "text", { stark: true, anchor: "end", fill: INK }) +
      (angelegt ? AB.hand(R + 4, 156, fmtDay(angelegt), { size: 19, rot: -1, fill: INK2 }) : "") +
      (datum ? AB.hand(R + 4, 156, `${fmtDay(datum)}${namen.length ? `, mit ${namen.join(", ")}` : ""}`, { size: 19, rot: -1, fill: INK2 }) : "") +
      (datum ? AB.stempel(322, 250, 40, 11, "DABEI", `${datum.getDate()}. ${MONTHS_SHORT[datum.getMonth()].toUpperCase()}`) : "") +
      // Die Linie des Tages mit der Runde darauf gehört zu einem Treffen. Ein freies Blatt ist leeres Papier.
      (frei ? "" : AB.zieh(d, { w: 2.4, c: INK, wackel: 0.5 }) + runde.slice(0, 8).map((_, i) => dot(150 + i * 16, yAt(d, 150 + i * 16) - 6, 3.4, INK, "nb" + i)).join("")) +
      (page.items.length === 0 ? AB.t(R, 300, "Noch leer. Unten: Bild, Wort, Stift.", "text", { fill: INK3 }) : "") +
      AB.haar(R, UNTEN, RE, "#DADDE2") +
      werkzeug(WX(0), "foto", "Bild") +
      werkzeug(WX(1), "wort", "Wort") +
      werkzeug(WX(2), "stift", "Stift", stift) +
      werkzeug(WX(3), "plus", "Blatt") +
      (frei
        ? AB.t(RE, Y - 3, sicher ? "Wirklich entfernen?" : "Blatt entfernen", "klein", { stark: true, anchor: "end", fill: INK }) +
          AB.t(RE, Y + 15, sicher ? "Es ist dann weg." : "Nur du siehst es.", "klein", { fill: INK2, anchor: "end" })
        : (page.shown ? dot(RE - 10, Y, 9, INK, "gezeigt") : AB.ring(RE - 10, Y, 9, { c: INK })) +
          AB.t(RE - 30, Y - 3, "Der Runde zeigen", "klein", { stark: true, anchor: "end", fill: INK }) +
          AB.t(RE - 30, Y + 15, page.shown ? "Jetzt: die Runde" : "Jetzt: nur du", "klein", { fill: INK2, anchor: "end" }))
    );
  }, [page.shown, page.items.length === 0, page.at, m, stift, Y, UNTEN, w.users, rubrik, pfeilX, stelle, anzahl, frei, sicher]);

  // ---------- Verschieben: Was klebt, lässt sich umsetzen. Ein Tipp auf Geschriebenes öffnet es. ----------
  const ab = (id: Id) => (e: RPointerEvent<HTMLElement>) => {
    if (stift || schreibt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    greif.current = { id, x: e.clientX, y: e.clientY, weit: false };
  };
  const fahr = (e: RPointerEvent) => {
    const g = greif.current;
    if (!g) return;
    const dx = (e.clientX - g.x) / k, dy2 = (e.clientY - g.y) / k;
    if (!g.weit && Math.hypot(dx, dy2) < 5) return;
    g.weit = true;
    setZug({ id: g.id, dx, dy: dy2 });
  };
  const los = (e: RPointerEvent) => {
    const g = greif.current;
    greif.current = null;
    if (!g) return;
    setZug(null);
    const it = page.items.find((i) => i.id === g.id);
    if (!it || it.kind === "strich") return;
    if (!g.weit) {
      if (it.kind === "text") setSchreibt(it.id);
      return;
    }
    const dx = (e.clientX - g.x) / k, dy2 = (e.clientY - g.y) / k;
    const next = { ...it, x: Math.round(grenze(it.x + dx, 8, RE - 40)), y: Math.round(grenze(it.y + dy2, 100, UNTEN - 30)) };
    sichern({ ...page, items: page.items.map((i) => (i.id === it.id ? next : i)) });
  };
  const versatz = (id: Id) => (zug?.id === id ? `translate(${zug.dx}px, ${zug.dy}px) ` : "");
  const griff = { onPointerMove: fahr, onPointerUp: los, onPointerCancel: los };

  // ---------- Werkzeuge ----------
  const bild = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setHinweis("Ins Notizbuch kommen Fotos.");
    const media = await aufnehmen(app, file);
    if (typeof media === "string") return setHinweis(media);
    setHinweis("");
    const n = page.items.filter((i) => i.kind === "foto").length;
    sichern({ ...page, items: [...page.items, { kind: "foto", id: newId("i"), media, x: 60 + (n % 3) * 34, y: 330 + (n % 4) * 46, w: 168, h: 126, rot: [-2.4, 3, -1.2, 2][n % 4] }] });
  };
  const wort = () => {
    // Der erste Satz eines Blatts steht gross da. Was später dazukommt, ist eine kleine Notiz unter dem Letzten.
    const texte = page.items.filter((i) => i.kind === "text");
    const unten = Math.max(0, ...texte.map((t) => (t.kind === "text" ? t.y + (t.text.split("\n").length - 1) * Math.round(t.size * 1.3) : 0)));
    const y = grenze(texte.length ? unten + 28 : 300, 200, UNTEN - 44);
    const it: PageItem = { kind: "text", id: newId("i"), text: "", x: R + 2, y, size: texte.length ? 19 : 23, rot: -1 };
    setStift(false);
    sichern({ ...page, items: [...page.items, it] });
    setSchreibt(it.id);
  };
  const geschrieben = (id: Id, text: string) => {
    const sauber = text.replace(/\s+$/g, "").slice(0, 240);
    geschriebenUm.current = performance.now();
    setSchreibt(null);
    sichern({ ...page, items: sauber ? page.items.map((i) => (i.id === id && i.kind === "text" ? { ...i, text: sauber } : i)) : page.items.filter((i) => i.id !== id) });
  };
  const strichEnde = () => {
    const pts = strich;
    setStrich(null);
    if (!pts || pts.length < 3) return;
    const duenn = pts.filter((p, i) => i === 0 || i === pts.length - 1 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) >= 1.5);
    sichern({ ...page, items: [...page.items, { kind: "strich", id: newId("i"), points: duenn.slice(0, 400) }] });
  };

  return (
    <div ref={ebene} className="seite">
      <Szene html={grund} h={H} />
      <div
        className="buehne-fang"
        onPointerDown={(e) => (wisch.current = e.clientX)}
        onPointerUp={(e) => {
          const von = wisch.current;
          wisch.current = null;
          if (von !== null && Math.abs(e.clientX - von) > 60 * k) nachbar(e.clientX < von ? 1 : -1);
        }}
      />
      <Szene html={fest} h={H} />
      <input
        className="feld feld--hand"
        style={{ left: R + 2, top: 128 - 40, width: 300, height: 52, fontSize: 40, lineHeight: "52px", transform: "rotate(-2deg)", transformOrigin: "0 40px" }}
        value={titel}
        onChange={(e) => setTitel(e.target.value)}
        onBlur={() => (titel.trim() ? titel.trim() !== page.title && sichern({ ...page, title: titel.trim() }) : setTitel(page.title))}
        aria-label="Titel des Blatts"
        maxLength={22}
        spellCheck={false}
      />
      {page.items.map((it) => {
        if (it.kind === "strich") return <Szene key={it.id} html={strichHtml(it.points)} h={H} />;
        if (it.kind === "foto") {
          return (
            <div key={it.id}>
              <Szene html={fotoHtml(it) + (blobs < 0 ? " " : "")} h={H} style={{ transform: versatz(it.id) || undefined }} />
              <div className="kleber" style={{ left: it.x, top: it.y, width: it.w, height: it.h, transform: `${versatz(it.id)}rotate(${it.rot}deg)` }} role="img" aria-label={`Eingeklebtes Foto: ${beschreibung(it.media)}`} onPointerDown={ab(it.id)} {...griff} />
            </div>
          );
        }
        if (it.kind === "zettel") {
          return (
            <div key={it.id}>
              <Szene html={zettelHtml(it)} h={H} style={{ transform: versatz(it.id) || undefined }} />
              <div className="kleber" style={{ left: it.x, top: it.y, width: ZETTEL_B, height: zettelH(it.lines.length), transform: `${versatz(it.id)}rotate(${it.rot}deg)` }} role="img" aria-label={`Eingeklebter Zettel: ${it.lines.join(", ")}`} onPointerDown={ab(it.id)} {...griff} />
            </div>
          );
        }
        const lh = Math.round(it.size * 1.3);
        const stil = { left: it.x, top: it.y - it.size * ASC - (lh - it.size) / 2, fontSize: it.size, lineHeight: `${lh}px`, color: it.size <= 18 ? INK2 : INK, transform: `${versatz(it.id)}rotate(${it.rot}deg)`, transformOrigin: `0 ${it.size}px` };
        if (schreibt === it.id) {
          return <Schreibfeld key={it.id} stil={{ ...stil, width: RE - it.x }} text={it.text} lh={lh} onFertig={(t) => geschrieben(it.id, t)} />;
        }
        return (
          <div key={it.id} className="kleber hand" style={{ ...stil, maxWidth: RE - it.x }} role="button" tabIndex={0} aria-label={`Text: ${it.text}. Tippen zum Ändern`} onPointerDown={ab(it.id)} {...griff} onKeyDown={(e) => e.key === "Enter" && setSchreibt(it.id)}>
            {it.text}
          </div>
        );
      })}
      {stift && (
        <div
          className="malen"
          style={{ top: 96, height: UNTEN - 96 - 6 }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setStrich([ort(e)]);
          }}
          onPointerMove={(e) => strich && setStrich([...strich, ort(e)])}
          onPointerUp={strichEnde}
          onPointerCancel={strichEnde}
        />
      )}
      {strich && strich.length > 1 && (
        <svg className="sz" viewBox={`0 0 ${M.B} ${H}`} width={M.B} height={H} aria-hidden="true">
          <polyline points={strich.map((p) => p.join(",")).join(" ")} fill="none" stroke={INK2} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {hinweis && <p className="zeile" style={{ left: R, top: UNTEN - 28, width: BR }}>{hinweis}</p>}
      <Tipp x={RE - 76} y={M.rubrikY - 30} w={84} label={schreibt ? "Fertig mit Schreiben" : "Fertig: Notizbuch schliessen"} onTap={() => performance.now() - geschriebenUm.current > 400 && zu()} />
      <input ref={datei} className="datei" type="file" accept="image/*" onChange={(e) => void bild(e)} tabIndex={-1} aria-hidden="true" />
      {stelle > 0 && <Tipp cx={pfeilX} cy={M.rubrikY - 4} w={36} label="Zum neueren Blatt" onTap={() => nachbar(-1)} />}
      {stelle < anzahl - 1 && <Tipp cx={pfeilX + 36} cy={M.rubrikY - 4} w={36} label="Zum älteren Blatt" onTap={() => nachbar(1)} />}
      <Tipp cx={WX(0)} cy={Y + 8} w={52} h={64} label="Bild einkleben" onTap={() => datei.current?.click()} />
      <Tipp cx={WX(1)} cy={Y + 8} w={52} h={64} label="Wort schreiben" onTap={wort} />
      <Tipp cx={WX(2)} cy={Y + 8} w={52} h={64} label="Stift: zeichnen" an={stift} onTap={() => setStift((x) => !x)} />
      <Tipp cx={WX(3)} cy={Y + 8} w={52} h={64} label="Neues Blatt anlegen" onTap={neu} />
      {frei ? (
        <Tipp x={RE - 126} y={Y - 28} w={134} label={sicher ? "Wirklich entfernen: Das Blatt ist dann weg" : "Dieses Blatt entfernen"} onTap={() => (sicher ? weg() : setSicher(true))} />
      ) : (
        <Tipp x={RE - 126} y={Y - 28} w={134} label={page.shown ? "Die Runde sieht dieses Blatt. Wieder nur für dich" : "Der Runde zeigen. Jetzt siehst nur du es"} an={page.shown} onTap={() => sichern({ ...page, shown: !page.shown })} />
      )}
      <Heim />
    </div>
  );
}

// ====================== Das Buch geht auf und zu ======================

export function Notiz({ pageId, von }: { pageId: Id; von?: "buch" | "links" }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const ruhig = useRuhig();
  const pages = useMemo(() => myPages(w, s, now), [w, s, now]);
  const stelle = pages.findIndex((p) => p.id === pageId);
  const page = pages[stelle];
  const mitBuch = von === "buch" && !ruhig;
  const [phase, setPhase] = useState<"auf" | "offen" | "zu">(mitBuch ? "auf" : "offen");
  const weiss = useRef<HTMLDivElement>(null), aussen = useRef<HTMLDivElement>(null), deckel = useRef<HTMLDivElement>(null), band = useRef<HTMLDivElement>(null), papier = useRef<HTMLDivElement>(null);
  const lauf = useRef<Animation[]>([]);
  const aufraeumen = useRef<() => void>(() => undefined);

  const B = AB.BUCH, by = Math.round((H - B.h) / 2);
  const klein = `translate(${RE - BUCH_KLEIN - R}px, ${BUCH_Y + dy - by}px) scale(${BUCH_KLEIN / B.b})`;
  const gross = "translate(0px, 0px) scale(1)";
  const fenster = `inset(${by}px ${M.B - R - B.b}px ${H - by - B.h}px ${R}px round 22px)`;
  const art = buchArt(pages.length);
  const buchHtml = useSzene(() => AB.buch({ ...art, band: 1 }), [art.dicke]);
  const bandHtml = useSzene(() => AB.buchBand(0), []);

  useLayoutEffect(() => {
    if (phase === "offen") return;
    const an = (el: Element | null, frames: Keyframe[], o: KeyframeAnimationOptions) => (el ? [el.animate(frames, { fill: "both", ...o })] : []);
    const T = M.bewegung.blatt * 1000;
    let alle: Animation[];
    if (phase === "auf") {
      // Bis 0,3 s steigt das Buch in die Mitte, das Band rutscht ab. Bis 0,55 s dreht der Deckel um den Rücken. Bei 0,6 s füllt das Papier die Fläche.
      const dreh = M.bewegung.buch * 1000 - T - 50;
      alle = [
        ...an(weiss.current, [{ opacity: 0 }, { opacity: 1 }], { duration: T, easing: "linear" }),
        ...an(aussen.current, [{ transform: klein }, { transform: gross }], { duration: T, easing: "cubic-bezier(.2,.8,.2,1)" }),
        ...an(band.current, [{ transform: "translateX(0px)", opacity: 1 }, { transform: `translateX(${B.b * 0.9}px)`, opacity: 0 }], { duration: T, easing: "ease-in" }),
        ...an(deckel.current, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], { duration: dreh, delay: T, easing: "cubic-bezier(.4,0,.6,1)" }),
        ...an(papier.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: T }),
        ...an(papier.current, [{ clipPath: fenster }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 50, delay: T + dreh, easing: "linear" }),
      ];
    } else {
      // «Fertig»: Der Deckel klappt in 0,3 s von links zurück, dann legt sich das Buch an seinen Ort.
      const ab = 200, ganz = T + ab, q = T / ganz;
      alle = [
        ...an(papier.current, [{ clipPath: fenster, opacity: 1 }, { clipPath: fenster, opacity: 1, offset: q - 0.001 }, { clipPath: fenster, opacity: 0, offset: q }, { clipPath: fenster, opacity: 0 }], { duration: ganz }),
        ...an(deckel.current, [{ transform: "rotateY(-180deg)" }, { transform: "rotateY(0deg)" }], { duration: T, easing: "cubic-bezier(.4,0,.6,1)" }),
        ...an(weiss.current, [{ opacity: 1 }, { opacity: 1, offset: q }, { opacity: 0 }], { duration: ganz }),
        ...an(aussen.current, [{ transform: gross }, { transform: gross, offset: q, easing: "cubic-bezier(.4,0,.2,1)" }, { transform: klein }], { duration: ganz }),
        ...an(band.current, [{ transform: `translateX(${B.b * 0.9}px)`, opacity: 0 }, { transform: `translateX(${B.b * 0.9}px)`, opacity: 0, offset: q }, { transform: "translateX(0px)", opacity: 1 }], { duration: ganz }),
      ];
    }
    lauf.current = alle;
    let lebt = true;
    void Promise.all(alle.map((a) => a.finished))
      .then(() => {
        if (!lebt) return;
        if (phase === "auf") setPhase("offen");
        else {
          nav.pop(true);
          aufraeumen.current();
        }
      })
      .catch(() => undefined);
    return () => {
      lebt = false;
      alle.forEach((a) => a.cancel());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Escape schliesst das Buch, wie «Fertig».
  const zuRef = useRef<() => void>(() => undefined);
  const blaettern = useRef<(richtung: 1 | -1) => void>(() => undefined);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") zuRef.current();
      // Mit den Pfeiltasten blättern, wie mit den Pfeilen am Rand.
      else if (e.key === "ArrowRight") blaettern.current(1);
      else if (e.key === "ArrowLeft") blaettern.current(-1);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  if (!page) {
    return (
      <div className="ansicht ansicht--papier">
        <Tipp x={RE - 76} y={M.rubrikY - 30} w={84} label="Fertig" onTap={() => nav.pop()} />
      </div>
    );
  }

  // Ein freies Blatt, auf dem nichts steht, bleibt nicht im Buch liegen.
  const leer = !page.meetupId && page.items.length === 0;
  aufraeumen.current = () => leer && removePage(app, page.id);
  const schliessen = () => {
    if (mitBuch) return setPhase("zu");
    nav.pop();
    aufraeumen.current();
  };
  zuRef.current = schliessen;
  const zuBlatt = (id: Id, richtung: 1 | -1) => {
    nav.replace({ k: "notiz", pageId: id, von: richtung < 0 ? "links" : undefined });
    aufraeumen.current();
  };
  const nachbar = (richtung: 1 | -1) => {
    const next = pages[stelle + richtung];
    if (next) zuBlatt(next.id, richtung);
  };
  blaettern.current = nachbar;
  const neu = () => {
    // Auf einem leeren freien Blatt ist das neue schon da.
    if (leer) return;
    const p = addPage(app);
    if (p) nav.replace({ k: "notiz", pageId: p.id, von: "links" });
  };
  const weg = () => {
    const next = pages[stelle + 1] ?? pages[stelle - 1];
    if (next) nav.replace({ k: "notiz", pageId: next.id, von: pages[stelle + 1] ? undefined : "links" });
    else nav.pop();
    removePage(app, page.id);
  };

  return (
    <div className={phase === "offen" ? "ansicht ansicht--papier" : "ansicht ansicht--klar"}>
      <h1 className="vorlesen">{`Notizbuch: ${page.title}. Blatt ${stelle + 1} von ${pages.length}. ${page.shown ? "Die Runde sieht dieses Blatt." : "Nur du siehst dieses Blatt."}`}</h1>
      {phase !== "offen" && <div ref={weiss} className="buch-weiss" />}
      <div ref={papier} className="blattwerk">
        <Seite key={page.id} page={page} stelle={stelle} anzahl={pages.length} zu={schliessen} nachbar={nachbar} neu={neu} weg={weg} />
      </div>
      {phase !== "offen" && (
        // Ein zweiter Tipp springt ans Ende.
        <div className="buch-ebene" onPointerDown={() => lauf.current.forEach((a) => a.finish())}>
          <div ref={aussen} className="buch-teil" style={{ left: R, top: by, width: B.b, height: B.h }}>
            <div ref={deckel} className="deckel" style={{ width: B.b, height: B.h }}>
              <Szene html={buchHtml} h={B.h} w={B.b} />
            </div>
            <div ref={band} className="buch-band">
              <Szene html={bandHtml} h={B.h} w={B.b} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
