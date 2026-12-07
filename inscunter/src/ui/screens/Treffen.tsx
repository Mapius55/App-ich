// Der Ort «Treffen»: deine Woche (AB_woche), ein Treffen (AB_ski, AB_ton), der Weg dorthin (AB_hinkommen)
// und die Frage danach (AB_danach). Jeder Bildschirm ist so gesetzt wie im Heft «Gestaltungsprinzipien».

import { useEffect, useMemo, useState } from "react";
import type { Id, LineForm, Meetup, Page } from "../../domain/types";
import { ME } from "../../domain/types";
import { initials, isUpcoming, placesLeft, placesLine } from "../../domain/rules";
import { MIN, WEEKDAYS, addDays, dayKey, fmtDay, fmtRelDay, fmtStamp, fmtTime, fmtWhen, startOfDay, weekdayIndex } from "../../domain/time";
import { answerAfter, cancelMeetup, join, leave, setStop, toggleSaveMeetup } from "../../app/actions";
import { DEFAULT_STOP } from "../../app/state";
import { myPages, upcomingMeetups } from "../../app/world";
import { Feld, Heim, LEISTE, NACH_ZURUECK, Szene, Tipp, Verweis, Zurueck, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK3, M, R, RE, RED, WHITE, ZAHLWORT, breite, dot, formOf, kuerzen, stillOf, yAt } from "../z";

const vorname = (name: string) => name.trim().split(/\s+/)[0] ?? "";

// ====================== Deine Woche ======================

