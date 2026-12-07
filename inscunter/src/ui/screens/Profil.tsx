// Das Profil eines Menschen (AB_profil): oben ein schmales Bild mit der Bergkette, darauf sein Gesicht, dann das
// nächste offene Treffen, dann seine Einblicke. Rückmeldung aus dem ersten Test: «Das grosse Bild oben schränkt im
// Profil die Übersicht ein» und «nicht wirklich zentriert». Darum ist der Kopf schmal und Name und Knöpfe stehen mittig.

import { useEffect, useMemo, useState } from "react";
import type { Id } from "../../domain/types";
import { ME } from "../../domain/types";
import { followersLine, fuerSatz, nextMeetupOf, placesLeft, shortName } from "../../domain/rules";
import { fmtDay, fmtWhen } from "../../domain/time";
import { join, toggleFollow } from "../../app/actions";
import { loadProfile } from "../../app/sync";
import { pastMeetups, peopleMet, reelsOf } from "../../app/world";
import { Szene, Tipp, Zurueck, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK3, K3, M, R, RE, RED, breite, dot, farbe, gesicht, grenze, hash, k3x, kachel, kuerzen, stillOf, GRUND, HAIR, umbruch, kapsel } from "../z";
import { artFarbe, feld } from "../karte";

/** Höhe des Bildes oben und Halbmesser des Gesichts, das auf seiner Kante sitzt. */
const KOPF = 176, GR = 40;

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
  // Der Kopf ist schmal, das Gesicht sitzt auf seiner Kante. Darunter mittig: Name, Zeile, Bestätigung, Knöpfe.
  // Die Zeile unter dem Namen darf zwei Zeilen haben (Befund: «hört mit ru… auf»). Eine zweite Zeile schiebt alles um 19 nach unten.
  const zeile = u ? [u.sample ? "Beispiel" : "", u.region, u.about, followersLine(u.followers)].filter(Boolean).join(" · ") : "";
  const zeilenTeile = umbruch(zeile, "klein", BR).slice(0, 2);
  const ZZ = 19 * Math.max(0, zeilenTeile.length - 1);
  const NAME_Y = KOPF + GR + 36, ZEILE_Y = NAME_Y + 24;
  const BY = (bestaetigtDa: boolean) => ZEILE_Y + 20 + ZZ + (bestaetigtDa ? 22 : 0);
  // Keine Zahl über Menschen (Regel 9): nur, dass andere es bestätigt haben.
  const bestaetigt = vertrauen && vertrauen.confirmed > 0 ? "Von anderen als dabei bestätigt" : "";
  // «Dranbleiben»: Du siehst die Treffen dieses Menschen zuerst. Kein Wort der üblichen Feed-Apps.
  const blickWort = folgt ? "Du bleibst dran" : "Dranbleiben";
  // Bei einem Beispiel sieht der Knopf schon vor dem Tippen anders aus: Es gibt dort niemanden zum Schreiben.
  const schreibWort = u?.sample ? "Nur Beispiel" : "Schreiben";
  const blickB = Math.ceil(breite(blickWort, "text", true)) + 36, schreibB = Math.ceil(breite(schreibWort, "text", true)) + 36;
  const knoepfeB = blickB + (schreiben ? 8 + schreibB : 0), blickX = Math.round((M.B - knoepfeB) / 2);
  const by = BY(!!bestaetigt), schreibX = blickX + blickB + 8;
  // Ab hier (T) folgen Treffen und Einblicke. Ohne Treffen rücken die Einblicke nach oben.
  const T = by + 76;
  const ry = next ? T + 168 : T;
  const zeilen = Math.ceil(d.reels.length / 3);
  const SPERR_Y = ry + 12 + Math.max(1, zeilen) * 104 + 40;
  // Melden geht mit Konto bei jedem anderen Menschen, auch bei Beispielen. Es steht unter «Sperren».
  const melden = !gast && !!app.remote && userId !== ME;
  const MELD_Y = vertrauen ? SPERR_Y + 64 : SPERR_Y;
  const h = Math.max(H, (melden ? MELD_Y : SPERR_Y) + 150);

  const html = useSzene(() => {
    if (!u) return AB.t(R + 26, M.rubrikY, "Steckbrief", "rubrik", { fill: INK3 }) + AB.t(R, 112, "Diesen Steckbrief gibt es nicht.", "titel");
    // Ein erfundener Mensch der Beispiel-Welt ist als solcher zu erkennen.
    // Die Bestätigungen stehen unter dem Namen, mit einem Haken: Das ist das Zeichen, dass jemand wirklich kommt.
    // Ohne eigenes Titelbild steht das neueste Bild aus den Einblicken oben. Ohne beides: seine Farbe. Der Kopf ist nie leer.
    const foto = stillOf(u.photo) || stillOf(d.reels[0]?.slides[0]);
    const MX = M.B / 2, bw = bestaetigt ? 20 + breite(bestaetigt, "klein", true) : 0;
    let s2 =
      AB.kopfbild(
        foto,
        KOPF,
        (foto ? "" : `<rect x="-6" y="-6" width="402" height="${KOPF + 12}" fill="${farbe(u.id)}"/>`) +
          AB.hauch(0, 110, 0.4, 0) +
          AB.hauch(KOPF - 90, KOPF + 4, 0, 0.45) +
          AB.kette(KOPF - 26, { seed: 1 + (hash(u.id) % 97), n: grenze(d.gipfel + 5, 5, 10), lichter: grenze(d.lichter * 5 + 4, 8, 38) }),
      ) +
      dot(MX, KOPF, GR + 4, GRUND, "pr" + u.id) +
      gesicht(u, MX, KOPF, { r: GR }) +
      AB.t(MX, NAME_Y, kuerzen(shortName(u.name), "kopf", BR), "kopf", { anchor: "middle" }) +
      zeilenTeile.map((z, i) => AB.t(MX, ZEILE_Y + i * 19, i === 1 ? kuerzen(z, "klein", BR) : z, "klein", { fill: INK3, anchor: "middle" })).join("") +
      (bestaetigt ? AB.ikon("haken", MX - bw / 2 + 7, ZEILE_Y + 16 + ZZ, 14) + AB.t(MX - bw / 2 + 20, ZEILE_Y + 21 + ZZ, bestaetigt, "klein", { stark: true }) : "") +
      (folgt ? AB.rahmen(blickX, by, blickB, 40, { r: 20, amp: 0.4, ecke: 0.5 }) : AB.flaeche(blickX, by, blickB, 40, INK, { r: 20, amp: 0.4, ecke: 0.5 })) +
      AB.t(blickX + blickB / 2, by + 26, blickWort, "text", { stark: true, anchor: "middle", fill: folgt ? INK : GRUND }) +
      (schreiben
        ? u.sample
          ? AB.rahmen(schreibX, by, schreibB, 40, { r: 20, amp: 0.4, ecke: 0.5, c: HAIR }) + AB.t(schreibX + schreibB / 2, by + 26, schreibWort, "text", { stark: true, anchor: "middle", fill: INK3 })
          : AB.flaeche(schreibX, by, schreibB, 40, AB.SOFT, { r: 20, amp: 0.4, ecke: 0.5 }) + AB.t(schreibX + schreibB / 2, by + 26, schreibWort, "text", { stark: true, anchor: "middle" })
        : "");
    if (next) {
      const wann = new Date(next.start), f = artFarbe(next);
      // Die Karte trägt die Farbe der Art, wie auf Start und in der Woche. Das Foto steht rechts.
      s2 +=
        AB.t(R, T, "Nächstes offenes Treffen", "titel") +
        feld(R, T + 12, BR, 84, 22, f.bg) +
        AB.bild(stillOf(next.cover), RE - 8 - 68, T + 20, 68, 68, { r: 16 }) +
        AB.t(R + 16, T + 50, kuerzen(gast ? fmtDay(wann) : fmtWhen(wann), "titel", BR - 32 - 76), "titel", { fill: f.fg }) +
        AB.t(R + 16, T + 72, kuerzen(next.title, "klein", BR - 32 - 76, true), "klein", { fill: f.fg2, stark: true }) +
        (!dabei && frei > 0
          ? kapsel(R, T + 124, BR, "Ich komm mit", `${frei} von ${next.capacity} frei`)
          : (dabei ? dot(R + 12, T + 124, 12, RED, "pf") : AB.ring(R + 12, T + 124, 11, { c: AB.GRAU })) +
            AB.t(R + 36, T + 130, dabei ? "Du kommst mit" : "Voll", "titel", { fill: dabei ? INK : INK3 }) +
            AB.t(RE, T + 129, `${frei} von ${next.capacity} frei`, "klein", { fill: INK3, anchor: "end" }));
    }
    s2 += AB.t(R, ry, "Einblicke", "titel");
    s2 += d.reels.length === 0 ? AB.t(R, ry + 34, "Noch kein Einblick.", "text", { fill: INK3 }) : d.reels.map((r, i) => kachel(r.slides[0], k3x(i % 3), ry + 12 + Math.floor(i / 3) * 104, K3, 96)).join("");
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
  }, [u, d, next, dabei, frei, folgt, gast, ry, T, by, blickX, blickB, schreibX, schreibB, ZZ, zeilenTeile, NAME_Y, ZEILE_Y, blobs, schreiben, bestaetigt, vertrauen, sicher, SPERR_Y, melden, MELD_Y]);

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
          <Tipp x={blickX - 4} y={by - 8} w={blickB + 8} h={56} label={folgt ? `Du bleibst bei ${name} dran. Nicht mehr dranbleiben` : `Bei ${name} dranbleiben: Du siehst die Treffen zuerst`} an={folgt} onTap={() => nav.tun(() => toggleFollow(app, userId))} />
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
          {next && <Tipp x={R} y={T + 12} w={BR} h={84} label={`Nächstes offenes Treffen: ${next.title}, ${fmtDay(new Date(next.start))}`} onTap={() => nav.zeigeTreffen(next.id)} />}
          {next && (dabei || frei > 0) && (
            <Tipp
              x={R - 8}
              y={T + 124 - 28}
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
