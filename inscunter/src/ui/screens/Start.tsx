// «Start»: was heute los ist. Oben trägt ein Foto von heute, auf seiner Kante stehen die Menschen mit einer Story.
// Darunter die nächsten Treffen mit grosser Uhrzeit an der Linie des Tages, darunter die Beiträge.
// Ein Beitrag ist ein Reel im Format eines Fotos: Er steht still in der Reihe, ein Tipp öffnet ihn gross unter «Entdecken».
// Im Heft «Gestaltungsprinzipien» ist dieser Ort nicht gezeichnet. Er besteht aus dessen Bausteinen und Massen:
// das Foto oben wie bei «Treffen» (Regel 10), Menschen als Punkte auf einer Linie, gross nur «wann» und «was» (Regel 7).

import { memo, useMemo, useState } from "react";
import type { Reel } from "../../domain/types";
import { ME } from "../../domain/types";
import { firstUnseen, nextLine, nextMeetupOf, placesLeft, shortName, storyRows } from "../../domain/rules";
import { MONTHS_SHORT, WEEKDAYS, dayDiff, fmtAgo, fmtDay, fmtRelDay, fmtTime, weekdayIndex } from "../../domain/time";
import { toggleLike, toggleSave } from "../../app/actions";
import { upcomingMeetups, wochenRueckblick } from "../../app/world";
import { useChat } from "./Chat";
import { ORT, Szene, Tipp, useApp, useEndlos, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { StandZeile, beschreibung, useAuswahl } from "../bild";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, ZAHLWORT, bildnis, breite, dot, gesicht, kuerzen, stillOf, GRUND } from "../z";
import { BLASE, HERZ, MERKEN, Zeichen } from "./Reel";

/** Das Foto oben: so hoch wie bei «Treffen». Seine Kante ist die Linie, auf der die Menschen stehen. */
const HB = 336;
/** Der feste Kopf, sobald das Foto weggerollt ist: die Rubrik und zwei Zeichen. */
const KOPF = 96;
/** Menschen auf der Kante: das Bild, der Ring darum, das Weiss dahinter, der Schritt zum nächsten. */
const FR = 23, FRING = 27, FWEISS = 31, FSCHRITT = 68, FX = R + FWEISS;
/** Die Reihe der Menschen rollt zur Seite: von hier bis unter die Namen. */
const FOBEN = HB - 36, FHOCH = 96;
const NAME_Y = HB + 49;
/** Die nächsten Treffen: die Rubrik, darunter eine Zeile je Treffen. Links gross die Zeit, dann die Linie des Tages. */
const TREFFEN_Y = HB + 86, ZY0 = TREFFEN_Y + 46, ZH = 72, LX = 120, TX = 136, ZEILEN = 2;
/** Ein Beitrag: das Bild, der Satz, wer es war und was als Nächstes kommt. Dieselbe Reihenfolge wie auf dem Reel. */
const IH = 420, AY = IH + 66, PH = IH + 136;
export const PLUS_X = RE - 12 - 56;
const BLASE_X = PLUS_X - 56;

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const zahlwort = (n: number) => gross(ZAHLWORT[n] ?? String(n));

const seit = (at: string, now: Date) => {
  const a = fmtAgo(new Date(at), now);
  return a === "jetzt" ? a : `vor ${a}`;
};

