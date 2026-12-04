// Der Ort «Ich» (AB_ich, AB_buch): oben dein Bild mit der Bergkette. Jedes Treffen ist ein Gipfel,
// ein verpasstes ein Tal, das nur du siehst. Darunter das Notizbuch und was du dir gemerkt hast.

import { useMemo, useState } from "react";
import { ME } from "../../domain/types";
import { shortName } from "../../domain/rules";
import { fmtDay } from "../../domain/time";
import { addPage } from "../../app/actions";
import { myHistory, myPages, myUpcoming, peopleMet } from "../../app/world";
import { Szene, Tipp, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK3, K3, M, R, RE, WHITE, bildnis, grenze, k3x, kuerzen, stillOf } from "../z";

const vorname = (name: string) => name.trim().split(/\s+/)[0] ?? "";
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
  const [reiter, setReiter] = useState<"buch" | "gemerkt">("buch");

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
  const mitte = (R + RE) / 2;
  const bh = (BUCH_KLEIN * AB.BUCH.h) / AB.BUCH.b;

  const gemerkt = useMemo(
    () => [
      ...s.saved.map((id) => w.reels.find((r) => r.id === id)).filter((r) => !!r).map((r) => ({ id: r.id, bild: stillOf(r.slides[0]), treffen: "", wort: `Reel: ${r.caption}`, auf: () => nav.zeigeReel(r.id) })),
      ...s.savedMeetups.map((id) => w.meetups[id]).filter((m) => !!m).map((m) => ({ id: m.id, bild: stillOf(m.cover), treffen: fmtDay(new Date(m.start)), wort: `Treffen: ${m.title}`, auf: () => nav.zeigeTreffen(m.id) })),
    ],
    [s.saved, s.savedMeetups, w, nav],
  );
  const LISTE = 540, LISTE_H = H - LISTE;
  const gh = Math.max(LISTE_H, 12 + Math.ceil(gemerkt.length / 3) * 124 + 96);

  const kopf = useSzene(() => {
    const foto = stillOf(s.me.photo) || stillOf(d.naechstes?.cover) || "media/r02.jpg";
    const a = reiter === "buch";
    // Mit Profilbild rückt der Name daneben.
    const ich = w.users[ME], portrait = bildnis(ich, R + 24, 462, 24), nx = portrait ? R + 60 : R;
    const zweite = [s.account ? `@${s.account.username}` : "", d.taeler.length ? "Das Tal siehst nur du." : d.gipfel ? "Jedes Treffen ein Gipfel." : "Hier wächst deine Bergkette."].filter(Boolean).join(" · ");
    return (
      AB.kopfbild(foto, 420, AB.hauch(0, 120, 0.4, 0) + AB.hauch(290, 424, 0, 0.55) + (d.gipfel ? AB.kette(386, { seed: 7, n: d.gipfel, taeler: d.taeler, lichter: grenze(d.lichter * 4, 6, 34) }) : "")) +
      portrait +
      AB.t(nx, 462, kuerzen(shortName(s.me.name) || "Du", "kopf", RE - nx - 110), "kopf") +
      AB.t(nx, 482, kuerzen(zweite, "klein", RE - nx), "klein", { fill: INK3 }) +
      AB.t(RE, 462, "Bearbeiten", "text", { stark: true, anchor: "end" }) +
      AB.t((R + mitte) / 2, 524, "Notizbuch", "text", a ? { stark: true, anchor: "middle" } : { fill: INK3, anchor: "middle" }) +
      AB.t((mitte + RE) / 2, 524, "Gemerkt", "text", a ? { fill: INK3, anchor: "middle" } : { stark: true, anchor: "middle" }) +
      AB.haar(R, 538, RE) +
      (a ? AB.strecke(R, 538, mitte, 538, { w: 2.4, wackel: 0.4 }) : AB.strecke(mitte, 538, RE, 538, { w: 2.4, wackel: 0.4 }))
    );
  }, [s.me, s.account, w.users, d, reiter, blobs]);

  const buch = useSzene(() => {
    const breit = BR - BUCH_KLEIN - 16;
    if (!letzte) {
      // Ohne Konto gibt es kein Buch. Mit Konto liegt es bereit: Das erste Blatt beginnt, wer es aufschlägt.
      if (!s.account) return AB.t(R, 600, "Noch kein Blatt.", "titel") + AB.t(R, 620, "Nach deinem ersten Treffen liegt hier eines.", "klein", { fill: INK3 });
      return (
        AB.t(R, 574, "NOCH LEER", "rubrik", { fill: INK3 }) +
        AB.t(R, 600, "Dein Notizbuch", "titel") +
        AB.t(R, 620, kuerzen("Ein Blatt je Treffen, und freie dazu.", "klein", breit), "klein", { fill: INK3 }) +
        AB.knopf(M.hauptY + dy, "Aufschlagen", "Das erste Blatt beginnen.") +
        AB.buchZu(RE - BUCH_KLEIN, 552 + dy, BUCH_KLEIN, buchArt(0))
      );
    }
    const m = w.meetups[letzte.meetupId];
    const namen = m ? m.attendeeIds.filter((x) => x !== ME).map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean) : [];
    const wann = m ? fmtDay(new Date(m.start)) : letzte.at ? fmtDay(new Date(letzte.at)) : "";
    return (
      AB.t(R, 574, d.pages.length > 1 ? `ZULETZT · ${d.pages.length} BLÄTTER` : "ZULETZT", "rubrik", { fill: INK3 }) +
      AB.t(R, 600, kuerzen(letzte.title, "titel", breit), "titel") +
      AB.t(R, 620, kuerzen(`${wann}${namen.length ? ` · mit ${namen.join(", ")}` : ""}`, "klein", breit), "klein", { fill: INK3 }) +
      AB.knopf(M.hauptY + dy, "Aufschlagen", "Nur du siehst hinein.") +
      AB.buchZu(RE - BUCH_KLEIN, 552 + dy, BUCH_KLEIN, buchArt(d.pages.length))
    );
  }, [letzte, d.pages.length, w, dy, s.account]);

  const kacheln = useSzene(
    () =>
      gemerkt.length === 0
        ? AB.t(R, 46, "Noch nichts gemerkt.", "titel") + AB.t(R, 66, "Das Zeichen dafür steht rechts am Reel und beim Treffen.", "klein", { fill: INK3 })
        : gemerkt
            .map((g, i) => {
              const x = k3x(i % 3), y = 12 + Math.floor(i / 3) * 124, tr = !!g.treffen;
              return (
                AB.bild(g.bild, x, y, K3, 116, { ueber: AB.decke(x - 4, y - 4, K3 + 8, 124, tr ? M.schleier + 0.02 : 0) + AB.hauch(y - 4, y + 44, tr ? 0 : 0.42, 0) }) +
                (tr ? AB.ikon("berg", x + 21, y + 22, 18, { c: WHITE }) + AB.t(x + 12, y + 54, g.treffen, "klein", { stark: true, fill: WHITE }) : "") +
                AB.ikon("merken", x + K3 - 17, y + 19, 18, { c: WHITE, voll: true, rand: true })
              );
            })
            .join(""),
    [gemerkt, blobs],
  );

  const auf = () => {
    const blatt = letzte ?? addPage(app);
    if (blatt) nav.zeigeNotiz(blatt.id, "buch");
  };
  const offen = !!letzte || !!s.account;

  return (
    <div className="ansicht">
      <h1 className="vorlesen">{`Ich. ${shortName(s.me.name)}. ${d.gipfel} Treffen bisher.`}</h1>
      <Szene html={kopf} h={H} />
      <Tipp x={RE - 100} y={462 - 36} w={108} label="Bearbeiten" onTap={() => nav.open({ k: "ich" })} />
      <Tipp x={R} y={496} w={BR / 2} h={48} label="Notizbuch" an={reiter === "buch"} onTap={() => setReiter("buch")} />
      <Tipp x={mitte} y={496} w={BR / 2} h={48} label="Gemerkt" an={reiter === "gemerkt"} onTap={() => setReiter("gemerkt")} />
      {reiter === "buch" ? (
        <>
          <Szene html={buch} h={H} />
          {offen && <Tipp x={R - 8} y={M.hauptY + dy - 28} w={220} label={letzte ? `Notizbuch aufschlagen: ${letzte.title}. Nur du siehst hinein.` : "Notizbuch aufschlagen und das erste Blatt beginnen"} onTap={auf} />}
          {offen && <Tipp x={RE - BUCH_KLEIN} y={552 + dy} w={BUCH_KLEIN} h={bh} label="Notizbuch aufschlagen" onTap={auf} />}
        </>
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