export function Woche() {
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const gast = !s.account;
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);

  const { kopf, meins, tage } = useMemo(() => {
    const kommende = upcomingMeetups(w, now);
    const mein = kommende.find((m) => m.attendeeIds.includes(ME));
    const offen = kommende.filter((m) => !m.attendeeIds.includes(ME) && placesLeft(m) > 0);
    const heute = startOfDay(now);
    return {
      meins: !!mein,
      kopf: mein ?? offen[0] ?? kommende[0],
      tage: Array.from({ length: 7 }, (_, i) => {
        const d = addDays(heute, i), key = dayKey(d);
        return { d, liste: offen.filter((m) => dayKey(new Date(m.start)) === key) };
      }),
    };
  }, [w, now]);
  const tag = gewaehlt ?? Math.max(0, tage.findIndex((t) => t.liste.length > 0));
  const liste = tage[tag].liste;

  // Im niedrigen Fenster gibt das Bild oben Platz ab, damit die Liste mehr als eine Zeile zeigt.
  const ab = Math.max(-90, Math.min(0, dy));
  const KOPF = 336 + ab, LISTE = 448 + ab, LISTE_H = M.hauptY + dy - 36 - LISTE;
  const h = Math.max(LISTE_H, liste.length * 80 + 8);

  const oben = useSzene(() => {
    let kopfTeil = "";
    if (kopf) {
      const wann = new Date(kopf.start), d = AB.linie(formOf(kopf.form), 150, 366, KOPF - 30, 120 + ab * 0.55);
      const leute = kopf.attendeeIds.filter((id) => id !== ME).slice(0, 3);
      kopfTeil =
        AB.kopfbild(stillOf(kopf.cover), KOPF, AB.dach({ voll: 142, aus: 236 }) + AB.hauch(KOPF - 52, KOPF + 4, 0, 0.25)) +
        AB.rubrik(meins ? "DEIN NÄCHSTES" : "DAS NÄCHSTE OFFENE", { fill: WHITE }) +
        AB.t(R, 112, gast ? fmtDay(wann) : fmtStamp(wann), "zahl", { fill: WHITE }) +
        AB.t(R, 134, kuerzen(`${kopf.title} · ${fmtRelDay(wann, now)}`, "klein", BR), "klein", { fill: WHITE }) +
        AB.zug(d) +
        leute.map((id, i) => AB.mensch(172 + i * 24, yAt(d, 172 + i * 24) - 13, gast ? "" : initials(w.users[id]?.name ?? ""), { r: 9 })).join("") +
        (meins ? dot(178 + leute.length * 24, yAt(d, 178 + leute.length * 24) - 13, 9, RED, "wo") : "");
    } else {
      kopfTeil = AB.rubrik("TREFFEN", { fill: INK3 }) + AB.t(R, 112, "Noch nichts geplant.", "kopf");
    }
    return (
      kopfTeil +
      AB.t(R, KOPF + 40, "OFFEN IN DEINER GEGEND", "rubrik", { fill: INK3 }) +
      AB.ikon("lupe", RE - 12, KOPF + 36, 24) +
      tage
        .map((t, i) => {
          const x = R + ((i + 0.5) * BR) / 7, a = i === tag;
          return (
            AB.t(x, KOPF + 74, WEEKDAYS[weekdayIndex(t.d)].toUpperCase(), "rubrik", { anchor: "middle", fill: a ? INK : INK3 }) +
            AB.t(x, KOPF + 93, t.liste.length ? String(t.liste.length) : "–", "klein", { anchor: "middle", stark: a, fill: a ? INK : INK3 }) +
            (a ? AB.strecke(x - 10, KOPF + 102, x + 10, KOPF + 102, { w: 2.4, wackel: 0.2 }) : "")
          );
        })
        .join("") +
      AB.haar(R, LISTE, RE) +
      AB.knopf(M.hauptY + dy, "Selbst einladen", "Schreib in einem Satz, was du vorhast.", { zeichen: "plus" })
    );
  }, [kopf, meins, tage, tag, gast, now, dy, ab, blobs, w.users]);

  const zeilen = useSzene(
    () =>
      liste.length === 0
        ? AB.t(R, 40, "An diesem Tag ist nichts offen.", "text", { fill: INK3 })
        : liste
            .map((m, i) => {
              const y = 44 + i * 80, wann = new Date(m.start), leute = m.attendeeIds.slice(0, 3), tx = gast ? 96 : 152;
              const frei = placesLeft(m);
              return (
                AB.bild(stillOf(m.cover), R, y - 28, 56, 56) +
                (gast ? "" : AB.t(96, y - 3, fmtTime(wann), "titel")) +
                AB.t(tx, y - 3, kuerzen(m.title, "text", RE - tx - leute.length * 14 - 12, true), "text", { stark: true }) +
                AB.t(tx, y + 16, `${kuerzen(gast ? m.region : m.place, "klein", RE - tx - breite(` · ${frei} frei`, "klein"))} · ${frei} frei`, "klein", { fill: INK3 }) +
                leute.map((id, k) => AB.mensch(RE - 8 - (leute.length - 1 - k) * 14, y - 8, gast ? "" : initials(w.users[id]?.name ?? ""), { r: 8, fill: INK, ink: WHITE })).join("") +
                (i < liste.length - 1 ? AB.haar(96, y + 40, RE) : "")
              );
            })
            .join(""),
    [liste, gast, blobs, w.users],
  );

  return (
    <div className="ansicht">
      <h1 className="vorlesen">Treffen. Deine Woche</h1>
      <Szene html={oben} h={H} />
      {kopf && <Tipp x={0} y={M.oben} w={M.B} h={KOPF - M.oben} label={`${meins ? "Dein nächstes Treffen" : "Das nächste offene Treffen"}: ${kopf.title}, ${fmtDay(new Date(kopf.start))}`} onTap={() => nav.push({ k: "treffen", id: kopf.id })} />}
      <Tipp cx={RE - 12} cy={KOPF + 36} label="Treffen suchen" onTap={() => nav.open({ k: "treffensuche" })} />
      {tage.map((t, i) => (
        <Tipp key={i} x={R + (i * BR) / 7} y={KOPF + 56} w={BR / 7} h={56} an={i === tag} label={`${fmtDay(t.d)}: ${t.liste.length} offen`} onTap={() => setGewaehlt(i)} />
      ))}
      <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
        <div className="inhalt" style={{ height: h }}>
          <Szene html={zeilen} h={h} />
          {liste.map((m, i) => (
            <Tipp key={m.id} x={R} y={4 + i * 80} w={BR} h={80} label={`${m.title}, ${gast ? "" : fmtTime(new Date(m.start))}, ${placesLeft(m)} frei`} onTap={() => nav.push({ k: "treffen", id: m.id })} />
          ))}
        </div>
      </div>
      <Tipp x={R - 8} y={M.hauptY + dy - 28} w={300} label="Selbst einladen. Schreib in einem Satz, was du vorhast." onTap={() => nav.tun(() => nav.push({ k: "einladen" }))} />
    </div>
  );
}