const Beitrag = memo(function Beitrag({ reel, y }: { reel: Reel; y: number }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const blobs = useBlobs();
  const [akt, setAkt] = useState(0);
  const author = w.users[reel.authorId];
  const next = useMemo(() => nextMeetupOf(reel.authorId, Object.values(w.meetups), now), [reel.authorId, w.meetups, now]);
  const n = reel.slides.length;
  const name = author ? shortName(author.name) : "";
  const herz = s.liked.includes(reel.id), gemerkt = s.saved.includes(reel.id);
  const geschrieben = w.comments.some((c) => c.reelId === reel.id);
  const weiter = next ? kuerzen(nextLine(next), "klein", BR - 48 - 20) : "";
  const schnitt = useMemo(() => AB.schnitt(0, 0, BR, IH, { seed: reel.id }), [reel.id]);
  const xs = RE - 28, ys = [IH - 146, IH - 90, IH - 34];

  const html = useSzene(() => {
    const wann = seit(reel.takenAt, now), wo = author?.region ?? "";
    return (
      (reel.slides[akt]?.kind === "video" ? AB.ikon("spiel", R + 24, 24, 18, { c: WHITE, rand: true, voll: true }) : "") +
      // Ein Lied liegt darüber: Zu hören ist es, wenn der Beitrag gross geöffnet ist.
      (reel.song ? AB.ikon("note", R + (reel.slides[akt]?.kind === "video" ? 50 : 24), 24, 18, { c: WHITE, rand: true }) : "") +
      (n > 1 ? AB.weg(n, akt, { y: IH - 18, mitte: M.B / 2 }) : "") +
      AB.t(R, IH + 28, kuerzen(reel.caption, "text", BR), "text") +
      // Wer es war und was als Nächstes kommt: wie auf dem Reel, der Kreis führt zum Menschen, die Zeile zum Treffen.
      gesicht(author, R + 18, AY, { r: 18, fill: AB.SOFT, ink: INK }) +
      AB.t(R + 48, AY + (weiter || wo ? -4 : 6), kuerzen(name, "titel", BR - 48 - (weiter ? breite(wann, "klein") + 12 : 0)), "titel") +
      (weiter
        ? AB.t(RE, AY - 4, wann, "klein", { fill: INK3, anchor: "end" }) + AB.t(R + 48, AY + 15, weiter, "klein", { fill: INK2 }) + AB.ikon("weiter", R + 48 + breite(weiter, "klein") + 9, AY + 10.5, 12, { w: 1.8, c: INK2 })
        : AB.t(R + 48, AY + 15, kuerzen([wann, wo].filter(Boolean).join(" · "), "klein", BR - 48), "klein", { fill: INK3 }))
    );
  }, [author, name, reel, akt, n, weiter, now, blobs]);

  if (!author) return null;
  const zumMenschen = () => (author.id === ME ? nav.go(ORT.ich) : nav.push({ k: "profil", userId: author.id }));
  return (
    <article className="beitrag" style={{ top: y, height: PH }} aria-label={`Einblick von ${name}: ${reel.caption}`}>
      <div className="post-bilder" style={{ left: R, top: 0, width: BR, height: IH, clipPath: `path('${schnitt}')` }} onScroll={(e) => setAkt(Math.round(e.currentTarget.scrollLeft / BR))} role="group" aria-label={n > 1 ? `${n} Bilder von ${name}, zur Seite rollen` : `Bild von ${name}`} tabIndex={n > 1 ? 0 : -1}>
        {reel.slides.map((m, i) => (
          <div className="post-bild" key={i}>
            {/* Ohne Datei bleibt die Fläche ruhig: kein Zeichen für ein kaputtes Bild. */}
            {stillOf(m) && <img className="voll" src={stillOf(m)} alt={beschreibung(m)} loading="lazy" draggable={false} />}
          </div>
        ))}
      </div>
      <div className="post-schleier" style={{ left: R, top: 0, width: BR, height: IH, clipPath: `path('${schnitt}')` }} />
      <Szene html={html} h={PH} />
      <Zeichen x={xs} y={ys[0]} aus={HERZ[0]} an={HERZ[1]} ist={herz} />
      <Zeichen x={xs} y={ys[1]} aus={BLASE[0]} an={BLASE[1]} ist={geschrieben} />
      <Zeichen x={xs} y={ys[2]} aus={MERKEN[0]} an={MERKEN[1]} ist={gemerkt} />

      <Tipp x={R} y={0} w={BR - 56} h={IH} label={`Einblick von ${name} gross ansehen: ${reel.caption}`} onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" />
      <Tipp x={RE - 56} y={0} w={56} h={IH - 174} label="Einblick gross ansehen" onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" stumm />
      <Tipp cx={xs} cy={ys[0]} label={`Herz für den Einblick von ${name}`} an={herz} onTap={() => nav.tun(() => toggleLike(app, reel.id))} />
      <Tipp cx={xs} cy={ys[1]} label={`${geschrieben ? "Antworten lesen und schreiben" : "Antworten"} zum Einblick von ${name}`} onTap={() => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))} />
      <Tipp cx={xs} cy={ys[2]} label={`Einblick von ${name} merken`} an={gemerkt} onTap={() => nav.tun(() => toggleSave(app, reel.id))} />
      <Tipp cx={R + 18} cy={AY} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
      {next ? (
        <Tipp x={R + 46} y={AY - 28} w={BR - 46} h={56} label={`${nextLine(next)}. Treffen ansehen`} onTap={() => nav.zeigeTreffen(next.id)} />
      ) : (
        <Tipp x={R + 46} y={AY - 28} w={BR - 46} h={56} label={`Steckbrief von ${name}`} onTap={zumMenschen} />
      )}
    </article>
  );
});

