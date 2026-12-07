// Das Gerüst: vier Orte, jeder mit seinem eigenen Stapel. Was darüber kommt, schiebt sich von rechts herein.
// Ein Gast schaut 20 bis 60 Sekunden, dann kommt die Anmeldung (Entscheidung 15, Weg C).

import { useEffect, useMemo, useRef, useState } from "react";
import type { Id, Media } from "../domain/types";
import { guestMayDismiss, guestMustSignIn } from "../domain/rules";
import { pendingAfter } from "../app/world";
import { BuehneRahmen, Leiste, NavCtx, ORT, Szene, useApp, useAppState, useNotice, useNow, useSzene, useWorld, type Nav, type Sheet, type View, type ZeigeArt } from "./basis";
import { AB, BR, INK, M, R, umbruch, GRUND } from "./z";
import { Anmelden, EigenerBeitrag, GegendBlatt, IchBlatt, Kommentare, MeldenBlatt, Nachweise, Suche, Treffensuche, Neues, WerKommt } from "./screens/Blaetter";
import { Gespraech, Gespraeche } from "./screens/Chat";
import { Album } from "./screens/Album";
import { Einladen } from "./screens/Einladen";
import { Ich } from "./screens/Ich";
import { Notiz } from "./screens/Notiz";
import { Profil } from "./screens/Profil";
import { Entdecken } from "./screens/Reel";
import { Rundgang } from "./screens/Rundgang";
import { Schnitt } from "./screens/Schnitt";
import { Start } from "./screens/Start";
import { StoryAnsicht } from "./screens/Story";
import { Danach, Hinkommen, LINK_MUSTER, Treffen, Woche } from "./screens/Treffen";
import { nachgeladen } from "../app/sync";
import { linkZusage } from "../app/linkgast";

interface Eintrag {
  key: number;
  view: View;
  /** So kommt der Bildschirm herein. */
  rein: "" | "rein" | "rein-links";
  /** Er geht gerade: nach rechts hinaus, oder er bleibt still liegen, bis der neue über ihm steht. */
  raus?: "raus" | "still";
}
interface Lage {
  tab: number;
  stacks: Eintrag[][];
}

let zaehler = 10;
/** Bis wann ein Sprung im Verlauf von der App selbst kommt (nicht von einem Link). */
let eigenesZurueckBis = 0;
const eintrag = (view: View, rein: Eintrag["rein"] = ""): Eintrag => ({ key: ++zaehler, view, rein });
// Die App beginnt auf «Start». Die Reihenfolge ist die der Leiste (ORT).
const ANFANG: Lage = {
  tab: ORT.start,
  stacks: [[{ key: 0, view: { k: "start" }, rein: "" }], [{ key: 1, view: { k: "reel" }, rein: "" }], [{ key: 2, view: { k: "woche" }, rein: "" }], [{ key: 3, view: { k: "ich" }, rein: "" }]],
};
const lebend = (st: Eintrag[]) => st.filter((e) => !e.raus);
const mitStapel = (l: Lage, tab: number, f: (st: Eintrag[]) => Eintrag[]): Lage => ({ ...l, stacks: l.stacks.map((st, i) => (i === tab ? f(st) : st)) });
/** Die Leiste steht, wo sie gezeichnet ist: an den vier Orten und was direkt zu ihnen gehört. */
const MIT_LEISTE = new Set<View["k"]>(["start", "reel", "woche", "treffen", "hinkommen", "profil", "ich"]);
/** Diese Bildschirme schliessen sich selbst (das Buch klappt zu, der Entwurf fragt nach). */
const EIGENER_ABGANG = new Set<View["k"]>(["notiz", "schnitt"]);

