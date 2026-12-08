// Einladen in eigenen Worten (AB_einladen): ein Satz, daraus werden Was, Wann und Wo.
// Jede Zeile lässt sich berichtigen. Nur die Zahl der Plätze fragt die App nach.

import { type CSSProperties, useMemo, useRef, useState } from "react";
import type { Media } from "../../domain/types";
import { SEATS_MAX, guessInvite, parseWhen, regionOf, shortName, whenLine } from "../../domain/rules";
import { MONTHS, MONTHS_SHORT, atTime, addDays } from "../../domain/time";
import { createMeetup } from "../../app/actions";
import { IDEE_AB, ideenOf } from "../../app/ideen";
import { ME } from "../../domain/types";
import { Feld, Heim, Szene, Tipp, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { MOMENT, useAuswahl } from "../bild";
import { AB, BR, GRUND, INK, INK2, INK3, K3, M, R, RE, RED, WHITE, breite, dot, hash, k3x, rng, kuerzen, stillOf, knopf, nameFarben, wartetSatz, yAt } from "../z";
import { GRUEN, artFarbe, bergVerlauf, drinnen, haus, hausDach, kamm, sitzY } from "../karte";
import { treffenTeilen } from "./Treffen";

/** Passt kein Foto zum Ort, nimmt die App freie Bilder statt Privatem aus fremden Einblicken.
 *  Sie heissen nach dem, was man sieht, nicht nach ihrem Ort: Sonst meint man, das Treffen sei dort (Befund Runde 1).
 *  Runde 11 (simuliert): «Bergtal und Schlucht sind Postkarte.» Jetzt Alltag, passend zur Art: Skatepark, Café, Konzert. */
const frei = (id: string, wer: string) => ({ m: { kind: "photo", url: `${id}.jpg`, credit: id } as Media, wer });
const FREI: Record<string, { m: Media; wer: string }[]> = {
  Sport: [frei("b098", "Skatepark"), frei("b013", "Velo")],
  Spiele: [frei("b142", "Controller"), frei("b087", "Lichtergasse")],
  Musik: [frei("b057", "Konzert"), frei("b055", "Gitarre")],
  Essen: [frei("b140", "Café"), frei("b071", "Cappuccino")],
  Wasser: [frei("b102", "Kanu"), frei("b143", "See")],
  Schnee: [frei("b041", "Schneefall"), frei("b087", "Lichtergasse")],
  Kreativ: [frei("b079", "Gartentisch"), frei("b056", "Plattenspieler")],
  Treffen: [frei("b087", "Lichtergasse"), frei("b140", "Café")],
};
/** Zum Antippen, solange noch nichts dasteht: ein Wort genügt für den Anfang. Je nach Jahreszeit andere Wörter:
 *  Runde 16 (simuliert): «Baden im Dezember?», «Skaten, Snowboarden, Unihockey fehlen». November bis März ist Winter. */
// Runde 20 (simuliert): «Basketball fehlt». Es ersetzt im Winter das Schlitteln (Hallen gibt es auch im Winter).
// Runde 21: «Fussball fehlt». Es ersetzt im Winter die Fotos (in der Halle oder auf Kunstrasen).
const ANF_WINTER = ["Gamen", "Unihockey", "Kochen", "Snowboarden", "Skaten", "Tanzen", "Fussball", "Basketball"];
const ANF_SOMMER = ["Gamen", "Biken", "Kochen", "Baden", "Basketball", "Tanzen", "Fotos", "Jassen"];
const anfaengeFuer = (d: Date) => (d.getMonth() >= 10 || d.getMonth() <= 2 ? ANF_WINTER : ANF_SOMMER);
/**
 * Runde 26 (simuliert): «die Wort-Berge sehen fast gleich aus, wie farbige Flammen; kleine eigene Zeichen fürs Hobby».
 * Jeder Hügel trägt jetzt ein kleines weisses Zeichen für seine Sache, gezeichnet mit derselben Linie wie die Leiste unten.
 */
function piktogramm(wort: string, x: number, y: number): string {
  const f = (n: number) => n.toFixed(1), P = (d: string) => `<path d="${d}"/>`, K = (cx: number, cy: number, r: number) => `<circle cx="${f(x + cx)}" cy="${f(y + cy)}" r="${r}"/>`;
  const m = (dx: number, dy: number) => `${f(x + dx)} ${f(y + dy)}`;
  const zeichen: Record<string, string> = {
    Gamen: `<rect x="${f(x - 11)}" y="${f(y - 6)}" width="22" height="12" rx="6"/>` + P(`M${m(-6, -2.5)}V${f(y + 2.5)}M${m(-8.5, 0)}H${f(x - 3.5)}`) + K(5, -1.5, 0.9) + K(7.5, 1.5, 0.9),
    Unihockey: P(`M${m(-5, -10)}L${m(3, 6)}Q${m(4, 8)} ${m(7, 8)}H${f(x + 10)}`) + K(-5, 6, 2.4),
    Kochen: P(`M${m(-9, -1)}H${f(x + 9)}M${m(-7.5, -1)}V${f(y + 7)}H${f(x + 7.5)}V${f(y - 1)}M${m(-11, 1)}H${f(x - 7.5)}M${m(7.5, 1)}H${f(x + 11)}`) + P(`M${m(-3, -5)}q-1.5 -2 0 -4M${m(2, -5)}q-1.5 -2 0 -4`),
    Snowboarden: `<rect x="${f(x - 11)}" y="${f(y - 3)}" width="22" height="6" rx="3" transform="rotate(-24 ${f(x)} ${f(y)})"/>` + P(`M${m(-4, 0.5)}l1.5 -3M${m(3, -2.5)}l1.5 -3`),
    Skaten: P(`M${m(-11, -3)}Q${m(-10, 1)} ${m(-6, 1)}H${f(x + 6)}Q${m(10, 1)} ${m(11, -3)}`) + K(-5.5, 5, 2) + K(5.5, 5, 2),
    Tanzen: P(`M${m(-4, 6)}V${f(y - 7)}L${m(6, -9)}V${f(y + 4)}M${m(-4, -3)}L${m(6, -5)}`) + K(-6, 6, 2.4) + K(4, 4, 2.4),
    Fussball: K(0, 0, 9) + P(`M${m(0, -3.5)}L${m(3.3, -1)}L${m(2, 3)}H${f(x - 2)}L${m(-3.3, -1)}Z`),
    Basketball: K(0, 0, 9) + P(`M${m(0, -9)}V${f(y + 9)}M${m(-9, 0)}H${f(x + 9)}M${m(-6.5, -6.3)}Q${m(-2, 0)} ${m(-6.5, 6.3)}M${m(6.5, -6.3)}Q${m(2, 0)} ${m(6.5, 6.3)}`),
    Biken: K(-7, 3, 4.5) + K(7, 3, 4.5) + P(`M${m(-7, 3)}L${m(-2, -5)}H${f(x + 4)}L${m(7, 3)}M${m(-2, -5)}L${m(1, 3)}L${m(4, -5)}`),
    Baden: P(`M${m(-11, -3)}q2.75 -3 5.5 0t5.5 0t5.5 0t5.5 0M${m(-11, 3)}q2.75 -3 5.5 0t5.5 0t5.5 0t5.5 0`),
    Fotos: `<rect x="${f(x - 10)}" y="${f(y - 6)}" width="20" height="14" rx="3"/>` + K(0, 1, 4) + P(`M${m(-4, -6)}l1.5 -3h5l1.5 3`),
    Jassen: `<rect x="${f(x - 9)}" y="${f(y - 8)}" width="11" height="15" rx="2" transform="rotate(-12 ${f(x - 3.5)} ${f(y)})"/><rect x="${f(x - 2)}" y="${f(y - 7)}" width="11" height="15" rx="2" transform="rotate(10 ${f(x + 3.5)} ${f(y)})"/>`,
  };
  const z = zeichen[wort];
  return z ? `<g fill="none" stroke="${WHITE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${z}</g>` : "";
}
/** Die Wörter stehen in zwei Reihen zu vier. */
const ANF_PRO = 4, ANF_ZEILE = 74;

const BEISPIEL = "Zum Beispiel: Freitag um 17 Uhr Pingpong beim Schulhaus, danach eine Glace. Schläger hat es genug.";

export function Einladen() {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const ANFAENGE = anfaengeFuer(now);
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const [satz, setSatz] = useState("");
  // Was die Person in einer Zeile selbst berichtigt hat, gilt vor dem, was die App gelesen hat.
  const [was, setWas] = useState<string | null>(null);
  const [wann, setWann] = useState<string | null>(null);
  const [wo, setWo] = useState<string | null>(null);
  const [plaetze, setPlaetze] = useState<string | null>(null);
  // Kachel 0 ist das eigene Foto. Ohne eigenes Foto ist die erste Kachel daneben gewählt.
  const [foto, setFoto] = useState(1);
  const [eigenes, setEigenes] = useState<Media | null>(null);
  const auswahl = useAuswahl((slides) => {
    if (!slides[0]) return;
    setEigenes(slides[0]);
    setFoto(0);
  }, true);
  // «Wer will auch?»: Erst eine Idee. Ab drei Leuten macht der Server ein Treffen daraus. Nur mit Server: Sonst fragt niemand.
  const kannFragen = !!app.remote;
  const [fragen, setFragen] = useState(false);
  // Nur für die eigene Altersgruppe. Wer 14 bis 17 ist, lädt zuerst nur Gleichaltrige ein; ausschalten geht.
  const [nurGruppe, setNurGruppe] = useState(s.alter === "u18");
  // «Nur deine Leute» ist der Anfang: Das Treffen sieht nur, wer den Link bekommt. Neue Leute kommen dazu, wenn man es öffnet.
  const [privat, setPrivat] = useState(true);
  const mitGruppe = !!s.alter && !fragen && !privat;
  const [laeuft, setLaeuft] = useState(false);
  // Ist der Bogen geschoben, trennt ein Haar ihn von der Rubrik: Sonst stösst eine halbe Zeile an das Wort «Einladen».
  const [gerollt, setGerollt] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);
  const zahlFeld = useRef<HTMLInputElement | null>(null);

  const gelesen = useMemo(() => guessInvite(satz, now), [satz, now]);
  const zeit = useMemo(() => (wann === null ? gelesen : parseWhen(wann, now)), [wann, gelesen, now]);
  const wasWert = was ?? gelesen.title;
  const wannWert = wann ?? whenLine(gelesen, now);
  const woWert = wo ?? gelesen.place;
  // Steht die Zahl schon im Satz («4 Plätze», «zwei Mitspieler»), fragt die App nicht mehr danach.
  const plaetzeWert = plaetze ?? (gelesen.seats === null ? "" : String(gelesen.seats));
  const zahl = Number(plaetzeWert);
  const gut = { was: wasWert.trim().length >= 2, wann: zeit.dayOffset !== null && zeit.minutes !== null, wo: woWert.trim().length >= 2, zahl: plaetzeWert !== "" && Number.isInteger(zahl) && zahl >= 1 && zahl <= SEATS_MAX };
  const sonst = gut.was && gut.wann && gut.wo;
  const fertig = sonst && (gut.zahl || fragen);
  const offen = satz.trim() !== "" || was !== null || wann !== null || wo !== null;
  const art = gut.was ? artFarbe({ group: "", title: wasWert, short: "" }).name : "Treffen";
  const zurZahl = gut.zahl ? (sonst ? "Alles da." : "Passt.") : plaetzeWert !== "" ? `Mindestens 1, höchstens ${SEATS_MAX}.` : sonst ? "Das fehlt noch, sonst nichts." : `Bis ${SEATS_MAX}, so bleibt es eine Runde.`;

  // Fotos vom Ort: aus Reels, die es schon gibt. Mit Monat und Namen.
  const vonAndern = useMemo(() => {
    const worte = `${woWert} ${wasWert}`.toLowerCase().split(/[\s,.]+/).filter((x) => x.length > 3);
    const alle: { m: Media; wer: string; von: string; passt: boolean }[] = [];
    for (const r of w.reels) {
      const autor = w.users[r.authorId], m = r.slides.find((x) => x.kind === "photo");
      if (!autor || !m) continue;
      const t = r.meetupId ? w.meetups[r.meetupId] : undefined;
      const kennt = `${r.caption} ${t?.title ?? ""} ${t?.place ?? ""} ${t?.short ?? ""}`.toLowerCase();
      // «Januar · Nina C.» Passt der Monat nicht unter das Bild, steht er kurz da.
      const monat = new Date(r.takenAt).getMonth(), name = shortName(autor.name);
      const lang = `${MONTHS[monat]} · ${name}`;
      alle.push({ m, wer: breite(lang, "klein") <= K3 ? lang : kuerzen(`${MONTHS_SHORT[monat]} · ${name}`, "klein", K3), von: autor.id, passt: worte.some((x) => kennt.includes(x)) });
    }
    // Zuerst, was zum Ort oder zur Sache passt; und lieber drei Menschen als dreimal derselbe.
    // Nur, was zum Ort oder zur Sache passt; und lieber zwei Menschen als zweimal derselbe.
    const reihe = alle.filter((x) => x.passt);
    const wahl: typeof alle = [];
    for (const x of reihe) if (wahl.length < 2 && !wahl.some((y) => y.von === x.von)) wahl.push(x);
    for (const x of reihe) if (wahl.length < 2 && !wahl.includes(x)) wahl.push(x);
    return wahl;
  }, [w, woWert, wasWert]);
  type Kachel = { m: Media | null; wer: string; art: "eigen" | "ort" | "frei" };
  const fotos = useMemo<Kachel[]>(() => {
    const neben: Kachel[] = [...vonAndern.map((f): Kachel => ({ m: f.m, wer: f.wer, art: "ort" })), ...(FREI[art] ?? FREI.Treffen).map((f): Kachel => ({ m: f.m, wer: f.wer, art: "frei" }))];
    return [{ m: eigenes, wer: eigenes ? "Dein Foto" : "Eigenes Foto", art: "eigen" }, ...neben.slice(0, 2)];
  }, [vonAndern, eigenes, art]);
  const gewaehlt = fotos[foto]?.m ? fotos[foto] : fotos[1];
  const titelbild: Media = gewaehlt?.m ?? FREI.Treffen[0].m;
  // «Vom Ort» steht nur da, wenn das gewählte Bild wirklich zum Ort oder zur Sache passt.
  const vomOrt = gewaehlt?.art === "ort";

  // Der Bogen liegt in einer Rolle zwischen der Rubrik und dem Knopf: Im niedrigen Fenster lässt er sich schieben,
  // der Knopf «Einladen» bleibt unten stehen. Alle Höhen in der Rolle: wie im Heft, weniger OBEN.
  // Runde 11 (simuliert): «Zu viel auf einmal, wie ein Formular.» Zahl und Bild kommen erst, wenn etwas dasteht.
  const PRIVAT = offen ? 750 : 566 + ANF_ZEILE;
  const WAHL_Y = PRIVAT + 8;
  const wahl: { k: "ihr" | "fragen" | "alter"; wort: string; zeichen: string; an: boolean; aus: boolean; label: string; tun: () => void }[] = [
    { k: "ihr", wort: "Nur ihr", zeichen: "", an: privat && !fragen, aus: fragen, label: "Nur deine Leute: Nur wer deinen Link hat, sieht das Treffen.", tun: () => { setPrivat(!privat || fragen); setFragen(false); } },
    ...(kannFragen ? [{ k: "fragen" as const, wort: "Erst fragen", zeichen: "?", an: fragen, aus: false, label: `Erst fragen, wer auch will. Ab ${IDEE_AB} Leuten wird es ein Treffen.`, tun: () => { if (!fragen) setPrivat(false); setFragen(!fragen); } }] : []),
    ...(s.alter ? [{ k: "alter" as const, wort: s.alter === "u18" ? "Nur 14–17" : "Nur 18+", zeichen: s.alter === "u18" ? "14–17" : "18+", an: mitGruppe && nurGruppe, aus: !mitGruppe, label: s.alter === "u18" ? "Nur für 14- bis 17-Jährige. Erwachsene sehen weder Ort noch Namen." : "Nur für Erwachsene. Wer unter 18 ist, sieht es nicht.", tun: () => { if (mitGruppe) setNurGruppe(!nurGruppe); } }] : []),
  ];
  const wahlX = (i: number) => R + (BR * (i + 0.5)) / wahl.length;
  const wahlSatz = fragen
    ? `Eine Idee für alle. Ab ${IDEE_AB} Leuten ein Treffen.`
    : privat
      ? "Nur wer deinen Link hat, sieht es."
      : mitGruppe && nurGruppe
        ? s.alter === "u18" ? "Nur 14- bis 17-Jährige in der Gegend sehen es." : "Nur Erwachsene in der Gegend sehen es."
        : "Auch andere in deiner Gegend sehen es.";
  // Runde 6 (simuliert): «Was, Wann, Wo als drei graue Zeilen mit ‹fehlt noch› wirkt wie ein Formular.» Unter dem Satz
  // entsteht jetzt live ein Berg wie auf «Start», und seine drei Zeilen sind selbst die Felder zum Ändern. Er steht,
  // wo vorher die drei Zeilen waren; V ist, was er mehr braucht.
  const V = 24;
  const BODEN = 392, BHW = 132, BHOCH = 150, BTOP = BODEN - BHOCH, BCX = M.B / 2;
  // Runde 24 (simuliert): ein Kamm wie auf Start statt einer Kuppe. Seine Nebengipfel kommen aus dem, was ihr macht:
  // Mit jedem Wort wird er ein anderer Berg; draussen Fels, drinnen weiche Hügel. Der Gipfel bleibt in der Mitte.
  // Runde 30: Was drinnen läuft (Gamen, Kochen, Jassen …), wird beim Schreiben ein Haus statt eines Bergs.
  const innen = gut.was && drinnen({ group: "", title: wasWert, short: "" });
  const bergPfad = (dy: number) =>
    innen
      ? haus(BCX, BHW, BODEN + dy, BHOCH, "ein" + wasWert.trim().toLowerCase())
      : kamm(BCX, BHW, BODEN + dy, BHOCH, "ein" + (gut.was ? wasWert.trim().toLowerCase() : ""), { schief: 0, sockel: 0.62 });
  const bergF = gut.was ? artFarbe({ group: "", title: wasWert, short: "" }) : null;
  const OBEN = 84, BOGEN = (offen ? 724 : 540 + ANF_ZEILE) + V + 124 - OBEN, BOGEN_H = M.hauptOhneY + dy - 44 - OBEN, o = -OBEN;

  const html = useSzene(
    () =>
      AB.t(R, M.rubrikY + 4, "Einladen", "titel") +
      AB.t(RE, M.rubrikY + 2, "Abbrechen", "text", { stark: true, anchor: "end" }) +
      (gerollt ? AB.haar(0, OBEN, M.B) : "") +
      knopf(
        M.hauptOhneY + dy,
        laeuft ? "Einen Moment …" : fragen ? "Fragen, wer will" : "Einladen",
        !fertig ? (sonst ? "Zuerst: wie viele können mit?" : !gut.was ? "Zuerst: was macht ihr?" : !gut.wann ? "Zuerst: wann?" : "Zuerst: wo trefft ihr euch?") : fragen ? `Ab ${IDEE_AB} Leuten wird es ein Treffen.` : privat ? "Danach schickst du den Link in euren Chat." : "Dann steht dein Treffen unter «Treffen».",
        { fill: fertig && !laeuft ? INK : AB.GRAU, wartet: laeuft },
      ),
    [fertig, dy, gerollt, fragen, laeuft, sonst, gut.was, gut.wann, privat],
  );

  // Kleine Hügel zum Antippen; das Wort steht darunter. Runde 20 (simuliert): Die flachen Farben wirkten wie «Bauklötze».
  // Jetzt trägt jeder Hügel einen Verlauf aus seinem Wort, wie der Berg mit deinem Namen, und einen hellen Grat.
  const ANF_B = BR / ANF_PRO, anfX = (i: number) => R + ANF_B * ((i % ANF_PRO) + 0.5), ANF_Y = 486, anfY = (i: number) => ANF_Y + Math.floor(i / ANF_PRO) * ANF_ZEILE;
  const anfaenge = ANFAENGE.map((wort, i) => {
    // Runde 21 (simuliert): «fast alle lila-blau und gleich geformt». Oben die Farbe der Art (Sport grün, Essen orange …),
    // unten eine Farbe aus dem Wort; dazu je Wort eine eigene Form: höher oder flacher, spitzer oder runder, leicht schief.
    const v = hash(wort), fa = artFarbe({ group: "", title: wort, short: "" }).bg, fb = nameFarben(wort)[1];
    const x = anfX(i), b = anfY(i) + o, hw = ANF_B / 2 - 8, h = 34 + (v % 4) * 5;
    // Runde 24 (simuliert): «sehen aus wie billige Zelte», «Plastik-Hügel». Jedes Wort ist jetzt ein kleiner Kamm wie die
    // Treffen auf Start: draussen Fels mit Nebengipfeln, drinnen weiche Hügel. Kein Schatten mehr, nur ein heller Grat.
    const kammWort = { group: "", title: wort, short: "" }, innenW = drinnen(kammWort), grat = innenW ? haus(x, hw - 4, b, h + 4, "anf" + wort) : kamm(x, hw, b, h, "anf" + wort, { sockel: 0.5 });
    return (
      `<defs><linearGradient id="anf${i}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${fa}"/><stop offset="1" stop-color="${fb}"/></linearGradient></defs>` +
      `<path d="${grat}Z" fill="url(#anf${i})"/>` +
      `<path d="${grat}" fill="none" stroke="${WHITE}" stroke-width="1.2" opacity="0.35"/>` +
      (innenW ? hausDach(x, hw - 4, b, h + 4, "anf" + wort) : "") +
      piktogramm(wort, x, b - 12) +
      AB.t(x, b + 18, wort, "klein", { anchor: "middle", stark: true })
    );
  }).join("") + AB.t(R, ANF_Y - 58 + o, "Oder fang mit einem Wort an:", "klein", { fill: INK3 });
  const anfangen = (wort: string) => {
    setSatz(`${wort} `);
    requestAnimationFrame(() => {
      const t = text.current;
      if (!t) return;
      t.focus();
      t.setSelectionRange(t.value.length, t.value.length);
    });
  };

  const bogen = useSzene(() => {
    // Was, Wann, Wo: je eine Karte. Was stimmt, bekommt einen grünen Haken (Befund Dezember 2026: Striche wirkten wie ein Amtsformular).
    const ok = (y: number) => dot(RE - 10, y, 12, GRUEN, `ok${y}`) + AB.ikon("haken", RE - 10, y, 14, { c: WHITE, w: 2.4 });
    // Der Berg: farbig, sobald klar ist, was ihr macht. Was fehlt, steht als Frage darin (die Felder liegen darüber).
    // Auf dem Gipfel du, daneben ein leerer Kreis für jeden freien Platz.
    const d = bergPfad(o);
    const top = BTOP + o, boden = BODEN + o, cx = BCX;
    const plaetzeN = gut.zahl && !fragen ? Math.min(zahl, 8) : 0;
    const sitz = (k: number) => cx + (k % 2 ? 1 : -1) * 24 * (Math.floor(k / 2) + 1);
    const etwas = gut.was || gut.wann || gut.wo;
    // Runde 23 (simuliert): «den dunklen Nachthimmel von Start übernehmen statt Hellgrau». Der Berg entsteht jetzt in einem
    // Stück Nachthimmel mit ein paar Sternen; gefüllt trägt er denselben Verlauf wie die Berge auf Start.
    const NY = top - 34, NH = boden + 34 - NY, nz = rng(hash("einladen-nacht"));
    let sterne = "";
    for (let k = 0; k < 18; k++) sterne += `<circle class="funkelt" style="animation-delay:${(nz() * 2.4).toFixed(2)}s" cx="${(R + 10 + nz() * (BR - 20)).toFixed(1)}" cy="${(NY + 8 + nz() * (NH * 0.55)).toFixed(1)}" r="${(0.6 + nz() * 0.8).toFixed(1)}" fill="${WHITE}"/>`;
    const NACHT = "#0A0F20";
    const berg =
      `<defs><linearGradient id="ein-nacht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NACHT}"/><stop offset="1" stop-color="#25305A"/></linearGradient></defs>` +
      `<rect x="${R}" y="${NY}" width="${BR}" height="${NH}" rx="24" fill="url(#ein-nacht)"/>` +
      sterne +
      (bergF
        ? bergVerlauf({ group: "", title: wasWert, short: "" }, "ein-berg", cx - BHW, top, cx + BHW, boden) + `<path d="${d}Z" fill="url(#ein-berg)"/>` + (innen ? hausDach(BCX, BHW, boden, BHOCH, "ein" + wasWert.trim().toLowerCase()) : "")
        : `<path d="${d}Z" fill="${WHITE}" fill-opacity="0.08"/><path d="${d}" fill="none" stroke="${WHITE}" stroke-opacity="0.7" stroke-width="1.6" stroke-dasharray="6 6"/>`) +
      `<path d="M${R + 14} ${boden}H${RE - 14}" stroke="${WHITE}" stroke-opacity="0.25"/>` +
      Array.from({ length: plaetzeN }, (_, k) => {
        const x = sitz(k), y = (innen ? yAt(d, x) : sitzY(d, x, top, Math.floor(k / 2) + 1)) - 11;
        return dot(x, y, 11, NACHT, `pl${k}`) + `<circle cx="${x}" cy="${y}" r="8.5" fill="none" stroke="${WHITE}" stroke-opacity="0.8" stroke-width="1.6" stroke-dasharray="3 3"/>`;
      }).join("") +
      dot(cx, top - 12, 14, NACHT, "vdu-w") +
      dot(cx, top - 12, 12, RED, "vdu") +
      AB.t(cx, top - 8, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" }) +
      AB.t(cx, boden + 22, etwas ? "Stimmt etwas nicht? Tipp im Berg darauf." : "Der Berg füllt sich, während du schreibst.", "klein", { fill: WHITE, opacity: 0.75, anchor: "middle" });
    return (
      AB.flaeche(R, 88 + o, BR, 112, AB.SOFT) +
      AB.ikon("mikro", RE - 22, 181 + o, 18) +
      berg +
      `<g transform="translate(0 ${V})">` +
      (offen ? "" : anfaenge) +
      (!offen ? "" :
      AB.t(R, 438 + o, "Wie viele können mit?", "titel", { fill: fragen ? INK3 : INK }) +
      AB.t(R, 457 + o, fragen ? "Bei einer Idee zählt die App selbst." : zurZahl, "klein", { fill: INK3 }) +
      (fragen ? "" : gut.zahl ? ok(442 + o) : AB.ring(RE - 10, 442 + o, 9)) +
      AB.t(R, 500 + o, vonAndern.length ? "Ein Bild dazu · Fotos vom Ort" : "Ein Bild dazu", "titel") +
      fotos
        .map((f, i) =>
          (f.m
            ? AB.bild(stillOf(f.m), k3x(i), 512 + o, K3, 128)
            : AB.flaeche(k3x(i), 512 + o, K3, 128, AB.SOFT, { r: 12, amp: 0.5 }) + AB.ikon("foto", k3x(i) + K3 / 2, 512 + o + 56, 26)) +
          AB.t(k3x(i), 660 + o, f.wer, "klein", { fill: INK3 }),
        )
        .join("") +
      (gewaehlt ? AB.rahmen(k3x(fotos.indexOf(gewaehlt)) + 1.2, 513.2 + o, K3 - 2.4, 125.6, { r: 11, w: M.strich.zeichen, seed: `s${k3x(fotos.indexOf(gewaehlt))},512,${K3},128` }) : "") +
      (auswahl.stand === MOMENT ? wartetSatz(R, 694 + o, MOMENT, "klein", { fill: INK }) : AB.t(R, 694 + o, auswahl.stand || (gewaehlt?.art === "eigen" ? "Dein Foto. Alle sehen es bei der Einladung." : vomOrt ? "Foto vom Ort, nicht von diesem Treffen." : "Ein freies Bild, es zeigt nicht deinen Ort."), "klein", { stark: true })) +
      AB.t(R, 712 + o, gewaehlt?.art === "eigen" ? "Tipp nochmals darauf für ein anderes." : vomOrt ? "Mit Namen, und nur, wenn es erlaubt wurde." : "Lieber ein eigenes? Tipp auf «Eigenes Foto».", "klein", { fill: INK3 })) +
      // Runde 13 bis 15 (simuliert): «Die grauen Kästen unten wirken wie ein Formular, lieber Zeichen.» Jetzt eine Reihe runder
      // Zeichen; gewählt ist dunkel mit Haken. Darunter ein einziger Satz, was die Wahl heisst.
      wahl
        .map((z, i) => {
          const x = wahlX(i), y = WAHL_Y + o, an = z.an, aus = z.aus;
          const kreis = an ? dot(x, y, 30, INK, `wk${i}`) : `<circle cx="${x}" cy="${y}" r="29" fill="${AB.SOFT}" stroke="${INK3}" stroke-width="1.6" stroke-dasharray="5 5"/>`;
          const c = an ? GRUND : INK2;
          const zeichen =
            z.k === "ihr"
              ? [[-8, 4], [8, 4], [0, -8]].map(([dx, dy], j) => dot(x + dx, y + dy, 6, c, `wi${j}`)).join("")
              : z.k === "fragen"
                ? AB.t(x, y + 10, "?", "zahl", { fill: c, anchor: "middle" })
                : AB.t(x, y + 5, z.zeichen, "text", { fill: c, anchor: "middle", stark: true });
          return (
            `<g${aus ? ' opacity="0.38"' : ""}>` +
            kreis +
            zeichen +
            (an ? dot(x + 23, y - 22, 11, GRUND, `wo${i}`) + dot(x + 23, y - 22, 9, GRUEN, `wg${i}`) + AB.ikon("haken", x + 23, y - 22, 11, { c: WHITE, w: 2.4 }) : "") +
            AB.t(x, y + 50, z.wort, "klein", { anchor: "middle", stark: true, fill: an ? INK : INK2 }) +
            "</g>"
          );
        })
        .join("") +
      AB.t(M.B / 2, WAHL_Y + 76 + o, wahlSatz, "klein", { anchor: "middle", fill: INK3 }) +
      "</g>"
    );
  }, [offen, anfaenge, V, bergF, zahl, gut.was, gut.wann, gut.wo, gut.zahl, zurZahl, vomOrt, fotos, gewaehlt, vonAndern, auswahl.stand, o, blobs, fragen, kannFragen, s.alter, nurGruppe, mitGruppe, privat, WAHL_Y, wahlSatz]);

  // Auf dem farbigen Berg schreiben die Felder in seiner Schrift; ohne Farbe in der Tinte der App.
  const bergStil = { textAlign: "center", ...(bergF ? { color: bergF.fg, "--ph": bergF.fg2 } : { color: "#FFFFFF", "--ph": "rgba(255, 255, 255, 0.78)" }) } as CSSProperties;

  const los = () => {
    if (!fertig) {
      if (!gut.zahl && gut.was && gut.wann && gut.wo) zahlFeld.current?.focus();
      else text.current?.focus();
      return;
    }
    const tag = addDays(now, zeit.dayOffset ?? 0), min = zeit.minutes ?? 0;
    const start = atTime(tag, Math.floor(min / 60), min % 60);
    const ort = woWert.trim();
    if (fragen) {
      if (laeuft) return;
      setLaeuft(true);
      void ideenOf(app)
        .propose({
          title: wasWert.trim(),
          start,
          durationMin: zeit.endMinutes !== null ? zeit.endMinutes - min : 120,
          place: ort,
          region: regionOf(ort, w.users[ME]?.region ?? ""),
          cover: titelbild,
        })
        .then((r) => {
          setLaeuft(false);
          if (!r.ok) return app.notice.say(r.error);
          app.notice.say(`Deine Idee steht in der Woche. Ab ${IDEE_AB} Leuten wird es ein Treffen.`);
          nav.pop();
        });
      return;
    }
    const m = createMeetup(app, {
      title: wasWert.trim(),
      start,
      durationMin: zeit.endMinutes !== null ? zeit.endMinutes - min : 120,
      place: ort,
      region: regionOf(ort, w.users[ME]?.region ?? ""),
      capacity: zahl + 1,
      cover: titelbild,
      fuer: mitGruppe && nurGruppe ? s.alter : undefined,
      privat,
    });
    if (!m) return;
    // Gleich teilen, noch im selben Tipp: Sonst lässt das Gerät das Teilen nicht zu.
    if (privat && app.remote) void treffenTeilen(app, m);
    // Ohne Server sieht die Einladung niemand sonst: Das sagt die App gleich, nicht erst in den Bildnachweisen.
    if (!app.remote) app.notice.say("Vorschau: Deine Einladung bleibt auf diesem Gerät.");
    nav.replace({ k: "treffen", id: m.id, neu: true });
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">Einladen. Schreib einen Satz: was, wann und wo.</h1>
      <Szene html={html} h={H} />
      <Tipp x={RE - 100} y={M.rubrikY - 30} w={108} label="Abbrechen" onTap={() => nav.pop()} />
      <div className="rolle" style={{ left: 0, top: OBEN, width: M.B, height: BOGEN_H }} onScroll={(e) => setGerollt(e.currentTarget.scrollTop > 2)}>
        <div className="inhalt" style={{ height: Math.max(BOGEN, BOGEN_H) }}>
          <Szene html={bogen} h={Math.max(BOGEN, BOGEN_H)} />
          <textarea ref={text} className="feld" style={{ left: R + 16, top: 107 + o, width: BR - 32, height: 80, lineHeight: "20px" }} value={satz} onChange={(e) => setSatz(e.target.value)} placeholder={BEISPIEL} aria-label="Dein Satz: was, wann und wo" maxLength={240} />
          <Tipp cx={RE - 22} cy={181 + o} w={44} h={44} label="Diktieren: Das Mikrofon deiner Tastatur schreibt in dieses Feld." onTap={() => text.current?.focus()} />
          <Feld x={BCX - 84} y={BODEN - 100 + o} w={168} h={36} wert={wannWert} onWert={setWann} label="Wann" leer="Wann?" art="feld--titel feld--berg" max={40} stil={bergStil} />
          <Feld x={BCX - 104} y={BODEN - 68 + o} w={208} h={30} wert={wasWert} onWert={setWas} label="Was" leer="Was macht ihr?" art="feld--stark feld--berg" max={60} stil={bergStil} />
          <Feld x={BCX - 116} y={BODEN - 40 + o} w={232} h={28} wert={woWert} onWert={setWo} label="Wo" leer="Wo?" art="feld--klein feld--berg" max={80} stil={bergStil} />
          {!fragen && offen && (
          <Feld
            x={RE - 84}
            y={442 + V + o - 20}
            w={56}
            h={40}
            wert={plaetzeWert}
            onWert={(v) => setPlaetze(v.replace(/\D/g, "").slice(0, 2))}
            label={`Wie viele können mit? Höchstens ${SEATS_MAX}. ${zurZahl}`}
            leer="Zahl"
            art="feld--titel"
            zahl
            feldRef={(el) => (zahlFeld.current = el)}
            stil={{ textAlign: "right" }}
          />
          )}
          {wahl.map((z, i) => (
            <Tipp key={z.k} x={wahlX(i) - BR / wahl.length / 2} y={WAHL_Y + V + o - 36} w={BR / wahl.length} h={100} an={z.an} label={z.label} onTap={z.tun} />
          ))}
          {!offen &&
            ANFAENGE.map((wort, i) => (
              <Tipp key={wort} x={anfX(i) - ANF_B / 2} y={anfY(i) + V + o - 42} w={ANF_B} h={ANF_ZEILE} label={`Mit «${wort}» anfangen`} onTap={() => anfangen(wort)} />
            ))}
          {offen && fotos.map((f, i) => (
            <Tipp
              key={i}
              x={k3x(i)}
              y={512 + V + o}
              w={K3}
              h={128}
              an={f === gewaehlt}
              label={f.art === "eigen" ? (f.m ? "Dein Foto. Tippen, um ein anderes zu wählen." : "Eigenes Foto wählen") : `${f.art === "ort" ? "Foto vom Ort" : "Freies Bild"}: ${f.wer}`}
              onTap={() => (f.art === "eigen" && (!f.m || f === gewaehlt) ? auswahl.oeffne() : setFoto(i))}
            />
          ))}
          {auswahl.feld}
        </div>
      </div>
      <Tipp x={R - 8} y={M.hauptOhneY + dy - 28} w={BR + 16} label={fragen ? `Fragen, wer will. Ab ${IDEE_AB} Leuten wird es ein Treffen.` : "Einladen"} onTap={los} />
      <Heim />
    </div>
  );
}
