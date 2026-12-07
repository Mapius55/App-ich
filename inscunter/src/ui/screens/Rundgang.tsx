// Der Rundgang nach dem Erstellen des Kontos: fünf kurze Schritte, einer je Ort und einer fürs Zeigen.
// Jeder Schritt wechselt an den Ort, von dem er spricht, und zieht einen Kreis um dessen Zeichen:
// dieselbe Bewegung wie der Kreis auf einem Bild (in 0,3 Sekunden gezogen). Man kann ihn jederzeit überspringen.
// Läuft inscunter noch im Browser, sagt ein letzter Schritt, wie sie auf den Home-Bildschirm kommt.

import { useEffect, useMemo, useRef, useState } from "react";
import { setTourDone } from "../../app/actions";
import { LEISTE, ORT, Szene, Tipp, useApp, useBuehne, useNav, useRuhig, useSzene } from "../basis";
import { AB, INK, INK2, INK3, M, R, RE, WHITE, dot, type ZeichenName, knopf, FLAECHE } from "../z";
import { heim, useHeim, type HeimWeg } from "../heim";
import { PLUS_X } from "./Start";
import { WORT_HUB, useMitWort } from "../orte";

interface Schritt {
  ort: number;
  /** Fehlt das Zeichen, zieht sich kein Kreis: Der Schritt spricht von nichts auf dem Bildschirm. */
  zeichen?: ZeichenName;
  titel: string;
  zeilen: [string, string];
  /** Der Kreis sitzt oben am Plus statt in der Leiste. */
  oben?: boolean;
}

const SCHRITTE: Schritt[] = [
  { ort: ORT.start, zeichen: "haus", titel: "Start", zeilen: ["Was heute los ist: Spuren, die nächsten", "Treffen und Einblicke aus deiner Gegend."] },
  { ort: ORT.entdecken, zeichen: "spiel", titel: "Umschau", zeilen: ["Ein Einblick füllt den ganzen Bildschirm.", "Nach oben wischen bringt den nächsten."] },
  { ort: ORT.treffen, zeichen: "berg", titel: "Treffen", zeilen: ["Deine Woche. Sag zu, wo du mitkommst,", "oder lade selbst ein: Ein Satz genügt."] },
  { ort: ORT.ich, zeichen: "kreis", titel: "Ich", zeilen: ["Jedes Treffen wird ein Gipfel in deiner", "Bergkette. Hier liegt auch dein Notizbuch."] },
  { ort: ORT.start, zeichen: "plus", titel: "Zeigen", zeilen: ["Mit dem Plus zeigst du Fotos und Videos:", "als Einblick oder als Spur für 24 Stunden."], oben: true },
];

/** Der letzte Schritt im Browser: je nach Gerät ein anderer Weg auf den Home-Bildschirm. */
const ALS_APP: Record<Exclude<HeimWeg, "app">, [string, string]> = {
  knopf: ["Leg inscunter zu deinen Apps. Dann öffnet", "sie sich mit einem Tipp, ohne Browser."],
  teilen: ["Tippe in Safari auf «Teilen», dann auf", "«Zum Home-Bildschirm». Dann ist sie eine App."],
  menue: ["Wähle im Menü des Browsers «App", "installieren». Dann liegt sie bei deinen Apps."],
};

/** Die Karte steht über der Leiste. */
const KARTE_Y = 548, KARTE_H = 204;