function Bildschirm({ view, aktiv, ziel, onWechsel }: { view: View; aktiv: boolean; ziel: { reelId: Id; n: number } | null; onWechsel: () => void }) {
  switch (view.k) {
    case "start":
      return <Start />;
    case "story":
      return <StoryAnsicht authorId={view.authorId} aktiv={aktiv} />;
    case "reel":
      return <Entdecken aktiv={aktiv} ziel={ziel} onWechsel={onWechsel} />;
    case "profil":
      return <Profil userId={view.userId} />;
    case "woche":
      return <Woche />;
    case "treffen":
      return <Treffen id={view.id} neu={view.neu} />;
    case "einladen":
      return <Einladen />;
    case "hinkommen":
      return <Hinkommen id={view.id} neu={view.neu} />;
    case "danach":
      return <Danach id={view.id} />;
    case "ich":
      return <Ich />;
    case "notiz":
      return <Notiz pageId={view.pageId} von={view.von} />;
    case "schnitt":
      return <Schnitt />;
  }
}

/** Eine Zeile oben, wenn etwas nicht geklappt hat. Sie geht nach ein paar Sekunden von selbst. */
function Meldung() {
  const text = useNotice();
  const zeilen = text ? umbruch(text, "klein", BR - 40, true).slice(0, 2) : [];
  const h = 22 + zeilen.length * 18;
  const html = useSzene(
    () => (text ? AB.flaeche(R, 0, BR, h, INK, { r: 20, amp: 0.5, seed: "meldung" }) + zeilen.map((z, i) => AB.t(M.B / 2, 25 + i * 18, z, "klein", { fill: GRUND, stark: true, anchor: "middle" })).join("") : ""),
    [text, h],
  );
  if (!text) return null;
  return (
    <div className="meldung" role="status">
      <Szene html={html} h={h} />
      <p className="vorlesen">{text}</p>
    </div>
  );
}

