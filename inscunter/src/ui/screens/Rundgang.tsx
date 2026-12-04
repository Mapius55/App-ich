// Der Rundgang nach dem Erstellen des Kontos: fünf kurze Schritte, einer je Ort und einer fürs Zeigen.
// Jeder Schritt wechselt an den Ort, von dem er spricht, und zieht einen Kreis um dessen Zeichen:
// dieselbe Bewegung wie der Kreis auf einem Bild (in 0,3 Sekunden gezogen). Man kann ihn jederzeit überspringen.

import { useEffect, useState } from "react";
import { setTourDone } from "../../app/actions";
import { LEISTE, ORT, Szene, Tipp, useApp, useBuehne, useNav, useRuhig, useSzene } from "../basis";
import { AB, INK, INK2, INK3, M, R, RE, WHITE, dot, type ZeichenName } from "../z";
import { PLUS_X } from "./Start";

interface Schritt {
  ort: number;
  zeichen: ZeichenName;
  titel: string;
  zeilen: [string, string];
  /** Der Kreis sitzt oben am Plus statt in der Leiste. */
  oben?: boolean;
}

const SCHRITTE: Schritt[] = [
  { ort: ORT.start, zeichen: "haus", titel: "Start", zeilen: ["Was heute los ist: Stories, die nächsten", "Treffen und Beiträge aus deiner Gegend."] },
  { ort: ORT.entdecken, zeichen: "spiel", titel: "Entdecken", zeilen: ["Ein Reel füllt den ganzen Bildschirm.", "Nach oben wischen bringt das nächste."] },
  { ort: ORT.treffen, zeichen: "berg", titel: "Treffen", zeilen: ["Deine Woche. Sag zu, wo du mitkommst,", "oder lade selbst ein: Ein Satz genügt."] },
  { ort: ORT.ich, zeichen: "kreis", titel: "Ich", zeilen: ["Jedes Treffen wird ein Gipfel in deiner", "Bergkette. Hier liegt auch dein Notizbuch."] },
  { ort: ORT.start, zeichen: "plus", titel: "Zeigen", zeilen: ["Mit dem Plus zeigst du Fotos und Videos:", "als Beitrag oder als Story für 24 Stunden."], oben: true },
];

/** Die Karte steht über der Leiste. */
const KARTE_Y = 548, KARTE_H = 204;

export function Rundgang() {
  const app = useApp();
  const nav = useNav();
  const { H, dy } = useBuehne();
  const ruhig = useRuhig();
  const [i, setI] = useState(0);
  const [teil, setTeil] = useState(0);
  const sch = SCHRITTE[i];
  const letzter = i === SCHRITTE.length - 1;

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

  const html = useSzene(() => {
    const zx = sch.oben ? PLUS_X : LEISTE.xs[sch.ort], zy = sch.oben ? M.rubrikY : LEISTE.y + dy;
    const y = KARTE_Y + dy;
    return (
      `<rect x="0" y="0" width="${M.B}" height="${H}" fill="${AB.DUNKEL}" opacity=".62"/>` +
      // Das Zeichen, um das es geht, steht hell über dem Dunkel.
      AB.ikon(sch.zeichen, zx, zy, M.zeichen.mittel, { c: WHITE, w: M.strich.laut }) +
      AB.vKreis(zx, zy, 25, { breit: 1, teil, seed: `rg${i}` }) +
      AB.flaeche(12, y, M.B - 24, KARTE_H, WHITE, { r: M.radius.blatt, amp: 0.8, ecke: 0.6, seed: "rundgang" }) +
      AB.t(R + 8, y + 36, "RUNDGANG", "rubrik", { fill: INK3 }) +
      // Wo bin ich: gefüllt heisst gesehen, leer heisst kommt noch.
      SCHRITTE.map((_, k) => {
        const x = RE - 12 - (SCHRITTE.length - 1 - k) * 14;
        return k <= i ? dot(x, y + 32, 3.7, INK, "rg" + k) : AB.ring(x, y + 32, 3.1, { w: 1.3, c: AB.GRAU, seed: "rg" + k });
      }).join("") +
      AB.t(R + 8, y + 72, sch.titel, "kopf") +
      AB.t(R + 8, y + 100, sch.zeilen[0], "text", { fill: INK2 }) +
      AB.t(R + 8, y + 120, sch.zeilen[1], "text", { fill: INK2 }) +
      `<g transform="translate(8 0)">${AB.knopf(y + 164, letzter ? "Los" : "Weiter", undefined, { zeichen: letzter ? "haken" : "weiter" })}</g>` +
      (letzter ? "" : AB.t(RE - 8, y + 170, "Überspringen", "text", { fill: INK3, anchor: "end" }))
    );
  }, [sch, i, teil, letzter, H, dy]);

  return (
    <div className="rundgang" role="dialog" aria-modal="true" aria-label={`Rundgang, Schritt ${i + 1} von ${SCHRITTE.length}: ${sch.titel}`}>
      <Szene html={html} h={H} />
      <p className="vorlesen" role="status">{`${sch.titel}. ${sch.zeilen.join(" ")}`}</p>
      <Tipp x={R} y={KARTE_Y + dy + 136} w={160} label={letzter ? "Los" : "Weiter"} onTap={() => (letzter ? ende() : setI(i + 1))} />
      {!letzter && <Tipp x={RE - 136} y={KARTE_Y + dy + 136} w={136} label="Rundgang überspringen" onTap={ende} />}
    </div>
  );
}
