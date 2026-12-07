// Der Ort «Ich» (AB_ich, AB_buch): oben dein Bild mit der Bergkette. Jedes Treffen ist ein Gipfel,
// ein verpasstes ein Tal, das nur du siehst. Darunter das Notizbuch, deine Beiträge und was du dir gemerkt hast.
// Die Beiträge stehen im Heft nicht an diesem Ort: Im Test suchte man sie hier und fand sie nicht.

import { useMemo, useState } from "react";
import { ME } from "../../domain/types";
import type { Meetup, Page, World } from "../../domain/types";
import { shortName } from "../../domain/rules";
import { fmtDay, fmtTime } from "../../domain/time";
import { addPage } from "../../app/actions";
import { myHistory, myPages, myUpcoming, peopleMet, reelsOf, upcomingMeetups } from "../../app/world";
import { gegendVon, liegtIn } from "../../domain/gegend";
import { Szene, Tipp, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { StandZeile, useAuswahl } from "../bild";
import { teileGipfel } from "../gipfelkarte";
import { AB, BR, GRUND, INK, INK2, INK3, K3, M, R, RE, RED, WHITE, bildnis, grenze, k3x, kachel, kuerzen, stillOf, stempel, knopf, umbruch, nameFarben } from "../z";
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
/** So breit liegt das Buch auf dem Bildschirm «Ich». */
export const BUCH_KLEIN = 100;
/** Dasselbe Buch, klein und gross: gleiche Narbung, gleicher Schatten. */
export const buchArt = (blaetter: number) => ({ dicke: grenze(blaetter + 2, 3, 6), weich: 14, wolke: 0.26 });

/**
 * Die Blätter des Notizbuchs auf «Ich» (Runde 18, simuliert: «Handschrift und schräge Blätter wie ein Poesiealbum»,
 * «wie ein Schulheft»). Jedes Blatt ist jetzt eine Karte mit runden Ecken: das Foto vom Treffen randlos, Tag, Titel und
 * wer dabei war weiss im Bild, oben der Gipfelstempel. Keine Schreibschrift, kein Papier. Im Buch selbst bleibt alles.
 */
const BLATT = { b: (BR - 12) / 2, h: 214 };
function karte(x: number, y: number, seed: string, o: { src?: string; oben?: string; titel: string; unten?: string; satz?: string; stempelt?: boolean }): string {
  const { b, h } = BLATT;
  if (!o.src) {
    // Ohne Foto steht der Satz gross auf der Karte.
    const zeilen = umbruch(o.satz || o.unten || "", "titel", b - 32).slice(0, 4);
    return (
      feld(x, y, b, h, 20, AB.SOFT) +
      (o.oben ? AB.t(x + 16, y + 30, o.oben, "klein", { fill: INK2, stark: true }) : "") +
      AB.t(x + 16, y + (o.oben ? 54 : 34), kuerzen(o.titel, "text", b - 32, true), "text", { fill: INK, stark: true }) +
      zeilen.map((z, i) => AB.t(x + 16, y + 96 + i * 26, z, "titel", { fill: INK })).join("") +
      (o.stempelt ? stempel(x + b - 24, y + 24, 13, -12) : "")
    );
  }
  return (
    AB.bild(o.src, x, y, b, h, {
      r: 20, amp: 0, ecke: 0, seed: "ka" + seed,
      ueber:
        AB.hauch(y + h * 0.38, y + h, 0, 0.82) +
        (o.oben ? AB.t(x + 14, y + h - 62, o.oben, "klein", { fill: WHITE, stark: true }) : "") +
        AB.t(x + 14, y + h - 39, kuerzen(o.titel, "text", b - 28, true), "text", { fill: WHITE, stark: true }) +
        (o.unten ? AB.t(x + 14, y + h - 18, kuerzen(o.unten, "klein", b - 28), "klein", { fill: WHITE }) : ""),
    }) + (o.stempelt ? stempel(x + b - 24, y + 24, 13, -12) : "")
  );
}
/** Das erste Blatt, noch leer: ein eigener kleiner Berg mit dem roten Plus, wie vorne auf «Start». */
function leeresBlatt(x: number, y: number, name: string): string {
  const { b, h } = BLATT, cx = x + b / 2, boden = y + 128, top = boden - 76, hw = 52, [f1, f2] = nameFarben(name);
  const d = `M${cx - hw} ${boden}C${cx - hw * 0.8} ${boden - 47} ${cx - hw * 0.42} ${top} ${cx} ${top}C${cx + hw * 0.42} ${top} ${cx + hw * 0.8} ${boden - 47} ${cx + hw} ${boden}Z`;
  return (
    feld(x, y, b, h, 20, AB.SOFT) +
    // Der eigene Berg trägt die Farben des eigenen Namens, wie beim Konto.
    `<defs><linearGradient id="ib-farbe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${f1}"/><stop offset="1" stop-color="${f2}"/></linearGradient></defs>` +
    `<path d="${d}" fill="url(#ib-farbe)"/>` +
    `<circle cx="${cx}" cy="${top - 2}" r="17" fill="${AB.SOFT}"/><circle cx="${cx}" cy="${top - 2}" r="14.5" fill="${RED}"/>` +
    AB.ikon("plus", cx, top - 2, 14, { c: WHITE, w: 2.4 }) +
    AB.t(x + 16, y + 160, "Dein erstes Blatt", "text", { fill: INK, stark: true }) +
    AB.t(x + 16, y + 180, "Fotos, wer dabei war,", "klein", { fill: INK2 }) +
    AB.t(x + 16, y + 197, "ein Satz. Nur für dich.", "klein", { fill: INK2 })
  );
}
/** Das Blatt fürs nächste Treffen: gestrichelt, das Foto des Treffens nur blass. */
function kommtBlatt(m: Meetup, x: number, y: number): string {
  const src = stillOf(m.cover), { b, h } = BLATT;
  return (
    (src ? `<g opacity="0.4">${AB.bild(src, x, y, b, h, { r: 20, amp: 0, ecke: 0, seed: "kb" + m.id })}</g>` : "") +
    feld(x, y, b, h, 20, "none", ` stroke="${INK3}" stroke-width="1.6" stroke-dasharray="6 5"`) +
    AB.t(x + 14, y + 30, "kommt noch", "klein", { fill: INK, stark: true }) +
    AB.t(x + 14, y + h - 58, kuerzen(`${fmtDay(new Date(m.start))} · ${fmtTime(new Date(m.start))}`, "klein", b - 28), "klein", { fill: INK, stark: true }) +
    AB.t(x + 14, y + h - 36, kuerzen(m.title, "text", b - 28, true), "text", { fill: INK, stark: true }) +
    AB.t(x + 14, y + h - 16, "Danach kommt es hierhin.", "klein", { fill: INK2 })
  );
}
/** Was auf einem Blatt klebt, im Kleinen: Datum, Titel, das erste Foto, ein Satz oder wer dabei war. */
function blattInhalt(p: Page, w: World, x: number, y: number): string {
  const m = w.meetups[p.meetupId];
  const datum = m ? new Date(m.start) : p.at ? new Date(p.at) : null;
  const foto = p.items.find((it) => it.kind === "foto");
  const src = foto && foto.kind === "foto" ? stillOf(foto.media) : stillOf(m?.cover);
  const text = p.items.find((it) => it.kind === "text");
  const namen = m ? m.attendeeIds.filter((x) => x !== ME).map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean) : [];
  const satz = text && text.kind === "text" ? text.text : "";
  const unten = satz || (namen.length ? `mit ${namen.slice(0, 3).join(", ")}` : p.items.length ? "" : "noch leer");
  return karte(x, y, p.id, { src: src || undefined, oben: datum && m ? fmtDay(datum) : undefined, titel: p.title || "Freies Blatt", unten, satz, stempelt: !!m });
}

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
  // Die Vorschläge kleben rechts neben dem leeren Blatt, untereinander.
  const VX = R + BLATT.b + 12, VB = RE - VX;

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
    const linie = d.taeler.length ? "Ein Tal heisst verpasst. Nur du siehst es." : "Jedes Treffen ein Gipfel.";
    const zweite = [s.account ? `@${s.account.username}` : "", s.me.about?.trim() || linie].filter(Boolean).join(" · ");
    const an = REITER.findIndex((r) => r.k === reiter);
    return (
      AB.kopfbild(foto, KOPF + ab, AB.hauch(0, 120, 0.4, 0) + AB.hauch(KOPF - 130 + ab, KOPF + 4 + ab, 0, 0.55) + (d.gipfel
          ? AB.kette(KOPF - 34 + ab, { seed: 7, n: d.gipfel, taeler: d.taeler, lichter: grenze(d.lichter * 4, 6, 34) })
          : // Noch kein Treffen: keine Linie über dem Bild (Runde 18, simuliert: «Berge nur dort, wo sie etwas bedeuten»).
            "")) +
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

  // Runde 8 (simuliert): «Das rote Buch wirkt wie Moleskine-Nostalgie», «lieber lebendige Seiten mit Fotos».
  // Jetzt liegen die letzten Blätter offen da, leicht schräg, mit dem, was darauf klebt. Ein Tipp schlägt das Blatt auf.
  const KY = Y + 566 + ab;
  // Runde 10: Zwischen den Blättern und dem Knopf klaffte eine Lücke. Der Knopf rückt unter die Blätter, höchstens bis an seinen üblichen Ort.
  const KNOPF_Y = Math.min(M.hauptY + dy, KY + BLATT.h + 64);
  const karten = d.pages.slice(0, 2);
  // Ist noch Platz, liegt daneben schon das Blatt fürs nächste eigene Treffen, gestrichelt: Es füllt sich danach.
  const kommt = karten.length < 2 ? d.naechstes : undefined;
  const kartenLage = [
    { x: R, y: KY },
    { x: RE - BLATT.b, y: KY },
  ];
  const buch = useSzene(() => {
    if (!letzte) {
      const leer = leeresBlatt(R, KY, s.account?.username ?? s.me.name ?? "");
      // Ohne Konto gibt es kein Buch. Mit Konto liegt es bereit: Das erste Blatt beginnt, wer es aufschlägt.
      if (!s.account) return leer + AB.t(RE, KY + 40, "Noch kein Blatt.", "titel", { anchor: "end" }) + AB.t(RE, KY + 62, "Nach deinem ersten Treffen", "klein", { fill: INK3, anchor: "end" }) + AB.t(RE, KY + 80, "liegt hier eines.", "klein", { fill: INK3, anchor: "end" });
      return (
        leer +
        vorschlaege
          .map((m, i) => {
            const x = VX, y = KY + i * 74;
            const wann = `${fmtDay(new Date(m.start)).split(" ")[0]} ${fmtTime(new Date(m.start))}`;
            // Runde 18 (simuliert): keine schrägen Fotos mit weissem Rand mehr. Runde Kacheln, Zeit und Titel im Bild.
            return AB.bild(stillOf(m.cover), x, y, VB, 66, { r: 16, amp: 0, ecke: 0, seed: "vb" + m.id, ueber: AB.hauch(y + 4, y + 66, 0, 0.8) + AB.t(x + 12, y + 37, wann, "klein", { fill: WHITE }) + AB.t(x + 12, y + 56, kuerzen(m.title, "klein", VB - 22, true), "klein", { fill: WHITE, stark: true }) });
          })
          .join("") +
        knopf(KNOPF_Y, "Aufschlagen", vorschlaege.length ? "Ein Treffen rechts füllt das erste Blatt." : "Das erste Blatt beginnen.")
      );
    }
    return (
      (kommt ? kommtBlatt(kommt, kartenLage[karten.length].x, kartenLage[karten.length].y) : "") +
      karten.map((p, i) => blattInhalt(p, w, kartenLage[i].x, kartenLage[i].y)).join("") +
      knopf(KNOPF_Y, "Aufschlagen", `${d.pages.length === 1 ? "Ein Blatt" : `${d.pages.length} Blätter`} · nur du siehst hinein.`)
    );
  }, [letzte, karten, d.pages.length, w, KNOPF_Y, ab, s.account, vorschlaege, KY, blobs, kommt]);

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
          {offen && <Tipp x={R - 8} y={KNOPF_Y - 28} w={BR} label={letzte ? `Notizbuch aufschlagen: ${letzte.title}. Nur du siehst hinein.` : "Notizbuch aufschlagen und das erste Blatt beginnen"} onTap={auf} />}
          {!letzte && s.account && <Tipp x={R} y={KY} w={BLATT.b} h={BLATT.h} label="Das erste Blatt beginnen" onTap={auf} />}
          {karten.map((p, i) => (
            <Tipp key={p.id} x={kartenLage[i].x} y={kartenLage[i].y} w={BLATT.b} h={BLATT.h} label={`Blatt «${p.title}» aufschlagen`} onTap={() => nav.zeigeNotiz(p.id, "buch")} />
          ))}
          {letzte && kommt && <Tipp x={kartenLage[karten.length].x} y={kartenLage[karten.length].y} w={BLATT.b} h={BLATT.h} label={`Kommt noch: ${kommt.title}, ${fmtDay(new Date(kommt.start))}. Danach klebst du hier`} onTap={() => nav.zeigeTreffen(kommt.id)} />}
          {!letzte && s.account && vorschlaege.map((m, i) => <Tipp key={m.id} x={VX} y={KY + i * 74} w={VB} h={66} label={`Offenes Treffen: ${m.title}, ${fmtDay(new Date(m.start))}`} onTap={() => nav.zeigeTreffen(m.id)} />)}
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