function Innen() {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const now = useNow();
  const [lage, setLage] = useState<Lage>(ANFANG);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [entwurf, setEntwurf] = useState<Media[] | null>(null);
  const [entwurfAls, setEntwurfAls] = useState<ZeigeArt>("beitrag");
  const [ziel, setZiel] = useState<{ reelId: Id; n: number } | null>(null);
  const offen = useRef<(() => void) | null>(null);
  const gefragt = useRef(new Set<Id>());
  const sek = useRef(0);
  const stand = useRef({ w, now, sheet });
  stand.current = { w, now, sheet };
  const lageRef = useRef(lage);
  lageRef.current = lage;

  const nav = useMemo<Nav>(() => {
    const konto = () => !!app.store.getState().account;
    const tun = (action: () => void) => {
      if (konto()) return action();
      offen.current = action;
      // Solange das Fenster des Gastes läuft, lässt sich das Blatt weglegen.
      setSheet({ k: "anmelden", frei: guestMayDismiss(sek.current) });
    };
    /** Ein Gast, der schon eine Weile schaut, meldet sich an einer solchen Stelle an; danach geht es von selbst weiter. */
    const schwelle = (action: () => void) => {
      if (konto() || !guestMustSignIn(sek.current, "wechsel")) return action();
      offen.current = action;
      setSheet({ k: "anmelden" });
    };
    const go = (tab: number, still?: boolean) => {
      if (tab === ORT.ich && !konto()) return tun(() => go(ORT.ich));
      if (!konto() && tab !== lageRef.current.tab && guestMustSignIn(sek.current, "wechsel")) return schwelle(() => go(tab));
      setSheet(null);
      // Unter «Treffen» wartet nach einem Treffen einmal die Frage «Wie war’s?».
      const { w: welt, now: jetzt } = stand.current;
      const war = tab === ORT.treffen && !still ? pendingAfter(welt, app.store.getState(), jetzt) : undefined;
      setLage((l) => {
        if (l.tab === tab) {
          // Der Ort, an dem man schon ist, führt an seinen Anfang zurück.
          const st = lebend(l.stacks[tab]);
          return st.length <= 1 ? l : mitStapel(l, tab, () => [st[0], { ...st[st.length - 1], raus: "raus" }]);
        }
        const next = { ...l, tab };
        if (war && !gefragt.current.has(war.id) && lebend(l.stacks[ORT.treffen]).length === 1) {
          gefragt.current.add(war.id);
          return mitStapel(next, ORT.treffen, (st) => [...lebend(st), eintrag({ k: "danach", id: war.id })]);
        }
        return next;
      });
    };
    return {
      tab: 0,
      sheet: null,
      entwurf: null,
      entwurfAls: "beitrag",
      go,
      tun,
      push: (view) => setLage((l) => mitStapel(l, l.tab, (st) => [...st, eintrag(view, "rein")])),
      pop: (sofort) =>
        setLage((l) =>
          mitStapel(l, l.tab, (st) => {
            const da = lebend(st);
            if (da.length <= 1) return st;
            const top = da[da.length - 1];
            return sofort ? st.filter((e) => e !== top) : st.map((e) => (e === top ? { ...e, raus: "raus" as const } : e));
          }),
        ),
      replace: (view) =>
        setLage((l) =>
          mitStapel(l, l.tab, (st) => {
            const da = lebend(st), top = da[da.length - 1];
            const neu = eintrag(view, view.k === "notiz" && view.von === "links" ? "rein-links" : "rein");
            return da.length <= 1 ? [...st, neu] : [...st.map((e) => (e === top ? { ...e, raus: "still" as const } : e)), neu];
          }),
        ),
      open: setSheet,
      close: () => setSheet(null),
      zeigeReel: (reelId) =>
        schwelle(() => {
          setSheet(null);
          setLage((l) => mitStapel({ ...l, tab: ORT.entdecken }, ORT.entdecken, (st) => [st[0]]));
          setZiel((z) => ({ reelId, n: (z?.n ?? 0) + 1 }));
        }),
      zeigeStory: (authorId) =>
        schwelle(() => {
          setSheet(null);
          setLage((l) => mitStapel(l, l.tab, (st) => [...lebend(st).filter((e) => e.view.k !== "story"), eintrag({ k: "story", authorId }, "rein")]));
        }),
      zeigeTreffen: (id, hin) => {
        setSheet(null);
        setLage((l) => {
          const da = l.tab === ORT.treffen;
          const oben: Eintrag[] = hin ? [eintrag({ k: "treffen", id }), eintrag({ k: "hinkommen", id }, da ? "rein" : "")] : [eintrag({ k: "treffen", id }, da ? "rein" : "")];
          // Wer von einer Story kommt, findet sie beim Zurückgehen nicht mehr offen.
          return mitStapel({ ...l, tab: ORT.treffen, stacks: l.stacks.map((st) => st.filter((e) => e.view.k !== "story")) }, ORT.treffen, (st) => [st[0], ...oben]);
        });
      },
      zeigeNotiz: (pageId, von) => {
        setSheet(null);
        setLage((l) => mitStapel({ ...l, tab: ORT.ich }, ORT.ich, (st) => [...lebend(st), eintrag({ k: "notiz", pageId, von }, von === "buch" || l.tab !== ORT.ich ? "" : "rein")]));
      },
      bearbeite: (slides, als) => {
        setEntwurf(slides);
        setEntwurfAls(als ?? "beitrag");
        setSheet(null);
        setLage((l) => mitStapel(l, l.tab, (st) => [...st, eintrag({ k: "schnitt" }, "rein")]));
      },
    };
  }, [app]);
  const wert = useMemo<Nav>(() => ({ ...nav, tab: lage.tab, sheet, entwurf, entwurfAls }), [nav, lage.tab, sheet, entwurf, entwurfAls]);

  // Ein Einladungslink («#treffen-<Kennung>»): Die App öffnet das Treffen. Kennt sie es noch nicht, fragt sie den Server.
  // Beim Start liest die App den Link einmal; danach nur, wenn er sich ändert. Ein Ortswechsel öffnet das Treffen nicht erneut.
  const linkGelesen = useRef(false);
  useEffect(() => {
    const oeffnen = () => {
      const t = LINK_MUSTER.exec(location.hash);
      if (!t) return;
      // Geht die App selbst im Verlauf zurück, landet sie vielleicht auf dem Eintrag des Links: Das ist kein neuer Link.
      if (Date.now() < eigenesZurueckBis) return history.replaceState(null, "", location.pathname + location.search);
      const id = t[1];
      history.replaceState(null, "", location.pathname + location.search);
      const zeigen = () => nav.zeigeTreffen(id);
      // Wer über den Link ohne Konto zugesagt hat, zeigt seinen Schlüssel: Dann kommt der Treffpunkt mit.
      const schluessel = linkZusage(id)?.schluessel;
      if ((stand.current.w.meetups[id] && !schluessel) || !app.remote) return zeigen();
      void app.remote
        .meetup(id, schluessel)
        .then((teil) => {
          if (!Array.isArray(teil.meetups) || teil.meetups.length === 0) return app.notice.say("Dieses Treffen gibt es nicht mehr.");
          nachgeladen(app, { meetups: teil.meetups, users: Array.isArray(teil.users) ? teil.users : [] });
          zeigen();
        })
        .catch(() => app.notice.say("Das Treffen lässt sich gerade nicht laden. Versuch es noch einmal."));
    };
    if (!linkGelesen.current) {
      linkGelesen.current = true;
      oeffnen();
    }
    window.addEventListener("hashchange", oeffnen);
    return () => window.removeEventListener("hashchange", oeffnen);
  }, [app, nav]);

  // Wer hinausging, wird nach seiner Bewegung weggeräumt.
  useEffect(() => {
    if (!lage.stacks.some((st) => st.some((e) => e.raus))) return;
    const t = setTimeout(() => setLage((l) => ({ ...l, stacks: l.stacks.map(lebend) })), 320);
    return () => clearTimeout(t);
  }, [lage]);

  // Die Uhr des Gastes läuft nur, solange die App zu sehen ist und kein Blatt zur Anmeldung offen steht.
  const gast = !s.account;
  useEffect(() => {
    if (!gast) {
      sek.current = 0;
      return;
    }
    const t = setInterval(() => {
      if (document.visibilityState !== "visible" || stand.current.sheet?.k === "anmelden") return;
      // Wer über einen Link eingeladen ist, liest seine Einladung in Ruhe: Dort steht die Uhr.
      // Sie läuft weiter, sobald er sich sonst umschaut.
      const l = lageRef.current, oben = lebend(l.stacks[l.tab]).at(-1)?.view;
      if (oben?.k === "treffen" && stand.current.w.meetups[oben.id]?.privat) return;
      sek.current += 1;
      if (guestMustSignIn(sek.current, "zeit")) setSheet({ k: "anmelden" });
    }, 1000);
    return () => clearInterval(t);
  }, [gast]);
  // Wer über Google oder Apple kam, hat noch keinen Benutzernamen: Das Blatt dafür steht, bis er gewählt ist.
  // Dasselbe gilt für das Profil: Wer mitten darin neu lädt, soll nicht ohne Namen dastehen.
  const ohneName = !!s.account && (s.account.username ? !s.me.name : !!app.remote);
  useEffect(() => {
    if (ohneName) setSheet({ k: "anmelden" });
  }, [ohneName]);
  const wechsel = useRef(() => {
    if (!app.store.getState().account && guestMustSignIn(sek.current, "wechsel")) setSheet({ k: "anmelden" });
  }).current;

  const stapel = lebend(lage.stacks[lage.tab]);
  const top = stapel[stapel.length - 1];

  // Zurück mit der Taste Escape.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || stand.current.sheet || e.defaultPrevented) return;
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.blur();
      if (!EIGENER_ABGANG.has(top.view.k)) nav.pop();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [nav, top.view.k]);

  // Die Zurück-Taste des Telefons und des Browsers geht in der App einen Schritt zurück, statt sie zu verlassen.
  // Solange etwas offen ist (ein Blatt oder ein Bildschirm über dem Ort), steht dafür ein eigener Eintrag im Verlauf.
  // Das feste Blatt zur Anmeldung zählt nicht: Dort führt «Zurück» hinaus, wie gewohnt.
  const tiefe = stapel.length - 1 + (sheet && !(sheet.k === "anmelden" && !sheet.frei) ? 1 : 0);
  const marke = useRef(false);
  const stumm = useRef(false);
  const [runde, setRunde] = useState(0);
  useEffect(() => {
    const on = () => {
      marke.current = false;
      // «Zurück» tut dasselbe wie die Taste Escape: Blatt weglegen, sonst einen Bildschirm zurück.
      if (!stumm.current) window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      stumm.current = false;
      setRunde((n) => n + 1);
    };
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  useEffect(() => {
    try {
      if (tiefe > 0 && !marke.current) {
        window.history.pushState({ inscunter: true }, "");
        marke.current = true;
      } else if (tiefe === 0 && marke.current) {
        marke.current = false;
        stumm.current = true;
        eigenesZurueckBis = Date.now() + 1000;
        window.history.back();
      }
    } catch {
      // Wo der Verlauf gesperrt ist, bleibt es beim gewohnten Verhalten.
    }
  }, [tiefe, runde]);

  const nachAnmeldung = () => {
    const a = offen.current;
    offen.current = null;
    a?.();
  };

  // Der Rundgang liegt über allem wie ein Blatt: Was dahinter steht, ruht für Tasten und Vorlesen.
  // Wer über einen Einladungslink kommt, sieht zuerst sein Treffen. Der Rundgang wartet, bis man wieder an einem der vier Orte ist.
  const rundgang = !!s.account && !s.tourDone && !sheet && tiefe === 0;

  return (
    <NavCtx.Provider value={wert}>
      {/* Die Leiste steht im Dokument vor den Bildschirmen: Wer mit Tasten bedient, erreicht die vier Orte zuerst und nicht erst nach allen Beiträgen. Gezeichnet ist sie unten. */}
      {MIT_LEISTE.has(top.view.k) && <Leiste dunkel={top.view.k === "reel"} ruht={!!sheet || rundgang} />}
      {lage.stacks.map((st, tab) =>
        st.map((e) => {
          const oben = tab === lage.tab && e === top;
          const klasse = ["lage", e.raus === "raus" ? "raus" : e.rein, tab === lage.tab ? "" : "lage--weg"].filter(Boolean).join(" ");
          return (
            <div key={e.key} className={klasse} inert={!oben || !!sheet || rundgang} role={oben ? "main" : undefined}>
              <Bildschirm view={e.view} aktiv={oben && (!sheet || sheet.k === "kommentare")} ziel={ziel} onWechsel={wechsel} />
            </div>
          );
        }),
      )}
      {/* Nach dem Erstellen des Kontos führt ein kurzer Rundgang durch die vier Orte. */}
      {rundgang && <Rundgang />}
      {sheet?.k === "kommentare" && <Kommentare reelId={sheet.reelId} />}
      {sheet?.k === "suche" && <Suche />}
      {sheet?.k === "treffensuche" && <Treffensuche />}
      {sheet?.k === "gegend" && <GegendBlatt />}
      {sheet?.k === "ich" && <IchBlatt />}
      {sheet?.k === "nachweise" && <Nachweise />}
      {sheet?.k === "neu" && <Neues />}
      {sheet?.k === "beitrag" && <EigenerBeitrag reelId={sheet.reelId} />}
      {sheet?.k === "dabei" && <WerKommt meetupId={sheet.meetupId} />}
      {sheet?.k === "gespraeche" && <Gespraeche />}
      {sheet?.k === "gespraech" && <Gespraech key={sheet.key} schluessel={sheet.key} />}
      {sheet?.k === "album" && <Album meetupId={sheet.meetupId} />}
      {sheet?.k === "melden" && <MeldenBlatt art={sheet.art} sache={sheet.sache} wen={sheet.wen} was={sheet.was} />}
      {sheet?.k === "anmelden" && (
        <Anmelden
          onFertig={nachAnmeldung}
          frei={sheet.frei}
          onWeg={() => {
            offen.current = null;
          }}
        />
      )}
      <Meldung />
    </NavCtx.Provider>
  );
}

export function App() {
  return (
    <BuehneRahmen>
      <Innen />
    </BuehneRahmen>
  );
}
