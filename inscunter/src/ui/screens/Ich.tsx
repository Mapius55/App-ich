// Der Ort «Ich» (AB_ich, AB_buch): oben dein Bild mit der Bergkette. Jedes Treffen ist ein Gipfel,
// ein verpasstes ein Tal, das nur du siehst. Darunter das Notizbuch, deine Beiträge und was du dir gemerkt hast.
// Die Beiträge stehen im Heft nicht an diesem Ort: Im Test suchte man sie hier und fand sie nicht.

import { useMemo, useState } from "react";
import { ME } from "../../domain/types";
import { shortName } from "../../domain/rules";
import { fmtDay, fmtTime } from "../../domain/time";
import { addPage } from "../../app/actions";
import { myHistory, myPages, myUpcoming, peopleMet, reelsOf, upcomingMeetups } from "../../app/world";
import { gegendVon, liegtIn } from "../../domain/gegend";
import { Szene, Tipp, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { StandZeile, useAuswahl } from "../bild";
import { teileGipfel } from "../gipfelkarte";
import { AB, BR, GRUND, INK, INK2, INK3, K3, M, R, RE, WHITE, bildnis, grenze, k3x, kachel, kuerzen, stillOf, knopf } from "../z";
import { feld } from "../karte";

/** Das Bild oben, solange jemand noch keines gewählt hat: eine Landschaft ohne Menschen, damit niemand denkt, das sei er. */
const LEER_BILD = "media/r10.jpg";
type Reiter = "buch" | "beitraege" | "gemerkt";
const REITER: { k: Reiter; wort: string }[] = [
  { k: "buch", wort: "Notizbuch" },
  { k: "beitraege", wort: "Einblicke" },
  { k: "gemerkt", wort: "Gemerkt" },
];
const vorname = (name: string) => name.trim().split(/\s+/)[0] ?? "";
/** Das Bild oben. Rückmeldung aus dem ersten Test: «Das grosse Bild oben schränkt im Profil die Übersicht ein.»
 *  Es war 420 hoch; jetzt 260, und alles darunter rückt um Y nach oben. */
const KOPF = 260, Y = KOPF - 420;
/** Wo das kleine Buch liegt: Von hier geht es beim Aufschlagen auf. */
export const BUCH_Y = Y + 552;
/** Höhe der drei Vorschläge unter dem leeren Notizbuch: hoch genug, dass man sieht, was dort passiert. */
const VH = 118;
/** So breit liegt das Buch auf dem Bildschirm «Ich». */
export const BUCH_KLEIN = 100;
/** Dasselbe Buch, klein und gross: gleiche Narbung, gleicher Schatten. */
export const buchArt = (blaetter: number) => ({ dicke: grenze(blaetter + 2, 3, 6), weich: 14, wolke: 0.26 });

export function Ich() {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const blobs = useBlobs();
  const [reiter, setReiter] = useState<Reiter>("buch");
  const zeigen = useAuswahl((slides) => nav.bearbeite(slides));

  const d = useMemo(() => {
    const hist = myHistory(w, now);
    return {
      gipfel: hist.length,
      taeler: hist.map((h, i) => (h.missed ? i : -1)).filter((i) => i >= 0),
      lichter: peopleMet(w, ME, now),
      pages: myPages(w, s, now),
      naechstes: myUpcoming(w, now)[0],
    };
  }, [w, s, now]);
  const letzte = d.pages[0];
  // Noch leer: Unter dem Notizbuch stehen drei offene Treffen aus deiner Gegend. So ist «Ich» nie nur eine leere Seite.
  const gegend = s.gegend ?? gegendVon(w.users[ME]?.region);
  const vorschlaege = useMemo(
    () => (d.pages.length ? [] : upcomingMeetups(w, now).filter((m) => m.hostId !== ME && !m.attendeeIds.includes(ME) && liegtIn(m.region, gegend)).slice(0, 3)),
    [w, now, d.pages.length, gegend],
  );
  const VB = (BR - BUCH_KLEIN - 16 - 16) / 3, vx = (i: number) => R + i * (VB + 8);
  const bh = (BUCH_KLEIN * AB.BUCH.h) / AB.BUCH.b;

  const gemerkt = useMemo(
    () => [
      ...s.saved.map((id) => w.reels.find((r) => r.id === id)).filter((r) => !!r).map((r) => ({ id: r.id, bild: r.slides[0], treffen: "", wort: `Einblick: ${r.caption}`, auf: () => nav.zeigeReel(r.id) })),
      ...s.savedMeetups.map((id) => w.meetups[id]).filter((m) => !!m).map((m) => ({ id: m.id, bild: m.cover, treffen: fmtDay(new Date(m.start)), wort: `Treffen: ${m.title}`, auf: () => nav.zeigeTreffen(m.id) })),
    ],
    [s.saved, s.savedMeetups, w, nav],
  );
  const eigene = useMemo(() => reelsOf(w, ME), [w]);
  // Im niedrigen Fenster wird das Bild oben kürzer; alles darunter rückt mit nach oben.
  const ab = Math.min(0, dy);
  const LISTE = Y + 540 + ab, LISTE_H = H - LISTE;
  const gh = Math.max(LISTE_H, 12 + Math.ceil(gemerkt.length / 3) * 124 + 96);
  const eh = Math.max(LISTE_H, 12 + Math.ceil(eigene.length / 3) * 124 + 96);
  const drittel = BR / 3;

  const kopf = useSzene(() => {
    const foto = stillOf(s.me.photo) || stillOf(d.naechstes?.cover) || LEER_BILD;
    // Mit Profilbild rückt der Name daneben.
    const ich = w.users[ME], portrait = bildnis(ich, R + 24, Y + 462 + ab, 24), nx = portrait ? R + 60 : R;
    // Unter dem Namen: der eigene Satz. Ohne Satz steht da, was die Linie auf dem Bild bedeutet.
    const linie = d.taeler.length ? "Ein Tal heisst verpasst. Nur du siehst es." : d.gipfel ? "Jedes Treffen ein Gipfel." : "Jedes Treffen wird ein Gipfel.";
    const zweite = [s.account ? `@${s.account.username}` : "", s.me.about?.trim() || linie].filter(Boolean).join(" · ");
    const an = REITER.findIndex((r) => r.k === reiter);
    return (
      AB.kopfbild(foto, KOPF + ab, AB.hauch(0, 120, 0.4, 0) + AB.hauch(KOPF - 130 + ab, KOPF + 4 + ab, 0, 0.55) + (d.gipfel
          ? AB.kette(KOPF - 34 + ab, { seed: 7, n: d.gipfel, taeler: d.taeler, lichter: grenze(d.lichter * 4, 6, 34) })
          : // Noch kein Treffen: Die Bergkette steht gestrichelt da, als Umriss dessen, was kommt.
            `<g opacity="0.7" stroke-dasharray="5 6">${AB.kette(KOPF - 34 + ab, { seed: 7, n: 3, taeler: [], lichter: 0 })}</g>` +
            AB.t(M.B / 2, KOPF - 104 + ab, "Dein erstes Treffen wird hier ein Gipfel.", "klein", { fill: WHITE, anchor: "middle", stark: true }))) +
      portrait +
      AB.t(nx, Y + 462 + ab, kuerzen(shortName(s.me.name) || "Du", "kopf", RE - nx - 110), "kopf") +
      AB.t(nx, Y + 482 + ab, kuerzen(zweite, "klein", RE - nx), "klein", { fill: INK3 }) +
      (d.gipfel ? AB.ikon("hinaus", RE - 10, M.rubrikY - 4, 20, { c: WHITE, rand: true }) : "") +
      AB.t(RE, Y + 462 + ab, "Bearbeiten", "text", { stark: true, anchor: "end" }) +
      // Die Reiter als Pillen wie die Tage unter «Treffen»: der gewählte gefüllt.
      feld(R, Y + 500 + ab, BR, 42, 21, AB.SOFT) +
      feld(R + an * drittel + 3, Y + 503 + ab, drittel - 6, 36, 18, INK) +
      REITER.map((r, i) => AB.t(R + (i + 0.5) * drittel, Y + 526 + ab, r.wort, "text", i === an ? { stark: true, anchor: "middle", fill: GRUND } : { fill: INK2, stark: true, anchor: "middle" })).join("")
    );
  }, [s.me, s.account, w.users, d, reiter, drittel, ab, blobs]);

  const buch = useSzene(() => {
    const breit = BR - BUCH_KLEIN - 16;
    if (!letzte) {
      // Ohne Konto gibt es kein Buch. Mit Konto liegt es bereit: Das erste Blatt beginnt, wer es aufschlägt.
      if (!s.account) return AB.t(R, Y + 600 + ab, "Noch kein Blatt.", "titel") + AB.t(R, Y + 620 + ab, "Nach deinem ersten Treffen liegt hier eines.", "klein", { fill: INK3 });
      return (
        AB.t(R, Y + 574 + ab, "Noch leer", "rubrik", { fill: INK3 }) +
        AB.t(R, Y + 600 + ab, "Dein Notizbuch", "titel") +
        AB.t(R, Y + 620 + ab, kuerzen(vorschlaege.length ? "Ein Treffen füllt das erste Blatt:" : "Ein Blatt je Treffen, und freie dazu.", "klein", breit), "klein", { fill: INK3 }) +
        vorschlaege
          .map((m, i) =>
            AB.bild(stillOf(m.cover), vx(i), Y + 634 + ab, VB, VH, { r: 12, seed: `vs${m.id}`, ueber: AB.hauch(Y + 634 + VH - 56 + ab, Y + 634 + VH + ab, 0, 0.7) }) +
            AB.t(vx(i) + 8, Y + 627 + VH + ab, kuerzen(`${fmtDay(new Date(m.start)).split(" ")[0]} ${fmtTime(new Date(m.start))}`, "rubrik", VB - 12), "rubrik", { fill: WHITE, ls: 0.4 }),
          )
          .join("") +
        knopf(M.hauptY + dy, "Aufschlagen", "Das erste Blatt beginnen.", { breit: breit - 48 }) +
        AB.buchZu(RE - BUCH_KLEIN, BUCH_Y + dy, BUCH_KLEIN, buchArt(0))
      );
    }
    const m = w.meetups[letzte.meetupId];
    const namen = m ? m.attendeeIds.filter((x) => x !== ME).map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean) : [];
    const wann = m ? fmtDay(new Date(m.start)) : letzte.at ? fmtDay(new Date(letzte.at)) : "";
    return (
      AB.t(R, Y + 574 + ab, d.pages.length > 1 ? `Zuletzt · ${d.pages.length} Blätter` : "Zuletzt", "rubrik", { fill: INK3 }) +
      AB.t(R, Y + 600 + ab, kuerzen(letzte.title, "titel", breit), "titel") +
      AB.t(R, Y + 620 + ab, kuerzen(`${wann}${namen.length ? ` · mit ${namen.join(", ")}` : ""}`, "klein", breit), "klein", { fill: INK3 }) +
      knopf(M.hauptY + dy, "Aufschlagen", "Nur du siehst hinein.", { breit: breit - 48 }) +
      AB.buchZu(RE - BUCH_KLEIN, BUCH_Y + dy, BUCH_KLEIN, buchArt(d.pages.length))
    );
  }, [letzte, d.pages.length, w, dy, ab, s.account, vorschlaege, VB]);

  const kacheln = useSzene(
    () =>
      gemerkt.length === 0
        ? AB.t(R, 46, "Noch nichts gemerkt.", "titel") + AB.t(R, 66, "Das Zeichen dafür steht rechts am Einblick", "klein", { fill: INK3 }) + AB.t(R, 84, "und beim Treffen.", "klein", { fill: INK3 })
        : gemerkt
            .map((g, i) => {
              const x = k3x(i % 3), y = 12 + Math.floor(i / 3) * 124, tr = !!g.treffen;
              return (
                kachel(g.bild, x, y, K3, 116, { ueber: AB.decke(x - 4, y - 4, K3 + 8, 124, tr ? M.schleier + 0.02 : 0) + AB.hauch(y - 4, y + 44, tr ? 0 : 0.42, 0) }) +
                (tr ? AB.ikon("berg", x + 21, y + 22, 18, { c: WHITE }) + AB.t(x + 12, y + 54, g.treffen, "klein", { stark: true, fill: WHITE }) : "") +
                AB.ikon("merken", x + K3 - 17, y + 19, 18, { c: WHITE, voll: true, rand: true })
              );
            })
            .join(""),
    [gemerkt, blobs],
  );

  const beitraege = useSzene(
    () =>
      eigene.length === 0
        ? AB.t(R, 46, "Noch kein Einblick.", "titel") +
          AB.t(R, 66, "Ein Foto oder Video mit einem Satz.", "klein", { fill: INK3 }) +
          AB.t(R, 84, "Er bleibt, bis du ihn entfernst.", "klein", { fill: INK3 }) +
          knopf(M.hauptY + dy - LISTE, "Zeigen", "Foto oder Video wählen.")
        : eigene
            .map((r, i) => {
              const x = k3x(i % 3), y = 12 + Math.floor(i / 3) * 124;
              return kachel(r.slides[0], x, y, K3, 116, { ueber: r.slides[0]?.kind === "video" ? AB.hauch(y - 4, y + 44, 0.42, 0) + AB.ikon("spiel", x + 17, y + 19, 16, { c: WHITE, voll: true }) : "" });
            })
            .join(""),
    [eigene, dy, LISTE, blobs],
  );

  const auf = () => {
    const blatt = letzte ?? addPage(app);
    if (blatt) nav.zeigeNotiz(blatt.id, "buch");
  };
  const offen = !!letzte || !!s.account;
  const [teilt, setTeilt] = useState(false);
  const gipfelTeilen = async () => {
    if (teilt) return;
    setTeilt(true);
    try {
      const wie = await teileGipfel({ name: shortName(s.me.name), gipfel: d.gipfel, leute: d.lichter });
      if (wie === "geladen") app.notice.say("Deine Gipfelkarte ist geladen. Die Täler sind nicht drauf.");
    } catch {
      app.notice.say("Die Karte liess sich nicht zeichnen. Versuch es noch einmal.");
    } finally {
      setTeilt(false);
    }
  };

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{`Ich: ${shortName(s.me.name).replace(/\.$/, "")}, ${d.gipfel} Treffen bisher`}</h1>
      <Szene html={kopf} h={H} />
      {d.gipfel > 0 && <Tipp cx={RE - 10} cy={M.rubrikY - 4} label="Gipfelkarte teilen: deine Bergkette als Bild, ohne Täler" onTap={() => void gipfelTeilen()} className="tipp--oben" />}
      <Tipp x={RE - 100} y={Y + 462 + ab - 36} w={108} label="Bearbeiten" onTap={() => nav.open({ k: "ich" })} />
      {REITER.map((r, i) => (
        <Tipp key={r.k} x={R + i * drittel} y={Y + 490 + ab} w={drittel} h={56} label={r.wort} an={reiter === r.k} onTap={() => setReiter(r.k)} />
      ))}
      {zeigen.feld}
      {reiter === "beitraege" && zeigen.stand && (
        <p className="zeile zeile--marke" style={{ left: R, top: Y + 548 + ab, maxWidth: BR }} role="status">
          <StandZeile text={zeigen.stand} />
        </p>
      )}
      {reiter === "buch" ? (
        <>
          <Szene html={buch} h={H} />
          {offen && <Tipp x={R - 8} y={M.hauptY + dy - 28} w={220} label={letzte ? `Notizbuch aufschlagen: ${letzte.title}. Nur du siehst hinein.` : "Notizbuch aufschlagen und das erste Blatt beginnen"} onTap={auf} />}
          {offen && <Tipp x={RE - BUCH_KLEIN} y={BUCH_Y + dy} w={BUCH_KLEIN} h={bh} label="Notizbuch aufschlagen" onTap={auf} />}
          {!letzte && s.account && vorschlaege.map((m, i) => <Tipp key={m.id} x={vx(i)} y={Y + 634 + ab} w={VB} h={VH} label={`Offenes Treffen: ${m.title}, ${fmtDay(new Date(m.start))}`} onTap={() => nav.zeigeTreffen(m.id)} />)}
        </>
      ) : reiter === "beitraege" ? (
        <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
          <div className="inhalt" style={{ height: eh }}>
            <Szene html={beitraege} h={eh} />
            {eigene.length === 0 && <Tipp x={R - 8} y={M.hauptY + dy - LISTE - 28} w={220} label="Zeigen: Foto oder Video wählen" onTap={zeigen.oeffne} />}
            {eigene.map((r, i) => (
              <Tipp key={r.id} x={k3x(i % 3)} y={12 + Math.floor(i / 3) * 124} w={K3} h={116} label={`Dein Einblick: ${r.caption}. Gross ansehen`} onTap={() => nav.zeigeReel(r.id)} />
            ))}
          </div>
        </div>
      ) : (
        <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
          <div className="inhalt" style={{ height: gh }}>
            <Szene html={kacheln} h={gh} />
            {gemerkt.map((g, i) => (
              <Tipp key={g.id} x={k3x(i % 3)} y={12 + Math.floor(i / 3) * 124} w={K3} h={116} label={g.wort} onTap={g.auf} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
