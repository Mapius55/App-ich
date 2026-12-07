// Das Profil eines Menschen (AB_profil): oben sein Bild mit der Bergkette, dann das nächste offene Treffen, dann seine Reels.

import { useEffect, useMemo, useState } from "react";
import type { Id } from "../../domain/types";
import { ME } from "../../domain/types";
import { followersLine, fuerSatz, nextMeetupOf, placesLeft, shortName } from "../../domain/rules";
import { fmtDay, fmtWhen } from "../../domain/time";
import { join, toggleFollow } from "../../app/actions";
import { loadProfile } from "../../app/sync";
import { pastMeetups, peopleMet, reelsOf } from "../../app/world";
import { Szene, Tipp, Zurueck, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK3, K3, M, R, RE, RED, breite, dot, grenze, hash, k3x, kuerzen, stillOf, GRUND, HAIR, umbruch, kapsel } from "../z";
import { artFarbe, feld } from "../karte";

export function Profil({ userId }: { userId: Id }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H } = useBuehne();
  const blobs = useBlobs();
  const u = w.users[userId];
  const gast = !s.account;
  const folgt = s.following.includes(userId);
  // Schreiben steht auf jedem Profil. Eine erste Nachricht geht immer; weiter geht es, wenn die Person antwortet (sagt der Server).
  const schreiben = !!app.remote && !!u;
  // Mit vielen Menschen kennt der Stand nicht jeden: Das Profil holt seine Beiträge und Treffen selbst.
  useEffect(() => {
    void loadProfile(app, userId);
  }, [app, userId]);
  // Vertrauen: Wie viele bestätigt haben, dass dieser Mensch bei einem Treffen wirklich da war. Und ob ich ihn gesperrt habe.
  const [vertrauen, setVertrauen] = useState<{ confirmed: number; blocked: boolean } | null>(null);
  const [sicher, setSicher] = useState(false);
  useEffect(() => {
    setVertrauen(null);
    if (gast || !app.remote || !u || u.sample) return;
    let weg = false;
    app.remote.trust(userId).then((t) => !weg && setVertrauen(t), () => undefined);
    return () => {
      weg = true;
    };
  }, [app, userId, gast, u?.sample]);
  useEffect(() => {
    if (!sicher) return;
    const t = setTimeout(() => setSicher(false), 6000);
    return () => clearTimeout(t);
  }, [sicher]);
  const sperren = async () => {
    const r = app.remote;
    if (!r || !vertrauen) return;
    if (!vertrauen.blocked && !sicher) return setSicher(true);
    setSicher(false);
    const jetzt = !vertrauen.blocked;
    setVertrauen({ ...vertrauen, blocked: jetzt });
    try {
      if (jetzt) await r.insert("sperren", { wen: userId });
      else await r.remove("sperren", { wen: userId });
      app.notice.say(jetzt ? `Gesperrt. ${u ? shortName(u.name) : "Die Person"} kann dir nicht mehr schreiben.` : "Nicht mehr gesperrt.");
    } catch {
      setVertrauen({ ...vertrauen, blocked: !jetzt });
      app.notice.say("Das hat nicht geklappt. Versuch es noch einmal.");
    }
  };

  const d = useMemo(() => {
    const next = nextMeetupOf(userId, Object.values(w.meetups), now);
    const gipfel = pastMeetups(w, now).filter((m) => m.attendeeIds.includes(userId) || m.hostId === userId).length;
    return { next, gipfel, lichter: peopleMet(w, userId, now), reels: reelsOf(w, userId) };
  }, [w, userId, now]);
  const next = d.next;
  const dabei = !!next && next.attendeeIds.includes(ME);
  const frei = next ? placesLeft(next) : 0;
  // Ohne Treffen rücken die Reels nach oben.
  // Name gross über die ganze Breite, darunter die Zeile, dann die beiden Knöpfe: Alles darunter rückt um OY nach unten.
  // Die Zeile unter dem Namen darf zwei Zeilen haben (Befund: «hört mit ru… auf»). Eine zweite Zeile schiebt alles um 19 nach unten.
  const zeile = u ? [u.sample ? "Beispiel" : "", u.region, u.about, followersLine(u.followers)].filter(Boolean).join(" · ") : "";
  const zeilenTeile = umbruch(zeile, "klein", BR).slice(0, 2);
  const ZZ = 19 * Math.max(0, zeilenTeile.length - 1);
  const OY = 58 + ZZ, BY = (bestaetigtDa: boolean) => (bestaetigtDa ? 532 : 516) + ZZ;
  const ry = (next ? 702 : 534) + OY;
  const zeilen = Math.ceil(d.reels.length / 3);
  const SPERR_Y = ry + 12 + Math.max(1, zeilen) * 104 + 40;
  // Melden geht mit Konto bei jedem anderen Menschen, auch bei Beispielen. Es steht unter «Sperren».
  const melden = !gast && !!app.remote && userId !== ME;
  const MELD_Y = vertrauen ? SPERR_Y + 64 : SPERR_Y;
  const h = Math.max(H, (melden ? MELD_Y : SPERR_Y) + 150);
  // Keine Zahl über Menschen (Regel 9): nur, dass andere es bestätigt haben.
  const bestaetigt = vertrauen && vertrauen.confirmed > 0 ? "Von anderen als dabei bestätigt" : "";
  // «Dranbleiben»: Du siehst die Treffen dieses Menschen zuerst. Kein Wort der üblichen Feed-Apps.
  const blickWort = folgt ? "Du bleibst dran" : "Dranbleiben";
  // Bei einem Beispiel sieht der Knopf schon vor dem Tippen anders aus: Es gibt dort niemanden zum Schreiben.
  const schreibWort = u?.sample ? "Nur Beispiel" : "Schreiben";
  const blickB = Math.ceil(breite(blickWort, "text", true)) + 36, schreibB = Math.ceil(breite(schreibWort, "text", true)) + 36;
  const by = BY(!!bestaetigt), schreibX = R + blickB + 8;

  const html = useSzene(() => {
    if (!u) return AB.t(R + 26, M.rubrikY, "Steckbrief", "rubrik", { fill: INK3 }) + AB.t(R, 112, "Diesen Steckbrief gibt es nicht.", "titel");
    // Ein erfundener Mensch der Beispiel-Welt ist als solcher zu erkennen.
    // Die Bestätigungen stehen unter dem Namen, mit einem Haken: Das ist das Zeichen, dass jemand wirklich kommt.
    let s2 =
      // Ohne eigenes Titelbild steht das neueste Bild aus den Einblicken oben: Der Kopf ist nie leer.
      AB.kopfbild(stillOf(u.photo) || stillOf(d.reels[0]?.slides[0]), 430, AB.hauch(0, 120, 0.4, 0) + AB.hauch(300, 434, 0, 0.55) + AB.kette(392, { seed: 1 + (hash(u.id) % 97), n: grenze(d.gipfel + 5, 5, 10), lichter: grenze(d.lichter * 5 + 4, 8, 38) })) +
      AB.t(R, 472, kuerzen(shortName(u.name), "kopf", BR), "kopf") +
      zeilenTeile.map((z, i) => AB.t(R, 496 + i * 19, i === 1 ? kuerzen(z, "klein", BR) : z, "klein", { fill: INK3 })).join("") +
      (bestaetigt ? AB.ikon("haken", R + 7, 512 + ZZ, 14) + AB.t(R + 20, 517 + ZZ, bestaetigt, "klein", { stark: true }) : "") +
      (folgt ? AB.rahmen(R, by, blickB, 40, { r: 20, amp: 0.4, ecke: 0.5 }) : AB.flaeche(R, by, blickB, 40, INK, { r: 20, amp: 0.4, ecke: 0.5 })) +
      AB.t(R + blickB / 2, by + 26, blickWort, "text", { stark: true, anchor: "middle", fill: folgt ? INK : GRUND }) +
      (schreiben
        ? u.sample
          ? AB.rahmen(schreibX, by, schreibB, 40, { r: 20, amp: 0.4, ecke: 0.5, c: HAIR }) + AB.t(schreibX + schreibB / 2, by + 26, schreibWort, "text", { stark: true, anchor: "middle", fill: INK3 })
          : AB.flaeche(schreibX, by, schreibB, 40, AB.SOFT, { r: 20, amp: 0.4, ecke: 0.5 }) + AB.t(schreibX + schreibB / 2, by + 26, schreibWort, "text", { stark: true, anchor: "middle" })
        : "");
    if (next) {
      const wann = new Date(next.start), f = artFarbe(next);
      // Die Karte trägt die Farbe der Art, wie auf Start und in der Woche. Das Foto steht rechts.
      s2 +=
        AB.t(R, 534 + OY, "Nächstes offenes Treffen", "titel") +
        feld(R, 546 + OY, BR, 84, 22, f.bg) +
        AB.bild(stillOf(next.cover), RE - 8 - 68, 554 + OY, 68, 68, { r: 16 }) +
        AB.t(R + 16, 584 + OY, kuerzen(gast ? fmtDay(wann) : fmtWhen(wann), "titel", BR - 32 - 76), "titel", { fill: f.fg }) +
        AB.t(R + 16, 606 + OY, kuerzen(next.title, "klein", BR - 32 - 76, true), "klein", { fill: f.fg2, stark: true }) +
        (!dabei && frei > 0
          ? kapsel(R, 658 + OY, BR, "Ich komm mit", `${frei} von ${next.capacity} frei`)
          : (dabei ? dot(R + 12, 658 + OY, 12, RED, "pf") : AB.ring(R + 12, 658 + OY, 11, { c: AB.GRAU })) +
            AB.t(R + 36, 664 + OY, dabei ? "Du kommst mit" : "Voll", "titel", { fill: dabei ? INK : INK3 }) +
            AB.t(RE, 663 + OY, `${frei} von ${next.capacity} frei`, "klein", { fill: INK3, anchor: "end" }));
    }
    s2 += AB.t(R, ry, "Einblicke", "titel");
    s2 += d.reels.length === 0 ? AB.t(R, ry + 34, "Noch kein Einblick.", "text", { fill: INK3 }) : d.reels.map((r, i) => AB.bild(stillOf(r.slides[0]), k3x(i % 3), ry + 12 + Math.floor(i / 3) * 104, K3, 96)).join("");
    if (vertrauen) {
      s2 +=
        AB.haar(R, SPERR_Y - 28, RE) +
        AB.t(R, SPERR_Y, vertrauen.blocked ? "Gesperrt" : sicher ? "Wirklich sperren?" : "Sperren", "text", { stark: true, fill: INK }) +
        AB.t(R, SPERR_Y + 19, vertrauen.blocked ? "Tippen hebt es auf." : sicher ? "Noch einmal tippen. Ihr könnt euch dann nicht mehr schreiben." : "Wer gesperrt ist, kann dir nicht schreiben.", "klein", { fill: INK3 });
    }
    if (melden) {
      s2 +=
        (vertrauen ? "" : AB.haar(R, MELD_Y - 28, RE)) +
        AB.t(R, MELD_Y, "Melden", "text", { stark: true, fill: INK }) +
        AB.t(R, MELD_Y + 19, "Nur das Team sieht es. Niemand erfährt, von wem.", "klein", { fill: INK3 });
    }
    return s2;
  }, [u, d, next, dabei, frei, folgt, gast, ry, blobs, schreiben, bestaetigt, vertrauen, sicher, SPERR_Y, melden, MELD_Y]);

  if (!u) {
    return (
      <div className="ansicht">
        <Szene html={html} h={H} />
        <Zurueck />
      </div>
    );
  }
  const name = shortName(u.name);
  return (
    <div className="ansicht">
      <div className="rolle" style={{ left: 0, top: 0, width: M.B, height: H }}>
        <div className="inhalt" style={{ height: h }}>
          <h1 className="vorlesen">{`${name}. ${[u.sample ? "Beispiel-Profil" : "", u.region, u.about, followersLine(u.followers), bestaetigt].filter(Boolean).join(", ")}`}</h1>
          <Szene html={html} h={h} />
          <Tipp x={R - 4} y={by - 8} w={blickB + 8} h={56} label={folgt ? `Du bleibst bei ${name} dran. Nicht mehr dranbleiben` : `Bei ${name} dranbleiben: Du siehst die Treffen zuerst`} an={folgt} onTap={() => nav.tun(() => toggleFollow(app, userId))} />
          {schreiben && (
            <Tipp
              x={schreibX - 4}
              y={by - 8}
              w={schreibB + 4}
              h={56}
              label={u.sample ? `${name} ist nur ein Beispiel: Schreiben geht nicht` : `${name} schreiben`}
              onTap={() =>
                nav.tun(() => (u.sample ? app.notice.say(`${name} ist ein Beispiel. Schreib einem echten Menschen.`) : nav.open({ k: "gespraech", key: `d:${userId}` })))
              }
            />
          )}
          {next && <Tipp x={R} y={546 + OY} w={BR} h={84} label={`Nächstes offenes Treffen: ${next.title}, ${fmtDay(new Date(next.start))}`} onTap={() => nav.zeigeTreffen(next.id)} />}
          {next && (dabei || frei > 0) && (
            <Tipp
              x={R - 8}
              y={658 + OY - 28}
              w={220}
              label={dabei ? "Du kommst mit. Zum Weg dorthin" : "Ich komm mit"}
              onTap={() =>
                nav.tun(() => {
                  const r = join(app, next.id);
                  if (r === "dabei") nav.zeigeTreffen(next.id, true);
                  else if (r === "alter" && next.fuer) app.notice.say(fuerSatz(next.fuer, s.alter));
                })
              }
            />
          )}
          {vertrauen && <Tipp x={R - 8} y={SPERR_Y - 24} w={BR + 16} h={52} label={vertrauen.blocked ? `${name} ist gesperrt. Aufheben` : sicher ? `Wirklich ${name} sperren? Ihr könnt euch dann nicht mehr schreiben` : `${name} sperren`} onTap={() => void sperren()} />}
          {melden && <Tipp x={R - 8} y={MELD_Y - 24} w={BR + 16} h={52} label={`${name} dem Team melden`} onTap={() => nav.open({ k: "melden", art: "profil", sache: userId, wen: userId, was: name })} />}
          {d.reels.map((r, i) => (
            <Tipp key={r.id} x={k3x(i % 3)} y={ry + 12 + Math.floor(i / 3) * 104} w={K3} h={96} label={`Einblick: ${r.caption}`} onTap={() => nav.zeigeReel(r.id)} />
          ))}
        </div>
      </div>
      <Zurueck hell />
    </div>
  );
}