// ====================== Ein Treffen ======================

/** Wo die Linie steht und wo die Menschen darauf: je nach Form, wie im Heft gezeichnet. */
function lage(form: LineForm) {
  if (form === "ski") return { x0: 24, x1: 366, hh: 220, start: 70, schritt: 26 };
  if (form === "g") return { x0: 70, x1: 320, hh: 190, start: 122, schritt: 26 };
  return { x0: 96, x1: 294, hh: 170, start: 148, schritt: 22 };
}

export function Treffen({ id }: { id: Id }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const m = w.meetups[id];
  const gast = !s.account;
  const dabei = !!m && m.attendeeIds.includes(ME);
  const kommt = !!m && isUpcoming(m, now);
  const voll = !!m && placesLeft(m) === 0;
  const gemerkt = s.savedMeetups.includes(id);
  // Wer zugesagt hat, kann absagen. Wer einlädt, sagt das ganze Treffen ab: mit einer Rückfrage, weil es für alle wegfällt.
  const meins = !!m && m.hostId === ME;
  const absagen = dabei && kommt;
  // Nachrichten gibt es nur mit dem Server: Die Beispiel-Welt auf dem Gerät hat niemanden, der antwortet.
  const inRunde = !!m && !gast && !!app.remote && !m.sample && (dabei || meins);
  const [sicher, setSicher] = useState(false);
  useEffect(() => {
    if (!sicher) return;
    const t = setTimeout(() => setSicher(false), 6000);
    return () => clearTimeout(t);
  }, [sicher]);
  const absageWort = sicher ? "Wirklich absagen" : "Absagen";
  const absageB = Math.ceil(breite(absageWort, "text", true));

  const html = useSzene(() => {
    if (!m) return AB.t(R + NACH_ZURUECK, M.rubrikY, "TREFFEN", "rubrik", { fill: INK3 }) + AB.t(R, 112, "Dieses Treffen gibt es nicht mehr.", "titel");
    const g = lage(m.form), base = 500 + dy, d = AB.linie(formOf(m.form), g.x0, g.x1, base, g.hh), wann = new Date(m.start);
    const andere = m.attendeeIds.filter((x) => x !== ME).slice(0, 6);
    const y = M.hauptY + dy;
    const haupt = !kommt
      ? AB.t(R, y + 6, "Das Treffen ist vorbei.", "titel", { fill: INK3 })
      : dabei
        ? AB.knopf(y, "Hinkommen", m.sample ? "Du bist dabei. Beispiel: findet nicht statt." : "Du bist dabei.")
        : voll
          ? AB.ring(R + 16, y, 14.8, { c: AB.GRAU }) + AB.t(R + 48, y - 3, "Voll", "titel", { fill: INK3 }) + AB.t(R + 48, y + 15, "Kein Platz mehr frei.", "klein", { fill: INK3 })
          : dot(R + 16, y, 16, RED, "ab" + m.title) + AB.t(R + 48, y - 3, "Ich komm mit", "titel") + AB.t(R + 48, y + 15, m.sample ? "Beispiel: findet nicht statt." : placesLine(m), "klein", { fill: INK3 });
    return (
      AB.kopfbild(stillOf(m.cover), 556 + dy, AB.dach() + AB.hauch(396 + dy, 560 + dy, 0, 0.3)) +
      AB.t(R + NACH_ZURUECK, M.rubrikY, kuerzen(`${m.sample ? "Beispiel · " : ""}${m.group}`.toUpperCase(), "rubrik", BR - 40 - NACH_ZURUECK), "rubrik", { fill: WHITE }) +
      AB.zug(d) +
      andere.map((pid, i) => AB.mensch(g.start + i * g.schritt, yAt(d, g.start + i * g.schritt) - 15, gast ? "" : initials(w.users[pid]?.name ?? ""))).join("") +
      (dabei ? dot(g.start + andere.length * g.schritt, yAt(d, g.start + andere.length * g.schritt) - 15, 10, RED, "ich" + m.id) : "") +
      AB.t(R, 592 + dy, kuerzen(m.title, "titel", BR - (absagen ? absageB + 20 : 0)), "titel") +
      (absagen ? AB.t(RE, 592 + dy, absageWort, "text", { stark: true, anchor: "end" }) : "") +
      AB.t(R, 628 + dy, gast ? fmtDay(wann) : fmtWhen(wann), "zahl") +
      AB.t(R, 654 + dy, kuerzen(gast ? m.region : m.place, "text", BR, true), "text", { stark: true }) +
      AB.t(R, 674 + dy, gast ? "Mit einem Konto siehst du Zeit, Ort und wer kommt." : sicher ? "Das Treffen fällt dann für alle weg." : kuerzen(m.facts || (meins && kommt ? `Du lädst ein. ${placesLine(m)}.` : ""), "klein", BR), "klein", { fill: sicher ? INK : INK3, stark: sicher }) +
      haupt +
      // Wer zugesagt hat, ist in der Runde: die Sprechblase daneben führt in ihr Gespräch.
      (inRunde ? AB.ikon("blase", RE - 68, y, 24) : "") +
      AB.ikon("merken", RE - 12, y, 24, { voll: gemerkt })
    );
  }, [m, gast, dabei, kommt, voll, gemerkt, absagen, absageWort, absageB, sicher, meins, dy, blobs, w.users, inRunde]);

  const mit = () => {
    if (join(app, id) === "dabei") nav.push({ k: "hinkommen", id });
  };
  // Die Menschen auf der Linie sind eine Tippfläche: Sie öffnet «Wer kommt» mit Namen.
  const andereZahl = m ? Math.min(6, m.attendeeIds.filter((x) => x !== ME).length) : 0;
  const gForm = m ? lage(m.form) : null;
  const g0 = gForm?.start ?? 0, gSchritt = gForm?.schritt ?? 0;
  const leuteY = m && gForm ? yAt(AB.linie(formOf(m.form), gForm.x0, gForm.x1, 500 + dy, gForm.hh), g0 + ((andereZahl - 1) * gSchritt) / 2) - 15 : 0;

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{m ? `${m.title}. ${m.sample ? "Beispiel-Treffen, es findet nicht statt. " : ""}${gast ? fmtDay(new Date(m.start)) : fmtWhen(new Date(m.start))}. ${gast ? m.region : m.place}. ${gast ? "" : m.facts}` : "Treffen"}</h1>
      <Szene html={html} h={H} />
      <Zurueck hell={!!m} />
      {m && kommt && (dabei || !voll) && (
        <Tipp x={R - 8} y={M.hauptY + dy - 28} w={236} label={dabei ? "Hinkommen. Du bist dabei." : `Ich komm mit. ${placesLine(m)}`} onTap={() => (dabei ? nav.push({ k: "hinkommen", id }) : nav.tun(mit))} />
      )}
      {absagen && (
        <Tipp
          x={RE - absageB - 12}
          y={592 + dy - 34}
          w={absageB + 20}
          label={meins ? (sicher ? "Wirklich absagen: Das Treffen fällt für alle weg" : "Dein Treffen absagen") : "Absagen: Du kommst doch nicht"}
          onTap={() => {
            if (!meins) return leave(app, id);
            if (!sicher) return setSicher(true);
            if (cancelMeetup(app, id)) {
              app.notice.say("Dein Treffen ist abgesagt.");
              nav.pop();
            }
          }}
        />
      )}
      {m && !gast && andereZahl > 0 && <Tipp x={g0 - 28} y={leuteY - 28} w={Math.max(56, andereZahl * gSchritt + 30)} h={56} label={`Wer kommt: ${andereZahl === 1 ? "eine Person" : `${andereZahl} Leute`} ansehen`} onTap={() => nav.open({ k: "dabei", meetupId: id })} />}
      {m && <Tipp cx={RE - 12} cy={M.hauptY + dy} label="Treffen merken" an={gemerkt} onTap={() => nav.tun(() => toggleSaveMeetup(app, id))} />}
      {inRunde && <Tipp cx={RE - 68} cy={M.hauptY + dy} label="Gespräch der Runde" onTap={() => nav.open({ k: "gespraech", key: `t:${id}` })} />}
    </div>
  );
}

