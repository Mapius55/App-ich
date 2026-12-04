// «Start»: was heute los ist. Oben die Stories (24 Stunden), darunter die nächsten Treffen, darunter die Beiträge.
// Ein Beitrag ist ein Reel im Format eines Fotos: Er steht still in der Reihe, ein Tipp öffnet ihn gross unter «Entdecken».
// Im Heft «Gestaltungsprinzipien» ist dieser Ort nicht gezeichnet. Er besteht aus dessen Bausteinen und Massen.

import { memo, useMemo, useState } from "react";
import type { Reel } from "../../domain/types";
import { ME } from "../../domain/types";
import { nextLine, nextMeetupOf, placesLeft, placesLine, shortName, storyRows } from "../../domain/rules";
import { DAY, MONTHS_SHORT, WEEKDAYS, fmtAgo, fmtDay, fmtStamp, weekdayIndex } from "../../domain/time";
import { toggleLike, toggleSave } from "../../app/actions";
import { upcomingMeetups } from "../../app/world";
import { ORT, Szene, Tipp, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { beschreibung, useAuswahl } from "../bild";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, bildnis, breite, dot, gesicht, kuerzen, stillOf } from "../z";
import { BLASE, HERZ, MERKEN, Zeichen } from "./Reel";

/** Der feste Kopf: die Rubrik und zwei Zeichen. Darunter rollt alles. */
const KOPF = 96;
/** Stories: ein Kreis je Mensch. */
const SR = 30, SRING = 35, SSCHRITT = 78, SY = 44;
/** Die Karte eines Treffens: das Foto, darunter was und wann. Das Foto bleibt ganz, ohne Schrift darauf. */
const KB = 216, KH = 96, KY = 162, KZ = 150;
/** Ein Beitrag: wer, das Bild, der Satz, was als Nächstes kommt. */
const BY = 52, IH = 420, PH = 560;
const BEITRAEGE_Y = KY + KZ + 30;
const ERSTER = BEITRAEGE_Y + 20;
export const PLUS_X = RE - 12 - 56;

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
  const weiter = next ? kuerzen(nextLine(next), "klein", BR - 20) : "";
  const schnitt = useMemo(() => AB.schnitt(0, 0, BR, IH, { seed: reel.id }), [reel.id]);
  const xs = RE - 28, ys = [BY + IH - 146, BY + IH - 90, BY + IH - 34];

  const html = useSzene(
    () =>
      gesicht(author, R + 18, 22, { r: 18, fill: INK, ink: WHITE }) +
      AB.t(R + 48, 19, name, "titel") +
      AB.t(R + 48, 37, kuerzen([seit(reel.takenAt, now), author?.region].filter(Boolean).join(" · "), "klein", BR - 48), "klein", { fill: INK3 }) +
      (reel.slides[akt]?.kind === "video" ? AB.ikon("spiel", R + 24, BY + 24, 18, { c: WHITE, rand: true, voll: true }) : "") +
      // Ein Lied liegt darüber: Zu hören ist es, wenn der Beitrag gross geöffnet ist.
      (reel.song ? AB.ikon("note", R + (reel.slides[akt]?.kind === "video" ? 50 : 24), BY + 24, 18, { c: WHITE, rand: true }) : "") +
      (n > 1 ? AB.weg(n, akt, { y: BY + IH - 18, mitte: M.B / 2 }) : "") +
      AB.t(R, BY + IH + 28, kuerzen(reel.caption, "text", BR), "text") +
      (weiter ? AB.t(R, BY + IH + 50, weiter, "klein", { fill: INK3 }) + AB.ikon("weiter", R + breite(weiter, "klein") + 9, BY + IH + 45.5, 12, { w: 1.8, c: INK3 }) : ""),
    [author, name, reel, akt, n, weiter, now, blobs],
  );

  if (!author) return null;
  const zumMenschen = () => (author.id === ME ? nav.go(ORT.ich) : nav.push({ k: "profil", userId: author.id }));
  return (
    <article className="beitrag" style={{ top: y, height: PH }} aria-label={`Beitrag von ${name}: ${reel.caption}`}>
      <div className="post-bilder" style={{ left: R, top: BY, width: BR, height: IH, clipPath: `path('${schnitt}')` }} onScroll={(e) => setAkt(Math.round(e.currentTarget.scrollLeft / BR))}>
        {reel.slides.map((m, i) => (
          <div className="post-bild" key={i}>
            <img className="voll" src={stillOf(m) || undefined} alt={beschreibung(m)} loading="lazy" draggable={false} />
          </div>
        ))}
      </div>
      <div className="post-schleier" style={{ left: R, top: BY, width: BR, height: IH, clipPath: `path('${schnitt}')` }} />
      <Szene html={html} h={PH} />
      <Zeichen x={xs} y={ys[0]} aus={HERZ[0]} an={HERZ[1]} ist={herz} />
      <Zeichen x={xs} y={ys[1]} aus={BLASE[0]} an={BLASE[1]} ist={geschrieben} />
      <Zeichen x={xs} y={ys[2]} aus={MERKEN[0]} an={MERKEN[1]} ist={gemerkt} />

      <Tipp x={R - 8} y={-6} w={BR + 16} h={56} label={`Profil von ${name}`} onTap={zumMenschen} />
      <Tipp x={R} y={BY} w={BR - 56} h={IH} label={`Beitrag von ${name} gross ansehen: ${reel.caption}`} onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" />
      <Tipp x={RE - 56} y={BY} w={56} h={IH - 174} label="Beitrag gross ansehen" onTap={() => nav.zeigeReel(reel.id)} className="tipp--durch" />
      <Tipp cx={xs} cy={ys[0]} label="Herz" an={herz} onTap={() => nav.tun(() => toggleLike(app, reel.id))} />
      <Tipp cx={xs} cy={ys[1]} label={geschrieben ? "Kommentare lesen und schreiben" : "Kommentar schreiben"} onTap={() => nav.tun(() => nav.open({ k: "kommentare", reelId: reel.id }))} />
      <Tipp cx={xs} cy={ys[2]} label="Merken" an={gemerkt} onTap={() => nav.tun(() => toggleSave(app, reel.id))} />
      {next && <Tipp x={R - 8} y={BY + IH + 34} w={Math.max(160, breite(weiter, "klein") + 40)} h={36} label={`${nextLine(next)}. Treffen ansehen`} onTap={() => nav.zeigeTreffen(next.id)} />}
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
  const zeigen = useAuswahl((slides) => nav.bearbeite(slides));
  const story = useAuswahl((slides) => nav.bearbeite(slides, "story"));

  // Die Reihenfolge der Kreise bleibt, solange man hier ist: Was man eben ansah, springt nicht ans Ende.
  const [gesehenBeimStart] = useState(s.seenStories);
  const reihen = useMemo(() => storyRows(w.stories, gast ? null : ME, gesehenBeimStart, now), [w.stories, gast, gesehenBeimStart, now]);
  const meine = !gast && reihen[0]?.authorId === ME ? reihen[0] : undefined;
  const andere = meine ? reihen.slice(1) : reihen;
  const sx = (i: number) => R + SRING + i * SSCHRITT;
  const storyB = sx(andere.length) + SRING + R;

  const karten = useMemo(() => {
    const kommende = upcomingMeetups(w, now);
    return [...kommende.filter((m) => m.attendeeIds.includes(ME)), ...kommende.filter((m) => !m.attendeeIds.includes(ME) && placesLeft(m) > 0)].slice(0, 6);
  }, [w, now]);
  const kx = (i: number) => R + i * (KB + 8);
  const kartenB = kx(karten.length) - 8 + R;

  const reels = w.reels;
  const ende = ERSTER + reels.length * PH;
  const h = Math.max(H - KOPF, ende + 40 + (M.H - M.leiste.oben) + 24);

  const kopf = useSzene(() => {
    const heute = `HEUTE · ${WEEKDAYS[weekdayIndex(now)]} ${now.getDate()}. ${MONTHS_SHORT[now.getMonth()]}`.toUpperCase();
    return (
      `<rect x="0" y="0" width="${M.B}" height="${KOPF}" fill="#fff"/>` +
      AB.rubrik(heute, { fill: INK3 }) +
      AB.ikon("plus", PLUS_X, M.rubrikY, M.zeichen.mittel) +
      AB.ikon("lupe", RE - 12, M.rubrikY, M.zeichen.mittel) +
      (gerollt ? AB.haar(0, KOPF, M.B) : "")
    );
  }, [now, gerollt]);

  const kreise = useSzene(() => {
    const ich = w.users[ME];
    const du =
      (gast ? dot(sx(0), SY, SR, AB.SOFT, "du") + AB.ikon("kreis", sx(0), SY, 22, { c: INK3, w: 1.9 }) : bildnis(ich, sx(0), SY, SR) || gesicht(ich, sx(0), SY, { r: SR, fill: AB.SOFT, ink: INK })) +
      (meine
        ? AB.ring(sx(0), SY, SRING, meine.seen ? { w: 1.2, c: AB.GRAU, seed: "sr-du" } : { w: 2.4, c: INK, seed: "sr-du" })
        : dot(sx(0) + 22, SY + 22, 10.5, WHITE, "du-r") + dot(sx(0) + 22, SY + 22, 9, INK, "du-p") + AB.ikon("plus", sx(0) + 22, SY + 22, 11, { c: WHITE, w: 1.9 })) +
      AB.t(sx(0), SY + 56, "Du", "klein", { anchor: "middle", fill: INK2 });
    return (
      du +
      andere
        .map((r, k) => {
          const u = w.users[r.authorId], x = sx(k + 1);
          const bild = stillOf(u?.avatar) || stillOf(u?.photo);
          return (
            (bild ? AB.bild(bild, x - SR, SY - SR, 2 * SR, 2 * SR, { r: SR, amp: 0.5, ecke: 0.6, seed: `sb${r.authorId}` }) : gesicht(u, x, SY, { r: SR, fill: INK, ink: WHITE })) +
            AB.ring(x, SY, SRING, r.seen ? { w: 1.2, c: AB.GRAU, seed: `sr${r.authorId}` } : { w: 2.4, c: INK, seed: `sr${r.authorId}` }) +
            AB.t(x, SY + 56, kuerzen(u ? u.name.trim().split(/\s+/)[0] : "", "klein", SSCHRITT - 8), "klein", { anchor: "middle", fill: r.seen ? INK3 : INK2, stark: !r.seen })
          );
        })
        .join("")
    );
  }, [andere, meine, gast, w.users, blobs]);

  const treffen = useSzene(
    () =>
      karten
        .map((m, i) => {
          const x = kx(i), wann = new Date(m.start), dabei = m.attendeeIds.includes(ME);
          // Diese Woche genügt der Wochentag. Ein Gast sieht den Tag, nicht die Uhrzeit.
          const tag = gast || wann.getTime() - now.getTime() > 6 * DAY ? fmtDay(wann) : fmtStamp(wann);
          return (
            AB.bild(stillOf(m.cover), x, 8, KB, KH, { seed: `tk${m.id}` }) +
            AB.t(x, 8 + KH + 24, kuerzen(m.title, "text", KB, true), "text", { stark: true }) +
            (dabei
              ? dot(x + 6, 8 + KH + 39, 5, RED, "tk") + AB.t(x + 18, 8 + KH + 43, kuerzen(`Du kommst mit · ${tag}`, "klein", KB - 18), "klein", { fill: INK2 })
              : AB.t(x, 8 + KH + 43, kuerzen(`${tag} · ${placesLine(m)}`, "klein", KB), "klein", { fill: INK3 }))
          );
        })
        .join(""),
    [karten, gast, now, blobs],
  );

  const text = useSzene(
    () =>
      AB.t(R, 148, "NÄCHSTE TREFFEN", "rubrik", { fill: INK3 }) +
      AB.t(RE, 149, "Alle", "klein", { stark: true, anchor: "end" }) +
      (karten.length === 0 ? AB.t(R, KY + 40, "Gerade steht nichts an.", "text", { fill: INK3 }) : "") +
      AB.t(R, BEITRAEGE_Y, "BEITRÄGE", "rubrik", { fill: INK3 }) +
      (reels.length === 0 ? AB.t(R, ERSTER + 20, "Noch hat niemand etwas gezeigt.", "text", { fill: INK3 }) : AB.t(M.B / 2, ende + 12, "Das ist alles.", "klein", { fill: INK3, anchor: "middle" })),
    [karten.length, reels.length, ende],
  );

  return (
    <div className="ansicht">
      <h1 className="vorlesen">Start. Stories, die nächsten Treffen und Beiträge</h1>
      <div className="rolle" style={{ left: 0, top: KOPF, width: M.B, height: H - KOPF }} onScroll={(e) => setGerollt(e.currentTarget.scrollTop > 2)}>
        <div className="inhalt" style={{ height: h }}>
          <Szene html={text} h={h} />

          <div className="quer" style={{ left: 0, top: 0, width: M.B, height: 116 }} role="group" aria-label="Stories">
            <div className="inhalt" style={{ width: Math.max(M.B, storyB) }}>
              <Szene html={kreise} h={116} w={Math.max(M.B, storyB)} />
              <Tipp
                cx={sx(0)}
                y={SY - SRING - 4}
                w={SSCHRITT}
                h={108}
                label={meine ? "Deine Story ansehen" : "Eine Story zeigen: Foto oder Video wählen, 24 Stunden zu sehen"}
                onTap={() => (meine ? nav.zeigeStory(ME) : gast ? nav.tun(() => undefined) : story.oeffne())}
              />
              {andere.map((r, k) => (
                <Tipp key={r.authorId} cx={sx(k + 1)} y={SY - SRING - 4} w={SSCHRITT} h={108} label={`Story von ${shortName(w.users[r.authorId]?.name ?? "")}${r.seen ? ", schon gesehen" : ""}`} onTap={() => nav.zeigeStory(r.authorId)} />
              ))}
            </div>
          </div>

          <Tipp x={RE - 64} y={120} w={72} label="Alle Treffen" onTap={() => nav.go(ORT.treffen)} />
          <div className="quer" style={{ left: 0, top: KY - 8, width: M.B, height: KZ + 8 }} role="group" aria-label="Nächste Treffen">
            <div className="inhalt" style={{ width: Math.max(M.B, kartenB) }}>
              <Szene html={treffen} h={KZ + 8} w={Math.max(M.B, kartenB)} />
              {karten.map((m, i) => (
                <Tipp key={m.id} x={kx(i)} y={8} w={KB} h={KZ - 8} label={`${m.title}, ${fmtDay(new Date(m.start))}, ${m.attendeeIds.includes(ME) ? "du kommst mit" : placesLine(m)}`} onTap={() => nav.zeigeTreffen(m.id)} />
              ))}
            </div>
          </div>

          {reels.map((r, i) => (
            <Beitrag key={r.id} reel={r} y={ERSTER + i * PH} />
          ))}
        </div>
      </div>

      <Szene html={kopf} h={KOPF + 2} />
      {zeigen.feld}
      {story.feld}
      {(zeigen.stand || story.stand) && (
        <p className="zeile" style={{ left: R, top: KOPF - 20, width: 240 }} role="status">
          {zeigen.stand || story.stand}
        </p>
      )}
      <Tipp cx={PLUS_X} cy={M.rubrikY} label="Zeigen: Fotos oder Videos wählen, als Beitrag oder Story" onTap={() => (gast ? nav.tun(() => undefined) : zeigen.oeffne())} />
      <Tipp cx={RE - 12} cy={M.rubrikY} label="Leute suchen" onTap={() => nav.open({ k: "suche" })} />
    </div>
  );
}
