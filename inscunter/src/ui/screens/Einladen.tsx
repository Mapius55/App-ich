// Einladen in eigenen Worten (AB_einladen): ein Satz, daraus werden Was, Wann und Wo.
// Jede Zeile lässt sich berichtigen. Nur die Zahl der Plätze fragt die App nach.

import { useMemo, useRef, useState } from "react";
import type { Media } from "../../domain/types";
import { SEATS_MAX, guessInvite, parseWhen, regionOf, shortName, whenLine } from "../../domain/rules";
import { MONTHS, MONTHS_SHORT, atTime, addDays } from "../../domain/time";
import { createMeetup } from "../../app/actions";
import { IDEE_AB, ideenOf } from "../../app/ideen";
import { ME } from "../../domain/types";
import { Feld, Heim, Szene, Tipp, useApp, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK3, K3, M, R, RE, breite, k3x, kuerzen, stillOf, knopf } from "../z";

const BEISPIEL = "Zum Beispiel: Samstag früh Skitour auf den Dreibündenstein. Wir treffen uns 6:42 bei der Talstation Brambrüesch, zurück gegen Mittag.";

export function Einladen() {
  const app = useApp();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const [satz, setSatz] = useState("");
  // Was die Person in einer Zeile selbst berichtigt hat, gilt vor dem, was die App gelesen hat.
  const [was, setWas] = useState<string | null>(null);
  const [wann, setWann] = useState<string | null>(null);
  const [wo, setWo] = useState<string | null>(null);
  const [plaetze, setPlaetze] = useState<string | null>(null);
  const [foto, setFoto] = useState(0);
  // «Wer will auch?»: Erst eine Idee. Ab drei Leuten macht der Server ein Treffen daraus. Nur mit Server: Sonst fragt niemand.
  const kannFragen = !!app.remote;
  const [fragen, setFragen] = useState(false);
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
  const zurZahl = gut.zahl ? (sonst ? "Alles da." : "Passt.") : plaetzeWert !== "" ? `Mindestens 1, höchstens ${SEATS_MAX}.` : sonst ? "Das fehlt noch, sonst nichts." : `Eine Zahl von 1 bis ${SEATS_MAX}.`;

  // Fotos vom Ort: aus Reels, die es schon gibt. Mit Monat und Namen.
  const fotos = useMemo(() => {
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
    const reihe = [...alle.filter((x) => x.passt), ...alle.filter((x) => !x.passt)];
    const wahl: typeof alle = [];
    for (const x of reihe) if (wahl.length < 3 && !wahl.some((y) => y.von === x.von)) wahl.push(x);
    for (const x of reihe) if (wahl.length < 3 && !wahl.includes(x)) wahl.push(x);
    return wahl;
  }, [w, woWert, wasWert]);
  // «Vom Ort» steht nur da, wenn das gewählte Bild wirklich zum Ort oder zur Sache passt.
  const vomOrt = !!fotos[foto]?.passt;

  // Der Bogen liegt in einer Rolle zwischen der Rubrik und dem Knopf: Im niedrigen Fenster lässt er sich schieben,
  // der Knopf «Einladen» bleibt unten stehen. Alle Höhen in der Rolle: wie im Heft, weniger OBEN.
  const FRAGE = 750;
  const OBEN = 84, BOGEN = (kannFragen ? 812 : 724) - OBEN, BOGEN_H = M.hauptOhneY + dy - 44 - OBEN, o = -OBEN;

  const html = useSzene(
    () =>
      AB.rubrik("EINLADEN", { fill: INK3 }) +
      AB.t(RE, M.rubrikY + 2, "Abbrechen", "text", { stark: true, anchor: "end" }) +
      (gerollt ? AB.haar(0, OBEN, M.B) : "") +
      knopf(
        M.hauptOhneY + dy,
        laeuft ? "Einen Moment …" : fragen ? "Fragen, wer will" : "Einladen",
        !fertig ? "Zuerst fehlt noch etwas oben." : fragen ? `Ab ${IDEE_AB} Leuten wird es ein Treffen.` : "Dann steht dein Treffen unter «Treffen».",
        { fill: fertig && !laeuft ? INK : AB.GRAU },
      ),
    [fertig, dy, gerollt, fragen, laeuft],
  );

  const bogen = useSzene(() => {
    const z = (y: number, a: string, da: boolean) => AB.t(R, y + 5, a, "klein", { fill: INK3 }) + (da ? AB.ikon("haken", RE - 9, y, 18) : AB.ring(RE - 10, y, 7, { w: M.strich.klein, c: AB.GRAU })) + AB.haar(R, y + 28, RE);
    return (
      AB.flaeche(R, 88 + o, BR, 112, AB.SOFT) +
      AB.ikon("mikro", RE - 22, 181 + o, 18) +
      AB.t(R, 232 + o, "DARAUS GEMACHT · STIMMT ES?", "rubrik", { fill: INK3 }) +
      z(264 + o, "Was", gut.was) +
      z(320 + o, "Wann", gut.wann) +
      z(376 + o, "Wo", gut.wo) +
      AB.t(R, 438 + o, "Wie viele können mit?", "titel", { fill: fragen ? INK3 : INK }) +
      AB.t(R, 457 + o, fragen ? "Bei einer Idee zählt die App selbst." : zurZahl, "klein", { fill: INK3 }) +
      (fragen ? "" : gut.zahl ? AB.ikon("haken", RE - 9, 442 + o, 18) : AB.ring(RE - 10, 442 + o, 9)) +
      AB.t(R, 500 + o, fotos.some((f) => f.passt) ? "FOTOS VOM ORT" : "EIN BILD DAZU", "rubrik", { fill: INK3 }) +
      fotos.map((f, i) => AB.bild(stillOf(f.m), k3x(i), 512 + o, K3, 128) + AB.t(k3x(i), 660 + o, f.wer, "klein", { fill: INK3 })).join("") +
      (fotos[foto] ? AB.rahmen(k3x(foto) + 1.2, 513.2 + o, K3 - 2.4, 125.6, { r: 11, w: M.strich.zeichen, seed: `s${k3x(foto)},512,${K3},128` }) : "") +
      AB.t(R, 694 + o, vomOrt ? "Foto vom Ort, nicht von diesem Treffen." : "Ein Bild aus der App, nicht von diesem Ort.", "klein", { stark: true }) +
      AB.t(R, 712 + o, "Mit Namen, und nur, wenn es erlaubt wurde.", "klein", { fill: INK3 }) +
      (kannFragen
        ? AB.haar(R, FRAGE - 22 + o, RE) +
          AB.t(R, FRAGE + o, "Erst fragen, wer auch will", "titel") +
          AB.t(R, FRAGE + 19 + o, `Eine Idee in der Woche. Ab ${IDEE_AB} Leuten ein Treffen.`, "klein", { fill: INK3 }) +
          (fragen ? AB.ikon("haken", RE - 9, FRAGE + 4 + o, 18) : AB.ring(RE - 10, FRAGE + 4 + o, 9))
        : "")
    );
  }, [gut.was, gut.wann, gut.wo, gut.zahl, zurZahl, vomOrt, fotos, foto, o, blobs, fragen, kannFragen]);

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
          cover: fotos[foto]?.m ?? { kind: "photo", url: "r02.jpg", credit: "r02" },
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
      cover: fotos[foto]?.m ?? { kind: "photo", url: "r02.jpg", credit: "r02" },
    });
    if (!m) return;
    // Ohne Server sieht die Einladung niemand sonst: Das sagt die App gleich, nicht erst in den Bildnachweisen.
    if (!app.remote) app.notice.say("Vorschau: Deine Einladung bleibt auf diesem Gerät.");
    nav.replace({ k: "treffen", id: m.id });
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
          <Feld x={88} y={264 + o - 18} w={RE - 88 - 28} h={36} wert={wasWert} onWert={setWas} label="Was" leer="fehlt noch" art="feld--stark" max={60} />
          <Feld x={88} y={320 + o - 18} w={RE - 88 - 28} h={36} wert={wannWert} onWert={setWann} label="Wann" leer="Tag und Zeit fehlen noch" art="feld--stark" max={40} />
          <Feld x={88} y={376 + o - 18} w={RE - 88 - 28} h={36} wert={woWert} onWert={setWo} label="Wo" leer="fehlt noch" art="feld--stark" max={80} />
          {!fragen && (
          <Feld
            x={RE - 84}
            y={442 + o - 20}
            w={56}
            h={40}
            wert={plaetzeWert}
            onWert={(v) => setPlaetze(v.replace(/\D/g, "").slice(0, 2))}
            label={`Wie viele können mit? Eine Zahl von 1 bis ${SEATS_MAX}. ${zurZahl}`}
            leer="Zahl"
            art="feld--titel"
            zahl
            feldRef={(el) => (zahlFeld.current = el)}
            stil={{ textAlign: "right" }}
          />
          )}
          {kannFragen && <Tipp x={R - 8} y={FRAGE - 22 + o} w={BR + 16} h={52} an={fragen} label={`Erst fragen, wer auch will. Ab ${IDEE_AB} Leuten wird es ein Treffen.`} onTap={() => setFragen(!fragen)} />}
          {fotos.map((f, i) => (
            <Tipp key={i} x={k3x(i)} y={512 + o} w={K3} h={128} an={i === foto} label={`${f.passt ? "Foto vom Ort" : "Bild dazu"}: ${f.wer}`} onTap={() => setFoto(i)} />
          ))}
        </div>
      </div>
      <Tipp x={R - 8} y={M.hauptOhneY + dy - 28} w={BR + 16} label={fragen ? `Fragen, wer will. Ab ${IDEE_AB} Leuten wird es ein Treffen.` : "Einladen"} onTap={los} />
      <Heim />
    </div>
  );
}
