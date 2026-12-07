// Das Profil eines Menschen (AB_profil): oben sein Bild mit der Bergkette, dann das nächste offene Treffen, dann seine Reels.

import { useEffect, useMemo } from "react";
import type { Id } from "../../domain/types";
import { ME } from "../../domain/types";
import { followersLine, nextMeetupOf, placesLeft, shortName } from "../../domain/rules";
import { fmtDay, fmtWhen } from "../../domain/time";
import { join, toggleFollow } from "../../app/actions";
import { loadProfile } from "../../app/sync";
import { pastMeetups, peopleMet, reelsOf } from "../../app/world";
import { Szene, Tipp, Zurueck, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK3, K3, M, R, RE, RED, WHITE, dot, grenze, hash, k3x, kuerzen, stillOf } from "../z";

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
  // Ob man wirklich schreiben darf, sagt der Server im Gespräch selbst (gemeinsame Runde oder gegenseitig folgen).
  const schreiben = !gast && !!app.remote && !!u && !u.sample;
  // Mit vielen Menschen kennt der Stand nicht jeden: Das Profil holt seine Beiträge und Treffen selbst.
  useEffect(() => {
    void loadProfile(app, userId);
  }, [app, userId]);

  const d = useMemo(() => {
    const next = nextMeetupOf(userId, Object.values(w.meetups), now);
    const gipfel = pastMeetups(w, now).filter((m) => m.attendeeIds.includes(userId) || m.hostId === userId).length;
    return { next, gipfel, lichter: peopleMet(w, userId, now), reels: reelsOf(w, userId) };
  }, [w, userId, now]);
  const next = d.next;
  const dabei = !!next && next.attendeeIds.includes(ME);
  const frei = next ? placesLeft(next) : 0;
  // Ohne Treffen rücken die Reels nach oben.
  const ry = next ? 702 : 534;
  const zeilen = Math.ceil(d.reels.length / 3);
  const h = Math.max(H, ry + 12 + Math.max(1, zeilen) * 104 + 96);

  const html = useSzene(() => {
    if (!u) return AB.t(R + 26, M.rubrikY, "PROFIL", "rubrik", { fill: INK3 }) + AB.t(R, 112, "Dieses Profil gibt es nicht.", "titel");
    // Ein erfundener Mensch der Beispiel-Welt ist als solcher zu erkennen.
    const zeile = [u.sample ? "Beispiel" : "", u.region, u.about, followersLine(u.followers)].filter(Boolean).join(" · ");
    let s2 =
      AB.kopfbild(stillOf(u.photo), 430, AB.hauch(0, 120, 0.4, 0) + AB.hauch(300, 434, 0, 0.55) + AB.kette(392, { seed: 1 + (hash(u.id) % 97), n: grenze(d.gipfel + 5, 5, 10), lichter: grenze(d.lichter * 5 + 4, 8, 38) })) +
      AB.t(R, 472, shortName(u.name), "kopf") +
      AB.t(R, 496, kuerzen(zeile, "klein", BR), "klein", { fill: INK3 }) +
      (folgt ? AB.flaeche(RE - 76, 446, 76, 32, INK, { r: 16, amp: 0.4, ecke: 0.5 }) : AB.rahmen(RE - 76, 446, 76, 32, { r: 16, amp: 0.4, ecke: 0.5 })) +
      AB.t(RE - 38, 467, folgt ? "Folgst du" : "Folgen", "klein", { stark: true, anchor: "middle", fill: folgt ? WHITE : INK }) +
      (schreiben ? AB.rahmen(RE - 166, 446, 82, 32, { r: 16, amp: 0.4, ecke: 0.5 }) + AB.t(RE - 125, 467, "Schreiben", "klein", { stark: true, anchor: "middle" }) : "");
    if (next) {
      const wann = new Date(next.start);
      s2 +=
        AB.t(R, 534, "NÄCHSTES OFFENES TREFFEN", "rubrik", { fill: INK3 }) +
        AB.bild(stillOf(next.cover), R, 546, BR, 84, { ueber: AB.decke(R - 4, 542, BR + 8, 92) }) +
        AB.t(R + 16, 586, gast ? fmtDay(wann) : fmtWhen(wann), "titel", { fill: WHITE }) +
        AB.t(R + 16, 606, kuerzen(next.title, "klein", BR - 32), "klein", { fill: WHITE }) +
        (dabei || frei > 0 ? dot(R + 12, 658, 12, RED, "pf") : AB.ring(R + 12, 658, 11, { c: AB.GRAU })) +
        AB.t(R + 36, 664, dabei ? "Du kommst mit" : frei > 0 ? "Ich komm mit" : "Voll", "titel", { fill: dabei || frei > 0 ? INK : INK3 }) +
        AB.t(RE, 663, `${frei} von ${next.capacity} frei`, "klein", { fill: INK3, anchor: "end" });
    }
    s2 += AB.t(R, ry, "BEITRÄGE", "rubrik", { fill: INK3 });
    s2 += d.reels.length === 0 ? AB.t(R, ry + 34, "Noch kein Beitrag.", "text", { fill: INK3 }) : d.reels.map((r, i) => AB.bild(stillOf(r.slides[0]), k3x(i % 3), ry + 12 + Math.floor(i / 3) * 104, K3, 96)).join("");
    return s2;
  }, [u, d, next, dabei, frei, folgt, gast, ry, blobs, schreiben]);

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
          <h1 className="vorlesen">{`${name}. ${[u.sample ? "Beispiel-Profil" : "", u.region, u.about, followersLine(u.followers)].filter(Boolean).join(", ")}`}</h1>
          <Szene html={html} h={h} />
          <Tipp x={RE - 84} y={434} w={92} label={folgt ? `Du folgst ${name}. Nicht mehr folgen` : `${name} folgen`} an={folgt} onTap={() => nav.tun(() => toggleFollow(app, userId))} />
          {schreiben && <Tipp x={RE - 170} y={434} w={88} label={`${name} schreiben`} onTap={() => nav.open({ k: "gespraech", key: `d:${userId}` })} />}
          {next && <Tipp x={R} y={546} w={BR} h={84} label={`Nächstes offenes Treffen: ${next.title}, ${fmtDay(new Date(next.start))}`} onTap={() => nav.zeigeTreffen(next.id)} />}
          {next && (dabei || frei > 0) && (
            <Tipp
              x={R - 8}
              y={658 - 28}
              w={220}
              label={dabei ? "Du kommst mit. Zum Weg dorthin" : "Ich komm mit"}
              onTap={() =>
                nav.tun(() => {
                  if (join(app, next.id) === "dabei") nav.zeigeTreffen(next.id, true);
                })
              }
            />
          )}
          {d.reels.map((r, i) => (
            <Tipp key={r.id} x={k3x(i % 3)} y={ry + 12 + Math.floor(i / 3) * 104} w={K3} h={96} label={`Beitrag: ${r.caption}`} onTap={() => nav.zeigeReel(r.id)} />
          ))}
        </div>
      </div>
      <Zurueck hell />
    </div>
  );
}