// ====================== Hinkommen ======================

/** Die Zeiten sind ein Beispiel: Sie rechnen vom Beginn zurück und kommen aus keinem Fahrplan. */
export function Hinkommen({ id }: { id: Id }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const m = w.meetups[id];
  const [aendert, setAendert] = useState(false);
  const [halt, setHalt] = useState(s.stop);
  const X = R + 12;

  // Unter dem Bild liegt der Weg in einer Rolle: Im niedrigen Fenster lässt er sich schieben, statt hinter der Leiste zu enden.
  const WEG = 190, WEG_H = LEISTE.oben + dy - WEG, wegH = Math.max(WEG_H, 556);

  const html = useSzene(() => {
    if (!m) return AB.t(R + NACH_ZURUECK, M.rubrikY, "HINKOMMEN", "rubrik", { fill: INK3 });
    const beginn = new Date(m.start);
    return (
      AB.kopfbild(stillOf(m.cover), 176, AB.decke(0, 0, M.B, 190)) +
      // Wer eben zugesagt hat, liest zuerst, dass es gilt.
      AB.t(R + NACH_ZURUECK, M.rubrikY, `DU KOMMST MIT · ${fmtDay(beginn).toUpperCase()}`, "rubrik", { fill: WHITE }) +
      AB.t(R, 150, kuerzen(m.title, "titel", BR), "titel", { fill: WHITE })
    );
  }, [m, blobs]);

  const weg = useSzene(() => {
    if (!m) return "";
    const beginn = new Date(m.start), fahrt = m.way ?? { line: "Bus", from: s.stop, to: m.place.split(",")[0], wait: 10 };
    const t2 = new Date(beginn.getTime() - fahrt.wait * MIN), t1 = new Date(t2.getTime() - 11 * MIN), t0 = new Date(t1.getTime() - 10 * MIN);
    const andere = m.attendeeIds.filter((x) => x !== ME).slice(0, 2);
    const namen = andere.map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean);
    const stop = (y: number, zeit: string, a: string, b: string) =>
      AB.ring(X, y, 5, { fill: "#fff", seed: "h" + y }) + AB.t(60, y + 5, zeit, "text", { stark: true }) + AB.t(116, y + 5, kuerzen(a, "text", RE - 116 - 44, true), "text", { stark: true }) + (b ? AB.t(116, y + 24, kuerzen(b, "klein", RE - 116), "klein", { fill: INK3 }) : "");
    // Alle Höhen in der Rolle: wie im Heft, weniger die Höhe des Bildes.
    const o = -WEG;
    return (
      AB.t(R, 242 + o, fmtTime(t0), "zahl") +
      AB.t(116, 225 + o, "los", "titel") +
      AB.t(116, 243 + o, kuerzen(`ab ${s.stop}`, "klein", RE - 116), "klein", { fill: INK3 }) +
      AB.strecke(X, 292 + o, X, 512 + o, { w: M.strich.zeichen, wackel: 0.7, spitz: [false, false] }) +
      dot(X, 292 + o, 7, RED, "hk") +
      AB.t(60, 297 + o, fmtTime(t0), "text", { stark: true }) +
      AB.t(116, 297 + o, "zu Fuss, 10 Minuten", "text", { stark: true }) +
      stop(364 + o, fmtTime(t1), fahrt.line, `ab ${fahrt.from}`) +
      stop(438 + o, fmtTime(t2), `an ${fahrt.to}`, `${fahrt.wait} Minuten Zeit`) +
      stop(512 + o, fmtTime(beginn), m.place.split(",")[0], namen.length ? `mit ${namen.join(" und ")}` : "") +
      andere.map((x, i) => AB.mensch(RE - 8 - (andere.length - 1 - i) * 22, 508 + o, initials(w.users[x]?.name ?? ""), { r: 8, fill: INK, ink: WHITE })).join("") +
      AB.haar(R, 566 + o, RE) +
      AB.t(R, 594 + o, "Dein Einstieg", "klein", { fill: INK3 }) +
      (aendert ? "" : AB.t(R, 614 + o, kuerzen(s.stop, "text", BR - 80, true), "text", { stark: true })) +
      AB.t(RE, 614 + o, aendert ? "Fertig" : "Ändern", "text", { stark: true, anchor: "end" }) +
      AB.t(R, 633 + o, s.stop === DEFAULT_STOP ? "Angenommen. «Ändern» setzt deine Haltestelle." : "Nur die App kennt ihn.", "klein", { fill: INK3 }) +
      AB.haar(R, 654 + o, RE) +
      AB.t(R, 682 + o, "Billett", "klein", { fill: INK3 }) +
      AB.t(R, 702 + o, "Im Fahrplan der SBB öffnen", "text", { stark: true }) +
      AB.ikon("hinaus", RE - 9, 697 + o, 18) +
      AB.t(R, 730 + o, "Die Zeiten oben sind ein Beispiel, kein Fahrplan.", "klein", { fill: INK3 })
    );
  }, [m, s.stop, aendert, w.users]);

  const fertig = () => {
    setStop(app, halt);
    setAendert(false);
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{m ? `Du kommst mit. Hinkommen: ${m.title}` : "Hinkommen"}</h1>
      <Szene html={html} h={H} />
      <Zurueck hell={!!m} />
      {m && (
        <div className="rolle" style={{ left: 0, top: WEG, width: M.B, height: WEG_H }}>
          <div className="inhalt" style={{ height: wegH }}>
            <Szene html={weg} h={wegH} />
            {aendert && <Feld x={R} y={596 - WEG} w={BR - 80} h={26} wert={halt} onWert={setHalt} label="Dein Einstieg" art="feld--stark" max={60} onFertig={fertig} fokus />}
            <Tipp
              x={RE - 76}
              y={580 - WEG}
              w={84}
              label={aendert ? "Fertig" : "Einstieg ändern"}
              onTap={() => {
                if (aendert) return fertig();
                setHalt(s.stop);
                setAendert(true);
              }}
            />
            <Verweis x={R} y={668 - WEG} w={BR} h={44} href="https://www.sbb.ch/de" label="Im Fahrplan der SBB öffnen, in einem neuen Fenster" />
          </div>
        </div>
      )}
    </div>
  );
}

