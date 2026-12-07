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
import { AB, BR, GRUND, INK, INK2, INK3, K3, M, R, RE, TINTE, WHITE, bildnis, grenze, k3x, kachel, kuerzen, stillOf, stempel, knopf, umbruch } from "../z";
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

/** Ein offenes Blatt, leicht schräg: weisses Papier mit Schatten. Die Schrift darauf ist Tinte, auch im Dunkeln. */
const BLATT = { b: 168, h: 214 };
const T1 = TINTE.INK, T2 = TINTE.INK2, T3 = TINTE.INK3;
function blattKarte(x: number, y: number, rot: number, seed: string, inhalt: string, entwurf = false): string {
  return (
    `<g transform="rotate(${rot} ${x + BLATT.b / 2} ${y + BLATT.h / 2})">` +
    (entwurf
      ? feld(x, y, BLATT.b, BLATT.h, 6, AB.SOFT, ` stroke="${INK3}" stroke-width="1.4" stroke-dasharray="6 5"`)
      : AB.flaeche(x + 2, y + 4, BLATT.b, BLATT.h, AB.DUNKEL, { r: 6, amp: 0.3, ecke: 0.4, opacity: 0.16, seed: "bs" + seed }) + feld(x, y, BLATT.b, BLATT.h, 6, "#FFFFFF", ` stroke="#E3E4E8" stroke-width="1"`)) +
    inhalt +
    "</g>"
  );
}
/** Das erste Blatt, noch leer: ein gestrichelter Rahmen fürs Foto und Linien zum Schreiben. */
function leeresBlatt(x: number, y: number): string {
  return (
    AB.hand(x + 14, y + 32, "Blatt 1", { size: 20, rot: -1, fill: T1 }) +
    `<rect x="${x + 16}" y="${y + 48}" width="${BLATT.b - 32}" height="88" rx="4" fill="none" stroke="${T3}" stroke-width="1.4" stroke-dasharray="5 4"/>` +
    AB.ikon("foto", x + BLATT.b / 2, y + 84, 22, { c: T3 }) +
    AB.t(x + BLATT.b / 2, y + 120, "Foto vom Treffen", "klein", { fill: T3, anchor: "middle" }) +
    [160, 182].map((ly) => AB.strecke(x + 16, y + ly, x + BLATT.b - 16, y + ly, { w: 1, c: "#C9CED3", wackel: 0.4 })).join("") +
    AB.hand(x + 16, y + 176, "Wer war dabei?", { size: 15, rot: -1, fill: T2 })
  );
}
/** Das Blatt fürs nächste Treffen: noch nicht geklebt, das Foto des Treffens nur blass. */
function kommtBlatt(m: Meetup, x: number, y: number): string {
  const src = stillOf(m.cover);
  return (
    AB.hand(x + 14, y + 26, "kommt noch", { size: 15, rot: -1, fill: INK2 }) +
    AB.t(x + 14, y + 48, kuerzen(m.title, "text", BLATT.b - 28, true), "text", { fill: INK, stark: true }) +
    (src ? `<g opacity="0.45">${AB.bild(src, x + 18, y + 64, BLATT.b - 36, 96, { r: 4, amp: 0, ecke: 0, seed: "kb" + m.id })}</g>` : "") +
    AB.t(x + 16, y + 184, kuerzen(`${fmtDay(new Date(m.start))} · ${fmtTime(new Date(m.start))}`, "klein", BLATT.b - 30), "klein", { fill: INK2, stark: true }) +
    AB.t(x + 16, y + 202, "Danach klebst du hier.", "klein", { fill: INK3 })
  );
}
/** Was auf einem Blatt klebt, im Kleinen: Datum, Titel, das erste Foto, ein Satz. */
function blattInhalt(p: Page, w: World, x: number, y: number): string {
  const m = w.meetups[p.meetupId];
  const datum = m ? new Date(m.start) : p.at ? new Date(p.at) : null;
  const foto = p.items.find((it) => it.kind === "foto");
  const src = foto && foto.kind === "foto" ? stillOf(foto.media) : stillOf(m?.cover);
  const text = p.items.find((it) => it.kind === "text");
  const namen = m ? m.attendeeIds.filter((x) => x !== ME).map((x) => vorname(w.users[x]?.name ?? "")).filter(Boolean) : [];
  const satz = text && text.kind === "text" ? text.text : "";
  const unten = satz || (namen.length ? `mit ${namen.slice(0, 3).join(", ")}` : p.items.length ? "" : "noch leer");
  return (
    // Ein freies Blatt heisst schon nach seinem Tag: Dann steht das Datum nicht zweimal da.
    (datum && m ? AB.t(x + 14, y + 26, fmtDay(datum), "klein", { fill: T2, stark: true }) : "") +
    AB.t(x + 14, y + (m ? 48 : 34), kuerzen(p.title || "Freies Blatt", "text", BLATT.b - 28, true), "text", { fill: T1, stark: true }) +
    (src
      ? AB.kleb(src, x + 18, y + 64, BLATT.b - 36, 96, (p.id.length % 5) - 2) + stempel(x + BLATT.b - 24, y + 66, 13, -12) + (unten ? AB.t(x + 16, y + 190, kuerzen(unten, "klein", BLATT.b - 30), "klein", { fill: T2 }) : "")
      : satz
        ? // Ohne Foto steht der Satz gross auf dem Blatt, wie geschrieben.
          umbruch(satz, "titel", BLATT.b - 40).slice(0, 5).map((z, i) => AB.hand(x + 16, y + 80 + i * 26, z, { size: 19, rot: -1, fill: T1 })).join("")
        : `<rect x="${x + 18}" y="${y + 64}" width="${BLATT.b - 36}" height="96" rx="4" fill="none" stroke="${T3}" stroke-width="1.4" stroke-dasharray="5 4"/>` + (unten ? AB.t(x + 16, y + 190, kuerzen(unten, "klein", BLATT.b - 30), "klein", { fill: T2 }) : ""))
  );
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
  const VX = R + BLATT.b + 26, VB = RE - VX - 4;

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
          : // Noch kein Treffen: Die Bergkette steht gestrichelt da, als Umriss dessen, was kommt.
            `<g opacity="0.7" stroke-dasharray="5 6">${AB.kette(KOPF - 34 + ab, { seed: 7, n: 3, taeler: [], lichter: 0 })}</g>` +
            AB.t(M.B / 2, KOPF - 104 + ab, "Hier wachsen deine Berge.", "klein", { fill: WHITE, anchor: "middle", stark: true }))) +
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
  const karten = d.pages.slice(0, 3);
  // Ist noch Platz, liegt daneben schon das Blatt fürs nächste eigene Treffen, gestrichelt: Es füllt sich danach.
  const kommt = karten.length < 3 ? d.naechstes : undefined;
  const kartenLage = [
    { x: R, y: KY, rot: -4 },
    { x: RE - BLATT.b, y: KY + 8, rot: 3 },
    { x: R + 92, y: KY - 6, rot: -1 },
  ];
  const buch = useSzene(() => {
    if (!letzte) {
      const leer = blattKarte(R, KY, -3, "leer", leeresBlatt(R, KY));
      // Ohne Konto gibt es kein Buch. Mit Konto liegt es bereit: Das erste Blatt beginnt, wer es aufschlägt.
      if (!s.account) return leer + AB.t(RE, KY + 40, "Noch kein Blatt.", "titel", { anchor: "end" }) + AB.t(RE, KY + 62, "Nach deinem ersten Treffen", "klein", { fill: INK3, anchor: "end" }) + AB.t(RE, KY + 80, "liegt hier eines.", "klein", { fill: INK3, anchor: "end" });
      return (
        leer +
        vorschlaege
          .map((m, i) => {
            const x = VX, y = KY + 6 + i * 78, rot = [3, -2, 4][i];
            const wann = `${fmtDay(new Date(m.start)).split(" ")[0]} ${fmtTime(new Date(m.start))}`;
            // Ein Foto zum Einkleben, mit weissem Rand; die Zeit steht unten im Bild.
            return (
              `<g transform="rotate(${rot} ${x + VB / 2} ${y + 29})">` +
              AB.flaeche(x - 4, y - 3, VB + 8, 66, AB.DUNKEL, { r: 2, amp: 0.3, opacity: 0.16, seed: "vs" + m.id }) +
              feld(x - 5, y - 5, VB + 10, 68, 2, "#FFFFFF") +
              // Runde 16 (simuliert): «abgeschnittene Titel». Zeit und Titel stehen auf zwei Zeilen, der Titel ganz vorne.
              AB.bild(stillOf(m.cover), x, y, VB, 58, { r: 1, amp: 0, ecke: 0, seed: "vb" + m.id, ueber: AB.hauch(y + 4, y + 58, 0, 0.78) + AB.t(x + 8, y + 33, wann, "klein", { fill: WHITE }) + AB.t(x + 8, y + 51, kuerzen(m.title, "klein", VB - 14, true), "klein", { fill: WHITE, stark: true }) }) +
              // Kein Klebeband mehr (Runde 17, simuliert): Den Stempel gibt es erst, wenn das Treffen im Buch steht.
              "</g>"
            );
          })
          .join("") +
        knopf(KNOPF_Y, "Aufschlagen", vorschlaege.length ? "Ein Treffen rechts füllt das erste Blatt." : "Das erste Blatt beginnen.")
      );
    }
    return (
      (kommt ? blattKarte(kartenLage[karten.length].x, kartenLage[karten.length].y, kartenLage[karten.length].rot, "kommt", kommtBlatt(kommt, kartenLage[karten.length].x, kartenLage[karten.length].y), true) : "") +
      karten
        .map((p, i) => ({ p, i }))
        .reverse()
        .map(({ p, i }) => blattKarte(kartenLage[i].x, kartenLage[i].y, kartenLage[i].rot, p.id, blattInhalt(p, w, kartenLage[i].x, kartenLage[i].y)))
        .join("") +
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
            <Tipp key={p.id} x={kartenLage[i].x + (i === 2 ? 40 : 0)} y={kartenLage[i].y + (i === 2 ? -6 : 0)} w={i === 2 ? BLATT.b - 80 : BLATT.b} h={i === 2 ? 40 : BLATT.h} label={`Blatt «${p.title}» aufschlagen`} onTap={() => nav.zeigeNotiz(p.id, "buch")} />
          ))}
          {letzte && kommt && <Tipp x={kartenLage[karten.length].x} y={kartenLage[karten.length].y} w={BLATT.b} h={BLATT.h} label={`Kommt noch: ${kommt.title}, ${fmtDay(new Date(kommt.start))}. Danach klebst du hier`} onTap={() => nav.zeigeTreffen(kommt.id)} />}
          {!letzte && s.account && vorschlaege.map((m, i) => <Tipp key={m.id} x={VX} y={KY + 6 + i * 78} w={VB} h={62} label={`Offenes Treffen: ${m.title}, ${fmtDay(new Date(m.start))}`} onTap={() => nav.zeigeTreffen(m.id)} />)}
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