export function Start() {
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H } = useBuehne();
  const blobs = useBlobs();
  const [gerollt, setGerollt] = useState(false);
  const gast = !s.account;
  const chat = useChat();
  const zeigen = useAuswahl((slides) => nav.bearbeite(slides));
  const story = useAuswahl((slides) => nav.bearbeite(slides, "story"));

  // Die Reihenfolge der Menschen bleibt, solange man hier ist: Was man eben ansah, springt nicht ans Ende.
  const [gesehenBeimStart] = useState(s.seenStories);
  const reihen = useMemo(() => storyRows(w.stories, gast ? null : ME, gesehenBeimStart, now), [w.stories, gast, gesehenBeimStart, now]);
  const meine = !gast && reihen[0]?.authorId === ME ? reihen[0] : undefined;
  const andere = meine ? reihen.slice(1) : reihen;
  const fx = (i: number) => FX + i * FSCHRITT;
  const reiheB = fx(andere.length) + FWEISS + R;

  // Das Foto oben: die erste Story, die man noch nicht sah. Ein Foto trägt besser als das Standbild eines Videos,
  // darum geht ein Foto vor. Wer oben zu sehen ist, steht auch im Satz darunter, und ein Tipp öffnet seine Story.
  const titel = useMemo(() => {
    const erste = (r: (typeof andere)[number]) => r.stories[firstUnseen(r, gesehenBeimStart)];
    const neue = andere.filter((r) => !r.seen);
    const reihe = neue.find((r) => erste(r)?.media.kind === "photo") ?? neue[0] ?? andere[0];
    return reihe ? { reihe, story: erste(reihe) } : undefined;
  }, [andere, gesehenBeimStart]);
  const karten = useMemo(() => {
    const kommende = upcomingMeetups(w, now);
    const offen = kommende.filter((m) => !m.attendeeIds.includes(ME) && placesLeft(m) > 0);
    // Erst die eigenen, dann echte, zuletzt Beispiele.
    return [...kommende.filter((m) => m.attendeeIds.includes(ME)), ...offen.filter((m) => !m.sample), ...offen.filter((m) => m.sample)].slice(0, ZEILEN);
  }, [w, now]);
  // Endlos, aber nicht alles auf einmal: Die Seite zeigt immer zwanzig mehr, wenn man unten ankommt.
  const [zahl, setZahl] = useState(20);
  const [unten, setUnten] = useState(false);
  const reels = useMemo(() => w.reels.slice(0, zahl), [w.reels, zahl]);
  const alleDa = useEndlos(w.reels, unten && zahl >= w.reels.length - 3);
  const titelbild = stillOf(titel ? titel.story?.media : meine?.stories[0]?.media) || stillOf(reels[0]?.slides[0]) || stillOf(karten[0]?.cover);

  const treffenEnde = karten.length ? ZY0 + (karten.length - 1) * ZH + 36 : TREFFEN_Y + 44;
  // Sonntags: die Woche in zwei Zeilen. Nur wer bei einem Treffen war, sieht sie.
  const woche = useMemo(() => (gast ? null : wochenRueckblick(w, now)), [gast, w, now]);
  const RB_Y = treffenEnde + 44, RB_H = 86;
  const beitraegeY = treffenEnde + 44 + (woche ? RB_H : 0), erster = beitraegeY + 20;
  const ende = erster + reels.length * PH;
  const h = Math.max(H, ende + 40 + (M.H - M.leiste.oben) + 24);
  // Ein Gast liest zuerst, wie die App heisst. Wer ein Konto hat, weiss es: Dort steht «Heute».
  const heute = `${gast ? "inscunter" : "Heute"} · ${WEEKDAYS[weekdayIndex(now)]} ${now.getDate()}. ${MONTHS_SHORT[now.getMonth()]}`;

  // Was oben gross steht: wie viel es heute Neues zu sehen gibt. Die Zahl sagt etwas über die Sache (Regel 9).
  const lage = useMemo(() => {
    const alle = andere.flatMap((r) => r.stories);
    const neu = alle.filter((x) => !s.seenStories.includes(x.id)).length;
    const von = titel?.story ? `${shortName(w.users[titel.reihe.authorId]?.name ?? "")} · ${seit(titel.story.at, now)}` : "";
    // Ein Gast weiss noch nicht, wofür die App ist (Befund Runde 1: «Foto-App oder Laden?»). Oben steht es in einem Satz.
    // Runde 2: «Zusammen raus» war zu ungenau. Jetzt steht da, was man hier tut und für wen.
    if (gast) return { gross: "Echte Leute treffen", klein: "Kleine Runden in deiner Gegend, ab 14." };
    if (neu > 0) return { gross: `${zahlwort(neu)} neue ${neu === 1 ? "Spur" : "Spuren"}`, klein: von };
    if (alle.length > 0) return { gross: "Alles gesehen", klein: von };
    return { gross: "Noch still heute", klein: meine ? "Zu sehen ist nur deine Spur." : "Zeig, was bei dir los ist." };
  }, [andere, titel, meine, s.seenStories, w.users, now, gast]);

  const bild = useSzene(() => {
    const f1 = titelbild ? WHITE : INK, f2 = titelbild ? WHITE : INK3;
    return (
      (titelbild ? AB.kopfbild(titelbild, HB, AB.dach({ voll: 142, aus: 236 })) : AB.haar(0, HB, M.B)) +
      AB.rubrik(heute, { fill: f2 }) +
      AB.t(R, 112, kuerzen(lage.gross, "zahl", BR), "zahl", { fill: f1 }) +
      AB.t(R, 134, kuerzen(lage.klein, "klein", BR), "klein", { fill: f2 })
    );
  }, [titelbild, heute, lage, blobs]);

  const menschen = useSzene(() => {
    const ich = w.users[ME], y = HB - FOBEN;
    const weiss = (x: number, k: string) => dot(x, y, FWEISS, GRUND, `fw${k}`);
    const ring = (x: number, gesehen: boolean, k: string) => AB.ring(x, y, FRING, gesehen ? { w: 1.2, c: AB.GRAU, seed: `fr${k}` } : { w: 2.4, c: INK, seed: `fr${k}` });
    const du =
      weiss(fx(0), "du") +
      (gast ? dot(fx(0), y, FR, AB.SOFT, "du") + AB.ikon("kreis", fx(0), y, 20, { c: INK3, w: 1.9 }) : bildnis(ich, fx(0), y, FR) || gesicht(ich, fx(0), y, { r: FR, fill: AB.SOFT, ink: INK })) +
      // Rot heisst «du» (Regel 8): Hier zeigst du selbst etwas.
      (meine ? ring(fx(0), meine.seen, "du") : dot(fx(0) + 18, y + 18, 11.5, WHITE, "du-r") + dot(fx(0) + 18, y + 18, 9.5, RED, "du-p") + AB.ikon("plus", fx(0) + 18, y + 18, 11, { c: WHITE, w: 1.9 })) +
      AB.t(fx(0), NAME_Y - FOBEN, "Du", "klein", { anchor: "middle", fill: INK2 });
    return (
      du +
      andere
        .map((r, k) => {
          const u = w.users[r.authorId], x = fx(k + 1);
          const foto = stillOf(u?.avatar) || stillOf(u?.photo);
          return (
            weiss(x, r.authorId) +
            (foto ? AB.bild(foto, x - FR, y - FR, 2 * FR, 2 * FR, { r: FR, amp: 0.5, ecke: 0.6, seed: `sb${r.authorId}` }) : gesicht(u, x, y, { r: FR, fill: AB.SOFT, ink: INK })) +
            ring(x, r.seen, r.authorId) +
            AB.t(x, NAME_Y - FOBEN, kuerzen(u ? u.name.trim().split(/\s+/)[0] : "", "klein", FSCHRITT - 6, !r.seen), "klein", { anchor: "middle", fill: r.seen ? INK3 : INK, stark: !r.seen })
          );
        })
        .join("")
    );
  }, [andere, meine, gast, w.users, blobs]);

  const rueckblick = useMemo(() => {
    if (!woche) return "";
    const y = RB_Y + 38, k = woche.leute.slice(0, 5), tx = R + (k.length ? 14 + (k.length - 1) * 20 + 24 : 0);
    const gesichter = k
      .map((id, i) => {
        const u = w.users[id], x = R + 14 + i * 20;
        return dot(x, y, 16, GRUND, `rbw${id}`) + (bildnis(u, x, y, 14) || gesicht(u, x, y, { r: 14, fill: AB.SOFT, ink: INK }));
      })
      .join("");
    const n = woche.runden.length, l = woche.leute.length;
    const namen = woche.neu.map((id) => (w.users[id]?.name ?? "").trim().split(/\s+/)[0]).filter(Boolean);
    const neu = namen.length === 0 ? "Lauter bekannte Gesichter." : namen.length <= 2 ? `Neu dabei: ${namen.join(" und ")}` : `Neu dabei: ${namen.slice(0, 2).join(", ")} und ${namen.length - 2} weitere`;
    return (
      AB.t(R, RB_Y, "Deine Woche", "rubrik", { fill: INK3 }) +
      gesichter +
      AB.t(tx, y - 3, kuerzen(`${n === 1 ? "1 Treffen" : `${n} Treffen`} · ${l === 1 ? "1 Mensch" : `${l} Menschen`}`, "text", RE - tx - 20, true), "text", { stark: true }) +
      AB.t(tx, y + 16, kuerzen(neu, "klein", RE - tx - 20), "klein", { fill: INK2 }) +
      AB.ikon("weiter", RE - 6, y, 12, { w: 1.8, c: INK3 })
    );
  }, [woche, RB_Y, w.users]);

  const text = useSzene(() => {
    const zeilen = karten
      .map((m, i) => {
        const y = ZY0 + i * ZH, wann = new Date(m.start), dabei = m.attendeeIds.includes(ME), frei = placesLeft(m);
        const tage = dayDiff(wann, now), tag = tage > 6 ? fmtDay(wann) : gross(fmtRelDay(wann, now));
        // Ein Gast sieht den Tag, nicht die Uhrzeit. Der Tag steht einmal: Was am selben Tag folgt, hängt an derselben Linie.
        const davor = i > 0 ? new Date(karten[i - 1].start) : undefined;
        const zeit = !gast ? fmtTime(wann) : davor && dayDiff(wann, davor) === 0 ? "" : WEEKDAYS[weekdayIndex(wann)];
        return (
          AB.t(R, y + 10, zeit, "zahl") +
          (dabei ? dot(LX, y, 6, RED, `tl${m.id}`) : dot(LX, y, 7, GRUND, `tw${m.id}`) + AB.ring(LX, y, 5, { w: 1.9, c: INK, seed: `tl${m.id}` })) +
          AB.t(TX, y - 3, kuerzen(m.title, "text", RE - TX - 20, true), "text", { stark: true }) +
          AB.t(TX, y + 16, kuerzen(dabei ? `Du kommst mit · ${tag.toLowerCase()}` : `${m.sample ? "Beispiel · " : ""}${tag} · ${frei === 1 ? "noch 1 Platz" : `noch ${frei} Plätze`}`, "klein", RE - TX - 20), "klein", { fill: dabei ? INK2 : INK3 }) +
          AB.ikon("weiter", RE - 6, y, 12, { w: 1.8, c: INK3 })
        );
      })
      .join("");
    return (
      AB.t(R, TREFFEN_Y, "Nächste Treffen", "rubrik", { fill: INK3 }) +
      // Die Linie des Tages: Sie verbindet, was nacheinander kommt. Die Punkte liegen darauf.
      (karten.length > 1 ? AB.strecke(LX, ZY0, LX, ZY0 + (karten.length - 1) * ZH, { w: M.strich.klein, c: INK, spitz: [false, false] }) : "") +
      zeilen +
      (karten.length === 0 ? AB.t(R, TREFFEN_Y + 32, "Gerade steht nichts an.", "text", { fill: INK3 }) : "") +
      rueckblick +
      AB.t(R, beitraegeY, "Einblicke", "rubrik", { fill: INK3 }) +
      (reels.length === 0 ? AB.t(R, erster + 20, "Noch hat niemand etwas gezeigt.", "text", { fill: INK3 }) : AB.t(M.B / 2, ende + 12, alleDa && reels.length >= w.reels.length ? "Das ist alles." : "Mehr kommt …", "klein", { fill: INK3, anchor: "middle" }))
    );
  }, [karten, gast, now, reels.length, beitraegeY, erster, ende, alleDa, w.reels.length, rueckblick, blobs]);

  // Der Kopf: Über dem Foto stehen nur die zwei Zeichen, weiss mit dunklem Rand. Ist das Foto weg, steht die Rubrik auf Weiss.
  // Nachrichten nur mit Konto. Ein roter Punkt, solange etwas ungelesen ist.
  const neu = chat.unread > 0;
  const zeichen = (c: string, rand: boolean) =>
    (gast ? "" : AB.ikon("blase", BLASE_X, M.rubrikY, M.zeichen.mittel, { c, rand }) + (neu ? dot(BLASE_X + 10, M.rubrikY - 10, 5, INK, "neu") : "")) +
    AB.ikon("plus", PLUS_X, M.rubrikY, M.zeichen.mittel, { c, rand }) +
    AB.ikon("lupe", RE - 12, M.rubrikY, M.zeichen.mittel, { c, rand });
  const kopfHell = useSzene(() => zeichen(titelbild ? WHITE : INK, !!titelbild), [titelbild, gast, neu]);
  const kopfFest = useSzene(() => `<rect x="0" y="0" width="${M.B}" height="${KOPF}" fill="${GRUND}"/>` + AB.rubrik(heute, { fill: INK3 }) + zeichen(INK, false) + AB.haar(0, KOPF, M.B), [heute, gast, neu]);
  const stand = zeigen.stand || story.stand;

  return (
    <div className="ansicht">
      <h1 className="vorlesen">Start. Spuren von heute, die nächsten Treffen und Einblicke</h1>
      {/* Plus und Lupe stehen zuerst im Dokument: Die Tabulatortaste erreicht sie vor den Beiträgen. Gezeichnet sind sie weiter unten. */}
      <Tipp cx={PLUS_X} cy={M.rubrikY} label="Zeigen: Fotos oder Videos wählen, als Einblick oder Spur" onTap={() => (gast ? nav.tun(() => undefined) : zeigen.oeffne())} className="tipp--oben" />
      <Tipp cx={RE - 12} cy={M.rubrikY} label="Leute finden" onTap={() => nav.open({ k: "suche" })} className="tipp--oben" />
      {!gast && <Tipp cx={BLASE_X} cy={M.rubrikY} label={neu ? `Gespräche, ${chat.unread} ungelesen` : "Gespräche"} onTap={() => nav.open({ k: "gespraeche" })} className="tipp--oben" />}
      <div className="rolle" style={{ left: 0, top: 0, width: M.B, height: H }} onScroll={(e) => {
          const el = e.currentTarget;
          setGerollt(el.scrollTop > HB - FWEISS - KOPF + 12);
          const nah = el.scrollTop + el.clientHeight > el.scrollHeight - 3 * el.clientHeight;
          setUnten(nah);
          if (nah) setZahl((z) => (z < w.reels.length ? Math.min(w.reels.length, z + 20) : z));
        }}>
        <div className="inhalt" style={{ height: h }}>
          <Szene html={bild} h={HB + 8} />
          <Szene html={text} h={h} />
          {titel && <Tipp x={0} y={M.oben + 40} w={M.B} h={FOBEN - M.oben - 40} label={`Spur von ${shortName(w.users[titel.reihe.authorId]?.name ?? "")} ansehen`} onTap={() => nav.zeigeStory(titel.reihe.authorId)} />}

          <div className="quer" style={{ left: 0, top: FOBEN, width: M.B, height: FHOCH }} role="group" aria-label="Spuren">
            <div className="inhalt" style={{ width: Math.max(M.B, reiheB) }}>
              <Szene html={menschen} h={FHOCH} w={Math.max(M.B, reiheB)} />
              <Tipp
                cx={fx(0)}
                y={0}
                w={FSCHRITT}
                h={FHOCH}
                label={meine ? "Deine Spur ansehen" : "Eine Spur zeigen: Foto oder Video wählen, 24 Stunden zu sehen"}
                onTap={() => (meine ? nav.zeigeStory(ME) : gast ? nav.tun(() => undefined) : story.oeffne())}
              />
              {andere.map((r, k) => (
                <Tipp key={r.authorId} cx={fx(k + 1)} y={0} w={FSCHRITT} h={FHOCH} label={`Spur von ${shortName(w.users[r.authorId]?.name ?? "")}${r.seen ? ", schon gesehen" : ""}`} onTap={() => nav.zeigeStory(r.authorId)} />
              ))}
            </div>
          </div>

          {karten.map((m, i) => (
            <Tipp
              key={m.id}
              x={R - 8}
              y={ZY0 + i * ZH - ZH / 2}
              w={BR + 16}
              h={ZH}
              label={`${m.title}, ${gast ? fmtDay(new Date(m.start)) : `${fmtDay(new Date(m.start))}, ${fmtTime(new Date(m.start))}`}, ${m.attendeeIds.includes(ME) ? "du kommst mit" : placesLeft(m) === 1 ? "noch 1 Platz" : `noch ${placesLeft(m)} Plätze`}`}
              onTap={() => nav.zeigeTreffen(m.id)}
            />
          ))}

          {woche && (
            <Tipp
              x={R - 8}
              y={RB_Y + 6}
              w={BR + 16}
              h={RB_H - 16}
              label={`Deine Woche: ${woche.runden.length} Treffen, ${woche.leute.length} Menschen, ${woche.neu.length} neu. Zum letzten Treffen und seinem Album`}
              onTap={() => nav.zeigeTreffen(woche.runden[0].id)}
            />
          )}

          {reels.map((r, i) => (
            <Beitrag key={r.id} reel={r} y={erster + i * PH} />
          ))}
        </div>
      </div>

      <Szene html={kopfHell} h={KOPF + 2} style={{ opacity: gerollt ? 0 : 1 }} className="kopf-weich" />
      <Szene html={kopfFest} h={KOPF + 2} style={{ opacity: gerollt ? 1 : 0 }} className="kopf-weich" />
      {zeigen.feld}
      {story.feld}
      {stand && (
        // Der Satz steht unter den zwei Zeilen auf dem Foto, nicht darauf. Ist das Foto weggerollt, steht er unter dem Kopf.
        <p className="zeile zeile--marke" style={{ left: R, top: gerollt ? KOPF + 8 : 148, maxWidth: BR }} role="status">
          <StandZeile text={stand} />
        </p>
      )}
    </div>
  );
}