// ====================== Danach ======================

/** Der Satz aus dem Blatt: so viele ganze Zeilen vom Schluss her, wie auf eine Zeile passen. */
function satzAus(page: Page | undefined, platz: number): string {
  const text = page?.items.find((i) => i.kind === "text");
  if (!text || text.kind !== "text") return "";
  const zeilen = text.text.split("\n").map((z) => z.trim()).filter(Boolean);
  let satz = "";
  for (let i = zeilen.length - 1; i >= 0; i--) {
    const versuch = satz ? `${zeilen[i]} ${satz}` : zeilen[i];
    if (breite(versuch, "text", true) > platz) break;
    satz = versuch;
  }
  return satz || kuerzen(zeilen[zeilen.length - 1] ?? "", "text", platz, true);
}

export function Danach({ id }: { id: Id }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const m: Meetup | undefined = w.meetups[id];
  const page = useMemo(() => myPages(w, s, now).find((p) => p.meetupId === id), [w, s, now, id]);
  const andere = m ? m.attendeeIds.filter((x) => x !== ME) : [];
  const wer = andere.length === 0 ? "Nur du siehst es." : andere.length === 1 ? `${vorname(w.users[andere[0]]?.name ?? "")} sieht es mit deinem Namen.` : `Die ${ZAHLWORT[andere.length] ?? andere.length} sehen es mit deinem Namen.`;

  const html = useSzene(() => {
    if (!m) return "";
    const d = AB.linie("g", 70, 320, 484 + dy, 150), zeigt = andere.slice(0, 5);
    const xs = zeigt.map((_, i) => 122 + i * 26), ich = 122 + zeigt.length * 26 + 2;
    // Das Bild neben dem Satz: das zuletzt eingeklebte.
    const foto = page?.items.filter((i) => i.kind === "foto").pop();
    const bild = foto && foto.kind === "foto" ? stillOf(foto.media) : stillOf(m.cover);
    return (
      AB.kopfbild(stillOf(m.cover), 540 + dy, AB.dach() + AB.hauch(390 + dy, 544 + dy, 0, 0.3)) +
      AB.rubrik((m.after ?? `Zurück · ${m.title}`).toUpperCase(), { fill: WHITE }) +
      AB.zug(d) +
      zeigt.map((pid, i) => AB.mensch(xs[i], yAt(d, xs[i]) - 15, initials(w.users[pid]?.name ?? ""))).join("") +
      dot(ich, yAt(d, ich) - 15, 10, RED, "dn") +
      AB.t(R, 588 + dy, "Wie war’s?", "kopf") +
      AB.bild(bild, R, 608 + dy, 56, 56) +
      AB.t(96, 632 + dy, satzAus(page, RE - 96) || kuerzen(m.title, "text", RE - 96, true), "text", { stark: true }) +
      AB.t(96, 651 + dy, "Kommt in dein Notizbuch.", "klein", { fill: INK3 }) +
      AB.knopf(M.hauptOhneY - M.tipp + dy, "Gern wieder", wer) +
      AB.ring(R + 16, M.hauptOhneY + dy, 14.8) +
      AB.t(R + 48, M.hauptOhneY + 6 + dy, "Nichts sagen", "titel", { weight: M.gewicht.normal })
    );
  }, [m, page, andere.join(), wer, dy, blobs, w.users]);

  const sag = (antwort: "gern" | "nichts") => {
    answerAfter(app, id, antwort);
    nav.pop();
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{m ? `${m.after ?? m.title}. Wie war’s?` : "Wie war’s?"}</h1>
      <Szene html={html} h={H} />
      {page && <Tipp x={R} y={604 + dy} w={BR} h={64} label="Das Blatt im Notizbuch öffnen" onTap={() => nav.zeigeNotiz(page.id)} />}
      <Tipp x={R - 8} y={M.hauptOhneY - M.tipp + dy - 28} w={BR + 16} label={`Gern wieder. ${wer}`} onTap={() => sag("gern")} />
      <Tipp x={R - 8} y={M.hauptOhneY + dy - 28} w={220} label="Nichts sagen" onTap={() => sag("nichts")} />
      <Heim />
    </div>
  );
}