export function Rundgang() {
  const app = useApp();
  const nav = useNav();
  const { H, dy } = useBuehne();
  const ruhig = useRuhig();
  const [i, setI] = useState(0);
  const [teil, setTeil] = useState(0);
  const mitWort = useMitWort();
  const weg = useHeim();
  // Der Weg steht beim ersten Schritt fest: Die Zahl der Punkte ändert sich unterwegs nicht mehr, nur der Satz.
  const [mitApp] = useState(weg !== "app");
  const schritte = useMemo<Schritt[]>(() => {
    // Wer mit Maus und Tasten da ist, wischt nicht: Dort steht die Taste.
    const tasten = typeof matchMedia === "function" && !matchMedia("(pointer: coarse)").matches;
    const basis = tasten ? SCHRITTE.map((x): Schritt => (x.ort === ORT.entdecken ? { ...x, zeilen: [x.zeilen[0], "Die Pfeiltaste nach unten bringt den nächsten."] } : x)) : SCHRITTE;
    return mitApp ? [...basis, { ort: ORT.start, titel: "Als App", zeilen: ALS_APP[weg === "app" ? "menue" : weg] }] : basis;
  }, [mitApp, weg]);
  const sch = schritte[i];
  const letzter = i === schritte.length - 1;
  /** Der Browser kann die App selbst ablegen: Dann tut es der Knopf. */
  const ablegen = letzter && mitApp && weg === "knopf";

  // Der Ort, von dem der Schritt spricht, steht dahinter.
  useEffect(() => {
    nav.go(sch.ort, true);
  }, [sch.ort, nav]);

  // Der Kreis zieht sich in 0,3 Sekunden.
  useEffect(() => {
    if (ruhig) return setTeil(1);
    setTeil(0);
    const von = performance.now();
    let raf = requestAnimationFrame(function schritt(t) {
      const p = Math.min(1, (t - von) / (M.bewegung.blatt * 1000));
      setTeil(Math.round(p * 15) / 15);
      if (p < 1) raf = requestAnimationFrame(schritt);
    });
    return () => cancelAnimationFrame(raf);
  }, [i, ruhig]);

  const ende = () => {
    setTourDone(app, true);
    nav.go(ORT.start, true);
  };

  // Wer mit Tasten bedient, steht gleich in der Karte: Die Tabulatortaste geht zu «Weiter», nicht in den Bildschirm dahinter.
  const karte = useRef<HTMLDivElement>(null);
  useEffect(() => {
    karte.current?.focus({ preventScroll: true });
  }, []);

  // Mit der Tastatur: Escape überspringt, wie der Knopf.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") ende();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const html = useSzene(() => {
    const zx = sch.oben ? PLUS_X : LEISTE.xs[sch.ort], zy = sch.oben ? M.rubrikY : LEISTE.y + dy - (mitWort ? WORT_HUB : 0);
    const y = KARTE_Y + dy;
    return (
      `<rect x="0" y="0" width="${M.B}" height="${H}" fill="${AB.DUNKEL}" opacity=".62"/>` +
      // Das Zeichen, um das es geht, steht hell über dem Dunkel.
      (sch.zeichen ? AB.ikon(sch.zeichen, zx, zy, M.zeichen.mittel, { c: WHITE, w: M.strich.laut }) + AB.vKreis(zx, zy, 25, { breit: 1, teil, seed: `rg${i}` }) : "") +
      AB.flaeche(12, y, M.B - 24, KARTE_H, FLAECHE, { r: M.radius.blatt, amp: 0.8, ecke: 0.6, seed: "rundgang" }) +
      AB.t(R + 8, y + 36, "RUNDGANG", "rubrik", { fill: INK3 }) +
      // Wo bin ich: gefüllt heisst gesehen, leer heisst kommt noch.
      schritte.map((_, k) => {
        const x = RE - 12 - (schritte.length - 1 - k) * 14;
        return k <= i ? dot(x, y + 32, 3.7, INK, "rg" + k) : AB.ring(x, y + 32, 3.1, { w: 1.3, c: AB.GRAU, seed: "rg" + k });
      }).join("") +
      AB.t(R + 8, y + 72, sch.titel, "kopf") +
      AB.t(R + 8, y + 100, sch.zeilen[0], "text", { fill: INK2 }) +
      AB.t(R + 8, y + 120, sch.zeilen[1], "text", { fill: INK2 }) +
      `<g transform="translate(8 0)">${knopf(y + 164, ablegen ? "Ablegen" : letzter ? "Los" : "Weiter", undefined, { zeichen: letzter ? "haken" : "weiter" })}</g>` +
      (ablegen ? AB.t(RE - 8, y + 170, "Später", "text", { fill: INK3, anchor: "end" }) : letzter ? "" : AB.t(RE - 8, y + 170, "Überspringen", "text", { fill: INK3, anchor: "end" }))
    );
  }, [sch, schritte, i, teil, letzter, ablegen, H, dy, mitWort]);

  return (
    <div className="rundgang" ref={karte} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Rundgang, Schritt ${i + 1} von ${schritte.length}: ${sch.titel}`}>
      <Szene html={html} h={H} />
      <p className="vorlesen" role="status">{`${sch.titel}. ${sch.zeilen.join(" ")}`}</p>
      <Tipp
        x={R}
        y={KARTE_Y + dy + 136}
        w={160}
        label={ablegen ? "inscunter zu deinen Apps legen" : letzter ? "Los" : "Weiter"}
        onTap={() => {
          if (!letzter) return setI(i + 1);
          // Der Browser fragt nur aus einem Tipp heraus.
          if (ablegen) void heim.ablegen();
          ende();
        }}
      />
      {ablegen && <Tipp x={RE - 136} y={KARTE_Y + dy + 136} w={136} label="Später" onTap={ende} />}
      {!letzter && <Tipp x={RE - 136} y={KARTE_Y + dy + 136} w={136} label="Rundgang überspringen" onTap={ende} />}
    </div>
  );
}
