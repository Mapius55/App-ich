// Die Blätter von unten: Kommentare (AB_kommentare), Leute suchen (AB_suche), das Konto (AB_gast).
// Dazu drei Blätter, die in den Heften nicht gezeichnet sind und aus denselben Bausteinen bestehen:
// Treffen suchen, «Bearbeiten» unter «Ich», die Bildnachweise und, für wen aufräumen darf, «Neu von Leuten».

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import type { Altersgruppe, Id, Media, Meetup, User } from "../../domain/types";
import { artFarbe, himmelTief, kamm, turm } from "../karte";
import { ME } from "../../domain/types";
import { USERNAME_MAX, emailError, lastShared, lastSharedLine, meetupKinds, nameError, nextLine, nextMeetupOf, passwordError, recentPosters, searchMeetups, searchPeople, shortName, usernameError } from "../../domain/rules";
import { fmtAgo, fmtDay, fmtWhen } from "../../domain/time";
import { GEGENDEN, liegtIn, ortsnamen } from "../../domain/gegend";
import { ABOUT_MAX, NAME_MAX, addComment, setGegend, chooseUsername, deleteAccount, deleteReel, login, loginWith, providers, register, removeAsAdmin, setAbout, setAlter, setAvatar, setName, setPhoto, setTourDone, signOut } from "../../app/actions";
import type { Provider } from "../../app/ports";
import { commentsOf, upcomingMeetups } from "../../app/world";
import { findPeople } from "../../app/sync";
import { CREDITS, MIT_SERVER } from "../../data/seed";
import { prepareImage } from "../../infra/media";
import { Blatt, Feld, ORT, type MeldeArt, Szene, Tipp, Verweis, useApp, useAppState, useBlattHoehe, useBlobs, useNav, useNow, useSzene, useWorld } from "../basis";
import { HEIM_SATZ, heim, useHeim } from "../heim";
import { MOMENT, aufnehmen, beschreibung, useAuswahl } from "../bild";
import { AB, BR, INK, INK2, INK3, M, R, RE, RED, WHITE, bildnis, breite, dot, gesicht, hash, kuerzen, rng, srcOf, stillOf, umbruch, wartetSatz, GRUND, TINTE, nameFarben } from "../z";


// ====================== Kommentare ======================

const LOOP_B = 168, LOOP_H = 108;
/** Eine eigene kurze Schleife: zwei Sekunden, ohne Ton. Sie läuft von selbst, ein Tipp hält sie an (Regel 12). */
function Schleife({ m, x, y }: { m: Media; x: number; y: number }) {
  useBlobs();
  const ref = useRef<HTMLVideoElement>(null);
  const [halt, setHalt] = useState(false);
  const schnitt = useMemo(() => AB.schnitt(0, 0, LOOP_B, LOOP_H), []);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (halt) v.pause();
    else void v.play().catch(() => undefined);
  }, [halt]);
  return (
    <button type="button" className="tipp" style={{ left: x, top: y, width: LOOP_B, height: LOOP_H, clipPath: `path('${schnitt}')` }} aria-label={halt ? "Schleife läuft weiter" : "Schleife anhalten"} aria-pressed={halt} onClick={() => setHalt((h) => !h)}>
      <video
        ref={ref}
        className="voll"
        src={srcOf(m) || undefined}
        poster={stillOf(m) || undefined}
        muted
        loop
        playsInline
        autoPlay
        onTimeUpdate={(e) => {
          if (e.currentTarget.currentTime >= 2) e.currentTarget.currentTime = 0;
        }}
        aria-label={beschreibung(m)}
      />
    </button>
  );
}

export function Kommentare({ reelId }: { reelId: Id }) {
  const app = useApp();
  const w = useWorld();
  const nav = useNav();
  const now = useNow(30_000);
  const [text, setText] = useState("");
  const [hinweis, setHinweis] = useState("");
  const rolle = useRef<HTMLDivElement>(null);
  const datei = useRef<HTMLInputElement>(null);
  const TOP = 328, FY = M.hauptOhneY - TOP, LISTE = 90, LISTE_H = 320;

  const lage = useMemo(() => {
    let y = 17;
    const rows = commentsOf(w, reelId).map((c) => {
      const zeilen = c.text ? umbruch(c.text, "text", RE - 72) : [];
      let unten = zeilen.length ? y + 16 + (zeilen.length - 1) * 20 : y + 1;
      let loopY = 0, linkY = 0;
      if (c.loop) {
        loopY = unten + 14;
        unten = loopY + LOOP_H;
      }
      const m = c.meetupId ? w.meetups[c.meetupId] : undefined;
      if (m) {
        linkY = unten + 24;
        unten = linkY;
      }
      const row = { c, y, zeilen, loopY, linkY };
      y = unten + (c.loop && !m ? 27 : 40);
      return row;
    });
    return { rows, h: Math.max(LISTE_H, y - 23) };
  }, [w, reelId]);

  // Ein neuer Kommentar steht unten: dorthin rollen.
  const zahl = lage.rows.length;
  useEffect(() => {
    rolle.current?.scrollTo({ top: rolle.current.scrollHeight });
  }, [zahl]);

  const zeilen = useSzene(
    () =>
      lage.rows.length === 0
        ? AB.t(R, 28, "Noch niemand hat geschrieben.", "text", { fill: INK3 })
        : lage.rows
            .map(({ c, y, zeilen: zz, linkY }) => {
              const u = w.users[c.fromId];
              return (
                gesicht(u, R + 16, y, { r: 16, fill: AB.SOFT, ink: INK }) +
                AB.t(72, y - 4, u ? shortName(u.name) : "", "klein", { stark: true }) +
                AB.t(RE, y - 4, fmtAgo(new Date(c.at), now), "klein", { fill: INK3, anchor: "end" }) +
                zz.map((z, i) => AB.t(72, y + 16 + i * 20, z, "text", { fill: INK2 })).join("") +
                (linkY ? AB.t(72, linkY, "Treffen ansehen", "klein", { stark: true }) + AB.ikon("weiter", 72 + breite("Treffen ansehen", "klein", true) + 9, linkY - 4.5, 12, { w: 1.8 }) : "")
              );
            })
            .join(""),
    [lage, w.users, now],
  );
  const marken = useSzene(
    () =>
      lage.rows
        .filter((r) => r.loopY)
        .map((r) => AB.flaeche(80, r.loopY + 80, 34, 20, "#fff", { r: 10, amp: 0.3, ecke: 0.4, opacity: 0.94 }) + AB.t(97, r.loopY + 94, "Clip", "rubrik", { anchor: "middle", size: 12, fill: TINTE.INK }))
        .join(""),
    [lage],
  );
  const fest = useSzene(
    () =>
      AB.t(M.B / 2, 54, "Antworten", "titel", { anchor: "middle" }) +
      // Was ein Zuruf ist, steht einmal oben: kurz antworten, mit Text oder einem Clip.
      AB.t(M.B / 2, 76, "Kurz antworten: Text oder ein Clip von 2 Sekunden.", "klein", { fill: INK3, anchor: "middle" }) +
      AB.haar(0, 410, M.B) +
      AB.flaeche(R, FY - 24, 290, 48, AB.SOFT, { r: 24, amp: 0.5 }) +
      AB.rahmen(258, FY - 12, 44, 24, { r: 12, amp: 0.3, ecke: 0.4 }) +
      AB.t(280, FY + 4, "Clip", "rubrik", { anchor: "middle", size: 12 }) +
      // Ohne Text ist «Senden» grau: Es gibt noch nichts zu senden.
      dot(RE - 20, FY, 20, text.trim() ? INK : AB.GRAU, "senden") +
      AB.ikon("hoch", RE - 20, FY, 18, { c: GRUND, w: 2.4 }),
    [FY, text.trim() === ""],
  );

  const senden = () => {
    if (addComment(app, reelId, text)) setText("");
  };
  const schleife = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("video/")) return setHinweis("Eine Schleife ist ein kurzes eigenes Video.");
    const m = await aufnehmen(app, file);
    if (typeof m === "string") return setHinweis(m);
    setHinweis("");
    if (addComment(app, reelId, text, { ...m, duration: 2 })) setText("");
  };

  return (
    <Blatt top={TOP} onClose={nav.close} label="Antworten" mitTastatur>
      {(zu) => (
        <>
          <Szene html={fest} h={516} />
          <div className="rolle" ref={rolle} style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: lage.h }}>
              <Szene html={zeilen} h={lage.h} />
              {lage.rows.map((r) => r.c.loop && <Schleife key={r.c.id} m={r.c.loop} x={72} y={r.loopY} />)}
              <Szene html={marken} h={lage.h} />
              {lage.rows.map((r) => {
                const u = w.users[r.c.fromId];
                if (!u) return null;
                const nb = breite(shortName(u.name), "klein", true);
                return <Tipp key={"m" + r.c.id} x={R - 4} y={r.y - 22} w={72 - R + nb + 12} h={44} label={`Steckbrief von ${shortName(u.name)}`} onTap={() => zu(() => (u.id === ME ? nav.go(ORT.ich) : nav.push({ k: "profil", userId: u.id })))} />;
              })}
              {lage.rows.map(
                (r) =>
                  r.linkY > 0 && (
                    <Tipp key={r.c.id} x={64} y={r.linkY - 40} w={150} label="Treffen ansehen" onTap={() => zu(() => r.c.meetupId && nav.zeigeTreffen(r.c.meetupId))} />
                  ),
              )}
            </div>
          </div>
          {hinweis && <p className="zeile" style={{ left: R, top: 386, width: BR }}>{hinweis}</p>}
          <Feld x={R + 20} y={FY - 24} w={206} wert={text} onWert={setText} label="Deine Antwort" leer="Schreib etwas …" max={280} onFertig={senden} />
          <input ref={datei} className="datei" type="file" accept="video/*" onChange={schleife} tabIndex={-1} aria-hidden="true" />
          <Tipp cx={280} cy={FY} label="Clip: eigenes kurzes Video anhängen, zwei Sekunden, ohne Ton" onTap={() => datei.current?.click()} />
          <Tipp cx={RE - 20} cy={FY} label={text.trim() ? "Senden" : "Senden: zuerst etwas schreiben"} onTap={senden} />
        </>
      )}
    </Blatt>
  );
}

// ====================== Der eigene Beitrag (nicht gezeichnet) ======================

/**
 * Hinter den drei Punkten auf dem eigenen Beitrag: entfernen, mit einer Rückfrage wie bei der Story.
 * Im Test suchte man danach und fand nichts. Die drei Punkte und das Blatt sind das bekannte Zeichen dafür (Regel 5).
 */
export function EigenerBeitrag({ reelId }: { reelId: Id }) {
  const app = useApp();
  const w = useWorld();
  const nav = useNav();
  const [sicher, setSicher] = useState(false);
  const reel = w.reels.find((r) => r.id === reelId);
  const html = useSzene(
    () =>
      AB.t(M.B / 2, 54, "Dein Einblick", "titel", { anchor: "middle" }) +
      AB.t(R, 106, sicher ? "Wirklich entfernen" : "Entfernen", "titel") +
      AB.t(R, 125, sicher ? "Tippe noch einmal. Das lässt sich nicht zurückholen." : "Er verschwindet für alle, mit Gipfeln und Antworten.", "klein", { fill: INK3 }) +
      AB.haar(R, 144, RE) +
      AB.t(R, 178, "Behalten", "titel"),
    [sicher],
  );
  return (
    <Blatt top={604} onClose={nav.close} label="Dein Einblick">
      {(zu) => (
        <>
          <Szene html={html} h={240} />
          <Tipp
            x={R - 8}
            y={80}
            w={BR + 16}
            h={60}
            label={sicher ? "Wirklich entfernen: Das lässt sich nicht zurückholen" : "Einblick entfernen"}
            onTap={() => {
              if (!sicher) return setSicher(true);
              zu(() => {
                if (reel) deleteReel(app, reel.id);
                app.notice.say("Einblick entfernt.");
              });
            }}
          />
          <Tipp x={R - 8} y={148} w={BR + 16} h={56} label="Behalten und schliessen" onTap={() => zu()} />
        </>
      )}
    </Blatt>
  );
}

// ====================== Melden (nicht gezeichnet) ======================

const GRUENDE: { k: string; wort: string }[] = [
  { k: "belaestigung", wort: "Belästigt oder bedroht jemanden" },
  { k: "gefahr", wort: "Gefährlich oder verboten" },
  { k: "zu_jung", wort: "Wirkt zu jung für die App" },
  { k: "falsch", wort: "Gibt sich als jemand anderes aus" },
  { k: "anderes", wort: "Etwas anderes stört mich" },
];

/** Wer etwas Schlimmes sieht, meldet es mit einem Grund. Nur das Team sieht die Meldung, die Person erfährt nichts. */
export function MeldenBlatt({ art, sache, wen, was }: { art: MeldeArt; sache: string; wen?: Id; was: string }) {
  const app = useApp();
  const nav = useNav();
  const TOP = 424, Y0 = 122;
  const html = useSzene(
    () =>
      AB.t(M.B / 2, 54, kuerzen(`${was} melden`, "titel", BR), "titel", { anchor: "middle" }) +
      AB.t(M.B / 2, 76, "Nur das Team sieht es. Niemand erfährt, von wem.", "klein", { fill: INK3, anchor: "middle" }) +
      GRUENDE.map((g, i) => AB.t(R, Y0 + i * 56, g.wort, "titel") + AB.ikon("weiter", RE - 6, Y0 - 5 + i * 56, 14, { w: 1.8 }) + (i < GRUENDE.length - 1 ? AB.haar(R, Y0 + 22 + i * 56, RE) : "")).join(""),
    [was],
  );
  const melden = async (grund: string) => {
    const r = app.remote;
    if (!r) return app.notice.say("Melden geht nur mit Netz.");
    try {
      await r.insert("meldungen", { art, sache, wen: wen ?? null, grund });
      app.notice.say("Danke. Das Team schaut es an.");
    } catch {
      app.notice.say("Das hat nicht geklappt. Versuch es noch einmal.");
    }
  };
  return (
    <Blatt top={TOP} onClose={nav.close} label={`${was} melden`}>
      {(zu) => (
        <>
          <Szene html={html} h={420} />
          {GRUENDE.map((g, i) => (
            <Tipp key={g.k} x={R - 8} y={Y0 - 34 + i * 56} w={BR + 16} h={56} label={`Melden: ${g.wort}`} onTap={() => zu(() => void melden(g.k))} />
          ))}
        </>
      )}
    </Blatt>
  );
}

// ====================== Leute suchen ======================

export function Suche() {
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const app = useApp();
  const [q, setQ] = useState("");
  // Auf dem Server suchen, sobald eine Weile nichts mehr getippt wird.
  useEffect(() => {
    const t = setTimeout(() => void findPeople(app, q), 300);
    return () => clearTimeout(t);
  }, [app, q]);
  const TOP = 328, FY = M.hauptOhneY - TOP, LISTE = 100, LISTE_H = 264;
  const ich = s.account ? ME : null;

  // Ohne Eingabe: die Leute aus den eigenen Runden. Wer noch in keiner war, sieht, wer zuletzt etwas gezeigt hat.
  const { leute, rubrik } = useMemo(() => {
    const alle = Object.values(w.users);
    const treffer = searchPeople(q, ich, alle, w.reels, Object.values(w.meetups));
    if (q.trim() !== "") return { leute: treffer, rubrik: "" };
    return treffer.length > 0 ? { leute: treffer, rubrik: "Aus deinen Runden" } : { leute: recentPosters(ich, alle, w.reels), rubrik: "Zuletzt etwas gezeigt" };
  }, [q, ich, w]);
  const zweite = (u: User): string => {
    const alle = Object.values(w.meetups);
    const next = nextMeetupOf(u.id, alle, now);
    if (next) return nextLine(next);
    const last = ich ? lastShared(ME, u.id, alle, now) : undefined;
    return last ? lastSharedLine(last) : u.region;
  };
  const leer = q.trim() !== "" && leute.length === 0;
  const h = Math.max(LISTE_H, leute.length * 64);

  const zeilen = useSzene(
    () =>
      leer
        ? AB.t(R, 34, "Niemand gefunden.", "text", { stark: true }) + AB.t(R, 54, "Versuch einen Namen, einen Ort oder was jemand macht.", "klein", { fill: INK3 })
        : leute
            .map((u, i) => {
              const y = 32 + i * 64;
              return (
                gesicht(u, R + 20, y, { r: 20, fill: AB.SOFT, ink: INK }) +
                AB.t(R + 52, y - 4, shortName(u.name), "titel") +
                AB.t(R + 52, y + 15, kuerzen(zweite(u), "klein", BR - 52), "klein", { fill: INK3 }) +
                (i < leute.length - 1 ? AB.haar(R + 52, y + 32, RE) : "")
              );
            })
            .join(""),
    [leute, leer, now, ich],
  );
  const fest = useSzene(
    () =>
      AB.t(M.B / 2, 54, "Leute", "titel", { anchor: "middle" }) +
      (rubrik && leute.length > 0 ? AB.t(R, 92, rubrik, "rubrik", { fill: INK3 }) : "") +
      AB.t(R, 376, "Gefunden wird, wer einen Einblick zeigt", "klein", { fill: INK3 }) +
      AB.t(R, 394, "oder mit dir draussen war.", "klein", { fill: INK3 }) +
      AB.flaeche(R, FY - 24, BR, 48, AB.SOFT, { r: 24, amp: 0.5 }) +
      AB.ikon("lupe", R + 26, FY, 18, { c: INK2 }),
    [rubrik, leute.length > 0, FY],
  );

  return (
    <Blatt top={TOP} onClose={nav.close} label="Leute finden" mitTastatur>
      {(zu) => (
        <>
          <Szene html={fest} h={516} />
          {/* Das Feld steht zuerst im Dokument: Mit Tasten ist man sofort darin. Gezeichnet ist es unten, beim Daumen. */}
          <Feld x={R + 46} y={FY - 24} w={BR - 62} wert={q} onWert={setQ} label="Name, Ort oder was jemand macht" leer="Name oder Ort …" max={40} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={zeilen} h={h} />
              {!leer && leute.map((u, i) => <Tipp key={u.id} x={R} y={i * 64} w={BR} h={64} label={`${shortName(u.name)}. ${zweite(u)}`} onTap={() => zu(() => nav.push({ k: "profil", userId: u.id }))} />)}
            </div>
          </div>
        </>
      )}
    </Blatt>
  );
}

// ====================== Wer kommt (nicht gezeichnet; Bausteine wie «Leute») ======================

/**
 * Auf der Linie eines Treffens stehen die Menschen als kleine Kreise mit zwei Buchstaben.
 * Im Test liess sich daraus niemand erkennen: Dieses Blatt nennt sie beim Namen und führt zum Profil.
 */
export function WerKommt({ meetupId }: { meetupId: Id }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const blobs = useBlobs();
  const m = w.meetups[meetupId];
  const TOP = 328, LISTE = 78, LISTE_H = 358;
  const leute = useMemo(() => (m ? m.attendeeIds.filter((id) => id !== ME).map((id) => w.users[id]).filter((u): u is User => !!u) : []), [m, w.users]);
  // Nach dem Treffen: Wer dabei war, bestätigt die anderen. Das zählt im Profil («von 4 als dabei bestätigt»).
  const vorbei = !!m && new Date(m.start) < now;
  const bestaetigen = vorbei && !!m && !m.sample && !!app.remote && !!s.account && (m.attendeeIds.includes(ME) || m.hostId === ME);
  const [bestaetigt, setBestaetigt] = useState<Id[] | null>(null);
  useEffect(() => {
    if (!bestaetigen || !app.remote) return;
    let weg = false;
    app.remote.confirmed(meetupId).then((x) => !weg && setBestaetigt(x), () => !weg && setBestaetigt([]));
    return () => {
      weg = true;
    };
  }, [app, meetupId, bestaetigen]);
  const umschalten = async (id: Id) => {
    const r = app.remote;
    if (!r || !bestaetigt) return;
    const an = bestaetigt.includes(id);
    setBestaetigt(an ? bestaetigt.filter((x) => x !== id) : [...bestaetigt, id]);
    try {
      if (an) await r.remove("bestaetigt", { meetup_id: meetupId, fuer: id });
      else await r.insert("bestaetigt", { meetup_id: meetupId, fuer: id });
    } catch {
      setBestaetigt(bestaetigt);
      app.notice.say("Das hat nicht geklappt. Versuch es noch einmal.");
    }
  };
  const zweite = (u: User) => (m && u.id === m.hostId ? (vorbei ? "hat eingeladen" : "lädt ein") : u.about || u.region);
  // Wer über den Link ohne Konto zugesagt hat, steht mit dem Vornamen darunter.
  const gaeste = m?.gaeste ?? [];
  const h = Math.max(LISTE_H, (leute.length + gaeste.length) * 64);
  const zeilen = useSzene(
    () =>
      leute
        .map((u, i) => {
          const y = 32 + i * 64, an = !!bestaetigt?.includes(u.id);
          return (
            gesicht(u, R + 20, y, { r: 20, fill: AB.SOFT, ink: INK }) +
            AB.t(R + 52, y - 4, kuerzen(shortName(u.name), "titel", BR - 52 - (bestaetigen ? 96 : 0)), "titel") +
            AB.t(R + 52, y + 15, kuerzen(zweite(u), "klein", BR - 52 - (bestaetigen ? 96 : 0)), "klein", { fill: INK3 }) +
            (bestaetigen && bestaetigt
              ? an
                ? AB.ikon("haken", RE - 78, y - 2, 16) + AB.t(RE, y + 3, "War dabei", "klein", { stark: true, anchor: "end" })
                : AB.rahmen(RE - 90, y - 16, 90, 32, { r: 16, amp: 0.4, ecke: 0.5 }) + AB.t(RE - 45, y + 4, "War dabei?", "klein", { stark: true, anchor: "middle" })
              : "") +
            (i < leute.length - 1 ? AB.haar(R + 52, y + 32, RE) : "")
          );
        })
        .join("") +
      gaeste
        .map((name, j) => {
          const y = 32 + (leute.length + j) * 64;
          return (
            dot(R + 20, y, 20, AB.SOFT, `gast${j}`) +
            AB.t(R + 20, y + 6, name.trim().charAt(0).toUpperCase() || "?", "titel", { anchor: "middle", fill: INK2 }) +
            AB.t(R + 52, y - 4, kuerzen(name, "titel", BR - 52), "titel") +
            AB.t(R + 52, y + 15, "über den Link, ohne Konto", "klein", { fill: INK3 })
          );
        })
        .join(""),
    [leute, gaeste, m?.hostId, blobs, bestaetigen, bestaetigt, vorbei],
  );
  const fest = useSzene(
    () =>
      AB.t(M.B / 2, 54, vorbei ? "Wer dabei war" : "Wer kommt", "titel", { anchor: "middle" }) +
      (bestaetigen ? AB.t(M.B / 2, 72, "Bestätige, wer wirklich da war. Es zählt im Steckbrief.", "klein", { fill: INK3, anchor: "middle" }) : ""),
    [vorbei, bestaetigen],
  );
  return (
    <Blatt top={TOP} onClose={nav.close} label={vorbei ? "Wer dabei war" : "Wer kommt"}>
      {(zu) => (
        <>
          <Szene html={fest} h={80} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={zeilen} h={h} />
              {leute.map((u, i) => (
                <Tipp key={u.id} x={R} y={i * 64} w={BR - (bestaetigen ? 100 : 0)} h={64} label={`${shortName(u.name)}, ${zweite(u)}. Steckbrief ansehen`} onTap={() => zu(() => nav.push({ k: "profil", userId: u.id }))} />
              ))}
              {bestaetigen &&
                bestaetigt &&
                leute.map((u, i) => {
                  const an = bestaetigt.includes(u.id);
                  return <Tipp key={"b" + u.id} x={RE - 96} y={i * 64 + 8} w={104} h={48} an={an} label={an ? `${shortName(u.name)} war dabei. Bestätigung zurücknehmen` : `Bestätigen: ${shortName(u.name)} war dabei`} onTap={() => void umschalten(u.id)} />;
                })}
            </div>
          </div>
        </>
      )}
    </Blatt>
  );
}

// ====================== Gegend wählen (nicht gezeichnet; Bausteine wie «Wer kommt») ======================

/** Runde 6 (simuliert): Die Gegenden waren eine graue Liste. Jetzt zeigt jede rechts ihre Treffen der Woche als kleine
 *  Bergkette: ein Berg pro Treffen (höchstens acht), in der Farbe seiner Art, höher, je mehr Leute kommen. */
const KETTE_B = 96;
function gegendKette(ms: Meetup[], boden: number): string {
  if (!ms.length) return AB.zieh(`M${RE - KETTE_B} ${boden}L${RE} ${boden}`, { w: 1.4, c: INK3, wackel: 0.3, schritt: 4 });
  const n = Math.min(ms.length, 8), hw = 11, schritt = n > 1 ? Math.min(2 * hw - 4, (KETTE_B - 2 * hw) / (n - 1)) : 0;
  const x0 = RE - hw - (n - 1) * schritt;
  return ms
    .slice(0, n)
    .map((m, k) => {
      const x = x0 + k * schritt, h = 9 + Math.min(m.attendeeIds.length, 7) * 1.8, top = boden - h;
      return `<path d="M${x - hw} ${boden}C${x - hw * 0.7} ${boden - h * 0.6} ${x - hw * 0.4} ${top} ${x} ${top}C${x + hw * 0.4} ${top} ${x + hw * 0.7} ${boden - h * 0.6} ${x + hw} ${boden}Z" fill="${artFarbe(m).bg}"/>`;
    })
    .join("");
}

/** Runde 8 (simuliert): «Bei 05 statt einer langen Liste eine Schweizerkarte.» Runde 22 (simuliert): «Die Hügel-Schweiz
 *  sieht aus wie ein Balkendiagramm», «lieber eine echte Form der Schweiz», «Hügel, die leuchten, wenn etwas läuft».
 *  Jetzt liegt der Umriss der Schweiz (vereinfacht, von Hand nachgezeichnet, die Westschweiz läuft aus dem Bild) als
 *  Nachtrelief im Blatt. Jede Gegend steht ungefähr dort, wo sie liegt: ein Berg pro Treffen der Woche in der Farbe seiner
 *  Art, mit einem Leuchten darunter. Ohne Treffen: ein kleiner Punkt. Die Namen stehen so, dass sie sich nicht decken. */
const KX0 = 6.9, KX1 = 10.52, KY0 = 47.85, KY1 = 45.85, KT = 6;
const K_LON = BR / (KX1 - KX0), K_LAT = K_LON / 0.6845, KH = Math.round((KY0 - KY1) * K_LAT);
const kx = (lon: number) => R + (lon - KX0) * K_LON, ky = (lat: number) => KT + (KY0 - lat) * K_LAT;
/** Wo «Überall» im Bild liegt und wo die Karte endet. */
const ALLE_Y = KT + KH + 6, KARTE_UNTEN = ALLE_Y + 66;
// Die Grenze der Schweiz, im Uhrzeigersinn ab Basel (Länge, Breite), grob vereinfacht.
const GRENZE: [number, number][] = [
  [7.56, 47.59], [7.7, 47.54], [7.8, 47.56], [7.95, 47.55], [8.1, 47.56], [8.22, 47.61], [8.3, 47.59], [8.42, 47.57], [8.45, 47.6],
  [8.4, 47.67], [8.47, 47.76], [8.56, 47.81], [8.68, 47.79], [8.73, 47.72], [8.8, 47.74], [8.87, 47.7], [8.82, 47.66],
  [8.95, 47.66], [9.1, 47.67], [9.2, 47.66], [9.3, 47.6], [9.45, 47.53], [9.56, 47.53], [9.65, 47.45], [9.62, 47.36], [9.55, 47.28],
  [9.5, 47.23], [9.47, 47.06], [9.56, 47.05], [9.61, 47.06], [9.8, 47.02], [9.95, 46.99], [10.1, 46.93], [10.15, 46.85], [10.32, 46.93],
  [10.42, 46.97], [10.49, 46.86], [10.47, 46.75], [10.4, 46.63], [10.49, 46.55], [10.45, 46.53], [10.3, 46.55], [10.24, 46.62], [10.1, 46.6],
  [10.05, 46.5], [10.15, 46.4], [10.17, 46.25], [10.06, 46.22], [9.95, 46.32], [9.7, 46.3], [9.55, 46.3], [9.45, 46.38], [9.38, 46.5],
  [9.28, 46.45], [9.25, 46.3], [9.1, 46.15], [9.03, 45.9], [9.0, 45.82], [8.9, 45.83], [8.85, 45.93], [8.78, 46.0], [8.72, 46.1],
  [8.62, 46.12], [8.45, 46.24], [8.45, 46.42], [8.38, 46.47], [8.25, 46.42], [8.12, 46.3], [8.08, 46.25], [8.0, 46.18], [7.98, 46.05],
  [7.87, 45.93], [7.73, 45.93], [7.55, 45.98], [7.3, 45.92], [7.18, 45.87], [7.04, 45.93], [6.95, 46.05], [6.87, 46.12], [6.8, 46.4],
  [6.6, 46.45], [6.3, 46.37], [6.15, 46.25], [6.0, 46.15], [6.08, 46.3], [6.1, 46.4], [6.13, 46.53], [6.4, 46.73], [6.45, 46.85],
  [6.48, 46.95], [6.7, 47.04], [6.85, 47.12], [6.95, 47.24], [7.05, 47.33], [6.92, 47.4], [6.94, 47.49], [7.02, 47.5], [7.15, 47.49],
  [7.2, 47.44], [7.35, 47.43], [7.45, 47.47],
];
// Kleine Grate in den Alpen: nur Andeutung, damit der Süden wie Gebirge wirkt.
const GRATE: [number, number][] = [
  [7.35, 46.33], [7.7, 46.42], [8.05, 46.55], [8.4, 46.62], [8.75, 46.72], [9.1, 46.75], [9.45, 46.62], [9.85, 46.62], [10.2, 46.75],
  [7.6, 46.12], [8.2, 46.4], [8.85, 46.45], [9.6, 46.45], [10.0, 46.82], [7.95, 46.3], [9.25, 46.6], [7.2, 46.2],
];
// Die Gegenden: wo sie ungefähr liegen, und wohin der Name kommt (dx, dy vom Punkt aus, Ausrichtung).
// Wo die Namen stehen, ist ausgerechnet (keine zwei decken sich). Im dichten Norden steht bei zwei Gegenden das Kürzel des
// Kantons (SO, SZ); vorgelesen wird immer der ganze Name.
const KARTE: Record<string, { lon: number; lat: number; kurz: string; dx: number; dy: number; a: "start" | "middle" | "end" }> = {
  Basel: { lon: 7.59, lat: 47.56, kurz: "Basel", dx: 0, dy: 15, a: "middle" },
  "Thurgau und Schaffhausen": { lon: 9.14, lat: 47.6, kurz: "Thurgau · SH", dx: 12, dy: -14, a: "start" },
  Aargau: { lon: 8.05, lat: 47.39, kurz: "Aargau", dx: 0, dy: 15, a: "middle" },
  // Runde 35 (simuliert): Links neben dem Berg las sich Winterthur wie ein Ort westlich von Zürich. Jetzt steht der Name darüber.
  Winterthur: { lon: 8.73, lat: 47.5, kurz: "Winterthur", dx: 0, dy: -36, a: "middle" },
  "Biel und Solothurn": { lon: 7.45, lat: 47.21, kurz: "Biel · SO", dx: 0, dy: 15, a: "middle" },
  Zürich: { lon: 8.54, lat: 47.37, kurz: "Zürich", dx: 12, dy: 12, a: "start" },
  "St. Gallen": { lon: 9.37, lat: 47.4, kurz: "SG · Appenzell", dx: 10, dy: -2, a: "start" },
  Bern: { lon: 7.45, lat: 46.95, kurz: "Bern", dx: -12, dy: -2, a: "end" },
  Luzern: { lon: 8.3, lat: 47.05, kurz: "Luzern", dx: -6, dy: 15, a: "end" },
  "Zug und Schwyz": { lon: 8.62, lat: 47.08, kurz: "Zug · SZ", dx: 0, dy: 28, a: "middle" },
  Glarus: { lon: 9.07, lat: 47.0, kurz: "Glarus", dx: 12, dy: -2, a: "start" },
  Thun: { lon: 7.65, lat: 46.72, kurz: "Thun", dx: 0, dy: 15, a: "middle" },
  "Uri und Wallis": { lon: 7.95, lat: 46.38, kurz: "Uri · Wallis", dx: 0, dy: 15, a: "middle" },
  Graubünden: { lon: 9.7, lat: 46.68, kurz: "Graubünden", dx: 0, dy: 15, a: "middle" },
};
/** Wo eine Gegend auf dem Bildschirm liegt, mit der Fläche ihres Namens (für das Tippen). */
const K_SCHRITT = 5, K_MAX = 4;
/** Der Name rückt seitlich so weit weg, wie die Berge der Gegend breit sind. */
const kartenDx = (k: (typeof KARTE)[string], n: number) => (k.a === "middle" ? k.dx : k.dx + Math.sign(k.dx) * ((Math.max(n, 1) - 1) * K_SCHRITT) / 2);
function kartenOrt(name: string, n: number): { x: number; y: number; tx: number; ty: number; b: number } | null {
  const k = KARTE[name];
  if (!k) return null;
  const x = kx(k.lon), y = ky(k.lat), tx = x + kartenDx(k, n), ty = y + k.dy, b = (breite(k.kurz, "klein", true) * 13) / 14;
  return { x, y, tx: k.a === "start" ? tx : k.a === "end" ? tx - b : tx - b / 2, ty, b };
}
function gegendKarte(zeilen: { name: string | null; ms: Meetup[] }[], gewaehlt: string | null, alleAn: boolean): string {
  // Weich durch die Mitten der Grenzpunkte gezogen: So wirkt der Umriss gezeichnet und nicht gezackt.
  const gp = GRENZE.map(([lo, la]) => [kx(lo), ky(la)] as const), mid = (a: readonly [number, number], b: readonly [number, number]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  const umriss = `M${mid(gp[gp.length - 1], gp[0])}` + gp.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, gp[(i + 1) % gp.length])}`).join("") + "Z";
  const z = rng(hash("karte-sterne"));
  let sterne = "";
  for (let k = 0; k < 22; k++) sterne += `<circle class="funkelt" style="animation-delay:${(z() * 2.4).toFixed(2)}s" cx="${(R + 8 + z() * (BR - 16)).toFixed(1)}" cy="${(KT + 8 + z() * (KH - 16)).toFixed(1)}" r="${(0.6 + z() * 0.8).toFixed(1)}" fill="${WHITE}" opacity="0.7"/>`;
  const grate = GRATE.map(([lo, la]) => {
    const x = kx(lo), y = ky(la), w = 7 + ((hash(`${lo}${la}`) >> 2) % 5);
    return `<path d="M${(x - w).toFixed(1)} ${(y + 4).toFixed(1)}L${x.toFixed(1)} ${(y - 4).toFixed(1)}L${(x + w).toFixed(1)} ${(y + 4).toFixed(1)}" fill="none" stroke="${WHITE}" stroke-opacity="0.22" stroke-width="1.3" stroke-linejoin="round"/>`;
  }).join("");
  const orte = zeilen
    .map((zl, zi) => {
      const o = zl.name ? kartenOrt(zl.name, Math.min(zl.ms.length, K_MAX)) : null;
      if (!o || !zl.name) return "";
      const k = KARTE[zl.name], an = gewaehlt === zl.name, { x, y } = o;
      const n = Math.min(zl.ms.length, K_MAX), hw = 9, schritt = n > 1 ? K_SCHRITT : 0, x0 = x - ((n - 1) * schritt) / 2;
      const hoehe = (m: Meetup) => 12 + Math.min(m.attendeeIds.length, 5) * 2;
      const berge = zl.ms
        .slice(0, n)
        .map((m, j) => {
          const cx = x0 + j * schritt, h = hoehe(m), top = y - h;
          return `<path d="M${cx - hw} ${y}C${cx - hw * 0.6} ${y - h * 0.6} ${cx - hw * 0.3} ${top} ${cx} ${top}C${cx + hw * 0.3} ${top} ${cx + hw * 0.6} ${y - h * 0.6} ${cx + hw} ${y}Z" fill="${artFarbe(m).bg}" stroke="#141B38" stroke-width="1"/>`;
        })
        .join("");
      const hoechst = n ? Math.max(...zl.ms.slice(0, n).map(hoehe)) : 0;
      // Wo diese Woche etwas läuft, leuchtet es warm unter den Bergen.
      const licht = n ? `<ellipse cx="${x}" cy="${y}" rx="${22 + n * 4}" ry="${9 + n}" fill="url(#karte-licht)"/>` : "";
      const punkt = n ? "" : `<circle cx="${x}" cy="${y - 2}" r="3" fill="${WHITE}" opacity="0.45"/>`;
      return (
        licht +
        // Runde 16 (simuliert): «Die Hügel stehen einfach still.» Beim Öffnen steigen sie nacheinander auf.
        `<g class="berg berg--neu" style="animation-delay:${(0.12 + 0.05 * zi).toFixed(2)}s">${berge}</g>` +
        punkt +
        (an ? dot(x, y - hoechst - 10, 6, RED, "kg" + zi) : "") +
        `<text x="${(x + kartenDx(k, n)).toFixed(1)}" y="${(y + k.dy).toFixed(1)}" font-size="13" font-weight="700" fill="${WHITE}" fill-opacity="${an || n ? 1 : 0.66}" stroke="#071319" stroke-opacity="0.55" stroke-width="3" paint-order="stroke" text-anchor="${k.a}" font-family="Inter, sans-serif">${k.kurz}</text>`
      );
    })
    .join("");
  return (
    `<defs><linearGradient id="karte-nacht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071319"/><stop offset="1" stop-color="#17404A"/></linearGradient>` +
    `<linearGradient id="karte-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123540"/><stop offset="0.55" stop-color="#1B4A55"/><stop offset="1" stop-color="#2F6872"/></linearGradient>` +
    `<radialGradient id="karte-licht"><stop offset="0" stop-color="#FFE2A8" stop-opacity="0.55"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></radialGradient>` +
    `<clipPath id="karte-rand"><rect x="${R}" y="0" width="${BR}" height="${KARTE_UNTEN}" rx="24"/></clipPath></defs>` +
    `<rect x="${R}" y="0" width="${BR}" height="${KARTE_UNTEN}" rx="24" fill="url(#karte-nacht)"/>` +
    `<g clip-path="url(#karte-rand)">` +
    sterne +
    `<path d="${umriss}" fill="url(#karte-land)" stroke="${WHITE}" stroke-opacity="0.45" stroke-width="1.4" stroke-linejoin="round"/>` +
    grate +
    "</g>" +
    orte +
    // «Überall» liegt unten im Bild: gewählt hell, sonst als leiser Schleier.
    AB.flaeche(M.B / 2 - 78, ALLE_Y, 156, 48, WHITE, { r: 24, amp: 0.5, seed: "alle", ...(alleAn ? {} : { opacity: 0.16 }) }) +
    AB.t(M.B / 2, ALLE_Y + 30, "Überall", "text", { anchor: "middle", stark: true, fill: alleAn ? "#071319" : WHITE })
  );
}

/** Wo du bist: Die Woche zeigt zuerst, was dort offen ist. Zu jeder Gegend steht, wie viele Treffen diese Woche anstehen. */
export function GegendBlatt() {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const TOP = 96, LISTE = 92, LISTE_H = 620;
  const kommende = useMemo(() => upcomingMeetups(w, now), [w, now]);
  const zeilen: { name: string | null; zahl: number; orte?: string[]; ms: Meetup[] }[] = useMemo(
    // Wo am meisten los ist, steht oben: So muss niemand für die eigene Gegend lange schieben (Befund Runde 2).
    () => [
      { name: null, zahl: kommende.length, ms: kommende },
      ...GEGENDEN.map((g, i) => {
        const ms = kommende.filter((m) => liegtIn(m.region, g.name));
        return { name: g.name, zahl: ms.length, ms, i, orte: ortsnamen(g).filter((o) => o !== g.name) };
      }).sort((a, b) => b.zahl - a.zahl || a.i - b.i),
    ],
    [kommende],
  );
  // Runde 3: Wer in Wattwil oder Disentis wohnt, fand seinen Ort nicht. Runde 35 (simuliert): Unter der Karte war die halbe
  // Seite leer, und «Mein Ort fehlt» musste man erst finden. Die Liste mit allen Orten steht jetzt gleich unter der Karte.
  const orteOffen = true;
  const rolle = useRef<HTMLDivElement>(null);
  const ZH = 66, ALLE_B = 156, FEHLT_Y = KARTE_UNTEN + 40, LISTE_Y = FEHLT_Y + 44;
  const gegenden = zeilen.filter((z) => z.name);
  const alle = zeilen[0];
  const h = orteOffen ? LISTE_Y + gegenden.length * ZH + 24 : LISTE_H;
  const wort = (z: { name: string | null; zahl: number }) => (z.zahl === 0 ? "noch nichts" : z.zahl === 1 ? "1 Treffen" : `${z.zahl} Treffen`);
  const alleAn = !s.gegend;
  const karte = useSzene(() => gegendKarte(zeilen, s.gegend ?? null, !s.gegend), [zeilen, s.gegend]);
  const liste = useSzene(
    () =>
      // «Überall» ist ein Zeichen wie die Wahl beim Einladen: gewählt dunkel gefüllt, sonst weich.
      AB.t(R, FEHLT_Y + 20, "Oder such deinen Ort in der Liste", "rubrik", { fill: INK2 }) +
      (orteOffen
        ? gegenden
            .map((z, i) => {
              const y = LISTE_Y + 26 + i * ZH, an = s.gegend === z.name;
              // Runde 46 (simuliert): «Horge… abgeschnitten». Es stehen nur ganze Orte, der Rest als «+N».
              const alleOrte = z.orte!, platz = RE - R - 24;
              let orte = "";
              for (let k = 0; k < alleOrte.length; k++) {
                const rest = alleOrte.length - k - 1, versuch = (orte ? orte + ", " : "") + alleOrte[k] + (rest ? ` +${rest}` : "");
                if (breite(versuch, "klein") > platz) { orte = (orte || alleOrte[0]) + ` +${alleOrte.length - Math.max(k, 1)}`; break; }
                orte = (orte ? orte + ", " : "") + alleOrte[k];
              }
              return (
                (an ? dot(R + 6, y - 5, 6, RED, "g" + i) : "") +
                AB.t(R + 24, y, z.name!, "titel", { stark: an }) +
                gegendKette(z.ms, y + 3) +
                AB.t(R + 24, y + 19, kuerzen(orte, "klein", RE - R - 24), "klein", { fill: INK2 })
              );
            })
            .join("") + AB.haar(R, LISTE_Y, BR, INK3)
        : ""),
    [gegenden, s.gegend, orteOffen, alleAn, alle],
  );
  const fest = useSzene(
    () =>
      AB.t(M.B / 2, 54, "Wo bist du meistens?", "titel", { anchor: "middle" }) +
      AB.t(M.B / 2, 76, "Die Woche zeigt zuerst, was dort offen ist.", "klein", { fill: INK3, anchor: "middle" }),
    [],
  );
  return (
    <Blatt top={TOP} onClose={nav.close} label="Gegend wählen">
      {(zu) => (
        <>
          <Szene html={fest} h={90} />
          <div ref={rolle} className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={karte} h={KARTE_UNTEN} />
              <Szene html={liste} h={h} />
              {gegenden.map((z) => {
                const o = kartenOrt(z.name!, Math.min(z.ms.length, K_MAX));
                if (!o) return null;
                // Getippt wird auf den Berg oder auf den Namen: die Fläche umfasst beides.
                const x0 = Math.min(o.x - 18, o.tx - 6), x1 = Math.max(o.x + 18, o.tx + o.b + 6), y0 = Math.min(o.y - 30, o.ty - 16), y1 = Math.max(o.y + 6, o.ty + 6);
                return <Tipp key={"karte" + z.name} x={x0} y={y0} w={x1 - x0} h={y1 - y0} an={s.gegend === z.name} label={`${z.name}: ${wort(z)} diese Woche${z.orte!.length ? `, mit ${z.orte!.slice(0, 5).join(", ")}` : ""}`} onTap={() => zu(() => setGegend(app, z.name))} />;
              })}
              <Tipp x={M.B / 2 - ALLE_B / 2} y={ALLE_Y - 4} w={ALLE_B} h={56} an={alleAn} label={`Überall: ${wort(alle)} diese Woche, alle Treffen der Deutschschweiz`} onTap={() => zu(() => setGegend(app, null))} />
              {orteOffen &&
                gegenden.map((z, i) => (
                  <Tipp key={"orte" + z.name} x={R} y={LISTE_Y + 6 + i * ZH} w={BR} h={ZH} an={s.gegend === z.name} label={`${z.name} mit ${z.orte!.slice(0, 8).join(", ")}`} onTap={() => zu(() => setGegend(app, z.name))} />
                ))}
            </div>
          </div>
        </>
      )}
    </Blatt>
  );
}

// ====================== Treffen suchen (nicht gezeichnet; Bausteine wie «Leute») ======================

export function Treffensuche() {
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const blobs = useBlobs();
  const [q, setQ] = useState("");
  const TOP = 328, FY = M.hauptOhneY - TOP, WORTE_Y = 66, LISTE = 126, LISTE_H = 264;
  const gast = !s.account;

  const kommende = useMemo(() => upcomingMeetups(w, now), [w, now]);
  const liste = useMemo(() => searchMeetups(q, kommende, !gast), [q, kommende, gast]);
  // Wofür es Treffen gibt: Ein Tipp auf ein Wort sucht danach. So findet man auch, was man nicht zu benennen wüsste.
  const worte = useMemo(() => {
    let x = R;
    return meetupKinds(kommende).map((wort) => {
      const b = Math.max(56, Math.ceil(breite(wort, "klein", true)) + 28), da = { wort, x, b };
      x += b + 8;
      return da;
    });
  }, [kommende]);
  const worteB = worte.length ? worte[worte.length - 1].x + worte[worte.length - 1].b + R : M.B;
  const gewaehlt = q.trim().toLowerCase();
  const wortReihe = useSzene(
    () =>
      worte
        .map(({ wort, x, b }) => {
          const an = wort.toLowerCase() === gewaehlt;
          return AB.flaeche(x, 10, b, 36, an ? INK : AB.SOFT, { r: 18, amp: 0.4, seed: `w${wort}` }) + AB.t(x + b / 2, 33, wort, "klein", { anchor: "middle", stark: true, fill: an ? GRUND : INK });
        })
        .join(""),
    [worte, gewaehlt],
  );
  const leer = liste.length === 0;
  const h = Math.max(LISTE_H, liste.length * 64);

  const zeilen = useSzene(
    () =>
      leer
        ? AB.t(R, 34, "Kein Treffen mit diesem Wort.", "text", { stark: true }) + AB.t(R, 54, "Du kannst selbst einladen: Ein Satz genügt.", "klein", { fill: INK3 })
        : liste
            .map((m, i) => {
              const y = 32 + i * 64, wann = new Date(m.start);
              return (
                AB.bild(stillOf(m.cover), R, y - 20, 40, 40, { r: 10 }) +
                AB.t(R + 52, y - 4, kuerzen(m.title, "titel", BR - 52), "titel") +
                AB.t(R + 52, y + 15, kuerzen(`${fmtWhen(wann)} · ${m.region}`, "klein", BR - 52), "klein", { fill: INK3 }) +
                (i < liste.length - 1 ? AB.haar(R + 52, y + 32, RE) : "")
              );
            })
            .join(""),
    [liste, leer, gast, blobs],
  );
  const fest = useSzene(
    () =>
      AB.t(M.B / 2, 54, "Treffen", "titel", { anchor: "middle" }) +
      AB.flaeche(R, FY - 24, BR, 48, AB.SOFT, { r: 24, amp: 0.5 }) +
      AB.ikon("lupe", R + 26, FY, 18, { c: INK2 }),
    [FY],
  );

  return (
    <Blatt top={TOP} onClose={nav.close} label="Treffen suchen" mitTastatur>
      {(zu) => (
        <>
          <Szene html={fest} h={516} />
          <Feld x={R + 46} y={FY - 24} w={BR - 62} wert={q} onWert={setQ} label="Was oder wo" leer="Was oder wo …" max={40} />
          {worte.length > 0 && (
            <div className="quer" style={{ left: 0, top: WORTE_Y, width: M.B, height: 56 }} role="group" aria-label="Wofür es Treffen gibt">
              <div className="inhalt" style={{ width: Math.max(M.B, worteB) }}>
                <Szene html={wortReihe} h={56} w={Math.max(M.B, worteB)} />
                {worte.map(({ wort, x, b }) => {
                  const an = wort.toLowerCase() === gewaehlt;
                  return <Tipp key={wort} x={x} y={0} w={b} h={56} an={an} label={an ? `${wort}: wieder alle zeigen` : `Treffen zu ${wort}`} onTap={() => setQ(an ? "" : wort)} />;
                })}
              </div>
            </div>
          )}
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={zeilen} h={h} />
              {liste.map((m, i) => (
                <Tipp key={m.id} x={R} y={i * 64} w={BR} h={64} label={`${m.title}, ${fmtDay(new Date(m.start))}, ${m.region}`} onTap={() => zu(() => nav.zeigeTreffen(m.id))} />
              ))}
            </div>
          </div>
        </>
      )}
    </Blatt>
  );
}

// ====================== Konto: erstellen, anmelden, Profil ======================

type Modus = "neu" | "rein" | "name" | "profil";
/** Felder mit dem Wort davor, damit es stehen bleibt, wenn man schreibt. */
const FELD_H = 52, FELD_Y = [152, 212, 272], WORT_B = 128;
/** Das Profil: Bild, zwei Felder, Knopf, Hinweis. */
const PROFIL = { bild: 144, felder: [190, 250], knopf: 318, hinweis: 398 };
const pille = (y: number, wort: string, seed: string) => AB.flaeche(R, y, BR, FELD_H, AB.SOFT, { r: 26, amp: 0.5, seed }) + AB.t(R + 20, y + 31, wort, "klein", { fill: INK2 });
// Runde 22 (simuliert): «der graue Weiter-Knopf wirkt wie ein Formular». Beim neuen Konto trägt der Knopf die Farben
// deines Namens wie der Berg oben. Runde 24 (simuliert): «der blasse Weiter-Knopf wirkt wie ausgeschaltet». Er ist jetzt
// immer voll; fehlt noch etwas, sagt ein Tipp darauf, was (siehe los).
// Runde 26 (simuliert): «der lila Verlauf-Knopf ist sehr 2021». Beim neuen Konto ist der Knopf ein Stück Nachthimmel
// wie die Alter-Kacheln darüber; rechts steht ein kleiner Grat in den Farben deines Namens. Stimmt alles, landet der rote
// Punkt auf dem Gipfel: Dann geht es weiter.
const KNOPF_GRAT = (y: number) => kamm(RE - 66, 78, y + 58, 38, "knopf-grat", { schief: 0, sockel: 0.4 });
const knopfBreit = (y: number, wort: string, an: boolean, laeuft = false, verlauf = false) => {
  if (!verlauf)
    return (
      AB.flaeche(R, y, BR, 56, an || laeuft ? INK : AB.GRAU, { r: 28, amp: 0.5, seed: "g1" }) +
      (laeuft ? wartetSatz(M.B / 2, y + 34, "Einen Moment …", "titel", { fill: GRUND, anchor: "middle" }) : AB.t(M.B / 2, y + 34, wort, "titel", { fill: GRUND, anchor: "middle" }))
    );
  const d = KNOPF_GRAT(y);
  const gipfel = d.slice(1).split("L").map((q) => q.split(" ").map(Number)).reduce((p, q) => (q[1] < p[1] ? q : p));
  return (
    `<defs><linearGradient id="kbk-n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071319"/><stop offset="1" stop-color="#17404A"/></linearGradient>` +
    `<clipPath id="kbk-c"><rect x="${R}" y="${y}" width="${BR}" height="56" rx="28"/></clipPath></defs>` +
    `<rect x="${R}" y="${y}" width="${BR}" height="56" rx="28" fill="url(#kbk-n)"/>` +
    `<g clip-path="url(#kbk-c)"><path d="${d}Z" fill="url(#kb-farbe)"/><path d="${d}" fill="none" stroke="${WHITE}" stroke-opacity=".55" stroke-width="1.4"/></g>` +
    (an && !laeuft ? `<g class="landet">${dot(gipfel[0], gipfel[1] - 1, 8, "#071319", "kbk-r") + dot(gipfel[0], gipfel[1] - 1, 6, RED, "kbk-p")}</g>` : "") +
    (laeuft ? wartetSatz(R + 26, y + 34, "Einen Moment …", "titel", { fill: WHITE }) : AB.t(R + 26, y + 34, wort, "titel", { fill: WHITE }) + AB.ikon("weiter", R + 26 + breite(wort, "titel") + 14, y + 28.5, 14, { w: 2, c: WHITE }))
  );
};
/** Höchstens zwei Zeilen unter dem Knopf: ein Hinweis, oder was noch fehlt. */
const hinweis = (y: number, text: string | string[], stark: boolean) =>
  (Array.isArray(text) ? text : umbruch(text, "klein", BR, stark))
    .slice(0, 2)
    .map((z, i) => AB.t(R, y + i * 18, z, "klein", stark ? { stark: true } : { fill: INK3 }))
    .join("");
/** Ein fremdes Konto als Wort im Rahmen. Kein Zeichen der Firma: Das Wort genügt. */
const FREMD: { art: Provider; wort: string }[] = [
  { art: "google", wort: "Google" },
  { art: "apple", wort: "Apple" },
];
const FREMD_H = 48;
const ALTER_WAHL: { g: Altersgruppe; wort: string }[] = [
  { g: "u18", wort: "14 bis 17" },
  { g: "ab18", wort: "18 oder älter" },
];
const ALTER_FEHLT = "Wähl, wie alt du bist. Die App ist ab 14.";

/**
 * Runde 7 (simuliert): «Bild 07 ist nur ein Formular, das könnte wie Bild 19 mit einem Berg funktionieren.» Über dem
 * Konto steht dein Berg, wie beim Einladen: gestrichelt, solange nichts stimmt. Jede Angabe, die stimmt, füllt ihn ein
 * Viertel höher. Darin steht, was andere von dir sehen werden (Benutzername, Altersgruppe), nie E-Mail oder Passwort.
 * Stimmt alles, sitzt «du» auf dem Gipfel; vorher wartet dort ein leerer Kreis.
 */
/** Zwei Farben aus einem Namen: Jeder Name gibt einen eigenen Verlauf (Konto-Berg, Alter-Hügel). */
// Runde 14 (simuliert): «oben klein und halb versteckt». Der Berg ist höher und füllt sich schon beim Tippen des Namens.
const KB = { cx: M.B / 2, boden: 170, hw: 122, hoch: 124 };
export const KONTO_BERG_H = 116;
function kontoBerg(gipfel: boolean[], steigt: number[], benutzer: string, altWort: string, tippt = 0, farbName = benutzer): string {
  const { cx, boden, hw, hoch } = KB, top = boden - hoch;
  // Runde 24 (simuliert): «Der Berg sollte mit dem Namen auch seine Form ändern, nicht nur die Farbe». Er ist jetzt ein
  // Kamm aus deinem Namen: Jeder Buchstabe gibt ihm andere Nebengipfel. Der Hauptgipfel bleibt in der Mitte.
  const d = turm(cx, hw, boden, hoch, "kb" + farbName);
  const n = gipfel.filter(Boolean).length, voll = n === gipfel.length && n > 0;
  // Die Füllung steigt in Vierteln; das letzte Viertel reicht bis über den Gipfel.
  const stand = (k: number) => boden - (k / 4) * (hoch + 4);
  // Solange der Name noch nicht stimmt, steigt die Füllung mit jedem Buchstaben ein Stück (höchstens fast ein Viertel).
  const teil = gipfel[0] ? 0 : Math.max(0, Math.min(1, tippt)) * 0.8;
  const fy = stand(n + teil), von = stand(Math.max(0, n - steigt.length) + teil) - fy;
  const clip = "kb-clip";
  // Runde 16 (simuliert): «gestrichelt wie ein Formular», «etwas zeigen, das Lust macht», «sich einen eigenen Berg bauen».
  // Der leere Berg ist eine ruhige weiche Fläche ohne Strichel. Was steigt, hat die Farben deines Namens: Jeder Name
  // gibt einen anderen Verlauf, und er ändert sich mit jedem Buchstaben, bis der Name steht.
  // Runde 17 (simuliert): «alles grau, da sollte schon Farbe kommen». Der leere Berg trägt die Farben schon blass.
  const [fa, fb] = nameFarben(farbName);
  const verlauf = `<defs><linearGradient id="kb-farbe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fa}"/><stop offset="1" stop-color="${fb}"/></linearGradient></defs>`;
  // Runde 21 (simuliert): «der Berg oben ist blass und still». Er steht jetzt im Himmel der Stunde (wie auf Start und
  // Ich), die Farben deines Namens leuchten schon leer durch, und ein paar Sterne funkeln darüber.
  const r = M.radius.blatt, z = rng(hash("kb-sterne"));
  let funkeln = "";
  for (let k = 0; k < 14; k++) funkeln += `<circle class="funkelt" style="animation-delay:${(z() * 2.4).toFixed(2)}s" cx="${(z() * M.B).toFixed(1)}" cy="${(10 + z() * 90).toFixed(1)}" r="${(0.9 + z() * 1.2).toFixed(1)}" fill="${WHITE}"/>`;
  const himmel =
    `<defs><clipPath id="kb-himmel"><path d="M0 ${r}Q0 0 ${r} 0H${M.B - r}Q${M.B} 0 ${M.B} ${r}V${boden}H0Z"/></clipPath></defs>` +
    `<g clip-path="url(#kb-himmel)">${himmelTief(M.B, boden, new Date().getHours())}${funkeln}</g>` +
    `<path d="M177 14H213" stroke="${WHITE}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`;
  const umriss = himmel + verlauf + `<path d="${d}Z" fill="url(#kb-farbe)" opacity="0.42"/><path d="${d}" fill="none" stroke="${WHITE}" stroke-width="1.4" opacity="0.5"/>`;
  // Die Schrift steht zweimal: dunkel über dem Leeren, hell in der Füllung. So wechselt sie genau an der Kante die Farbe.
  const name = benutzer ? `@${benutzer}` : "@dein.name";
  const zeilen = (hell: boolean) =>
    AB.t(cx, boden - 38, kuerzen(name, "titel", hw * 1.25), "titel", { fill: WHITE, opacity: hell || benutzer ? 1 : 0.72, anchor: "middle", stark: true }) +
    AB.t(cx, boden - 16, kuerzen(altWort || "Wie alt?", "klein", hw * 1.25), "klein", { fill: WHITE, opacity: hell || altWort ? 1 : 0.72, anchor: "middle", stark: true });
  const fuellung =
    n > 0 || teil > 0
      ? `<clipPath id="${clip}"><rect class="${steigt.length ? "fuellt" : ""}" style="--von:${von.toFixed(1)}px" x="${cx - hw - 2}" y="${fy.toFixed(1)}" width="${hw * 2 + 4}" height="${(boden - fy + 2).toFixed(1)}"/></clipPath>` +
        `<g clip-path="url(#${clip})"><path d="${d}Z" fill="url(#kb-farbe)"/>${zeilen(true)}</g>`
      : "";
  return (
    umriss +
    zeilen(false) +
    fuellung +
    (voll
      ? `<g class="landet">${dot(cx, top - 12, 14, GRUND, "kdu-w") + dot(cx, top - 12, 12, RED, "kdu") + AB.t(cx, top - 8, "du", "klein", { fill: WHITE, stark: true, anchor: "middle" })}</g>`
      : `<circle cx="${cx}" cy="${top - 12}" r="10" fill="none" stroke="${WHITE}" stroke-width="1.6" stroke-dasharray="3.5 3.5"/>`)
  );
}
/** Welche Gipfel eben aufgestiegen sind; nach gut einer halben Sekunde ist keiner mehr «neu». */
function useNeueGipfel(key: string): number[] {
  const vorher = useRef(key);
  const [neu, setNeu] = useState<number[]>([]);
  useEffect(() => {
    const v = vorher.current;
    vorher.current = key;
    const dazu = [...key].map((c, i) => (c === "1" && v[i] !== "1" ? i : -1)).filter((i) => i >= 0);
    if (dazu.length) setNeu(dazu);
  }, [key]);
  useEffect(() => {
    if (!neu.length) return;
    const t = setTimeout(() => setNeu([]), 700);
    return () => clearTimeout(t);
  }, [neu]);
  return neu;
}

/**
 * Das Blatt lässt sich nicht wegwischen (Entscheidung 15, Weg C). Was auf ihm steht, ist im Heft nicht gezeichnet:
 * ein Konto mit E-Mail-Adresse, Benutzername und Passwort, danach das Profil mit Bild.
 * Ohne Server liegt das Konto auf diesem Gerät. Mit Server gilt es überall; Google und Apple stehen nur da, wenn er sie annimmt.
 */
export function Anmelden({ onFertig, frei, onWeg }: { onFertig: () => void; frei?: boolean; onWeg?: () => void }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const blobs = useBlobs();
  const server = !!app.remote;
  const [modus, setModus] = useState<Modus>(() => (s.account ? (s.account.username ? "profil" : "name") : app.known || app.accounts.length > 0 ? "rein" : "neu"));
  const [email, setEmail] = useState("");
  const [benutzer, setBenutzer] = useState("");
  const [wer, setWer] = useState("");
  const [pw, setPw] = useState("");
  // Mindestalter 14 (Annahme, rechtlich prüfen). Wer ein Konto erstellt, wählt seine Gruppe:
  // 14 bis 17 und Erwachsene können Treffen nur für sich machen.
  const [alt, setAlt] = useState<Altersgruppe | null>(null);
  // Runde 8 (simuliert): Bild 07 war für neun von vierzig das schwächste: «ein schweres Formular». Jetzt zwei kurze Schritte:
  // zuerst, wer du hier bist (Name und Alter, das sehen andere), dann, wie du wieder reinkommst (E-Mail und Passwort).
  const [schritt, setSchritt] = useState<1 | 2>(1);
  const [name, setNameWert] = useState(s.me.name);
  const [satz, setSatz] = useState(s.me.about ?? "");
  const [offen, setOffen] = useState(false);
  const [versucht, setVersucht] = useState(false);
  const [antwort, setAntwort] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [fremd, setFremd] = useState<Record<Provider, boolean>>({ google: false, apple: false });
  const bild = useAuswahl((slides) => void setAvatar(app, slides[0] ?? null), true);
  const fertig = useRef(false);
  // Weglegen geht nur vor dem Konto und nur, solange das Fenster des Gastes läuft (Apple: Modality › «Always give people an obvious way to dismiss a modal view»).
  const weglegbar = !!frei && (modus === "neu" || modus === "rein") && !laeuft;

  useEffect(() => {
    let da = true;
    void providers(app).then((p) => da && setFremd(p));
    return () => {
      da = false;
    };
  }, [app]);

  const fehlt =
    modus === "neu"
      ? schritt === 1
        ? usernameError(benutzer) || (alt ? "" : ALTER_FEHLT)
        : emailError(email) || passwordError(pw)
      : modus === "rein"
        ? (wer.trim() ? "" : server ? "Die E-Mail-Adresse fehlt." : "E-Mail-Adresse oder Benutzername fehlt.") || (pw ? "" : "Das Passwort fehlt.")
        : modus === "name"
          ? usernameError(benutzer)
          : nameError(name);
  const gut = !fehlt && !laeuft;
  // Jede Angabe, die stimmt, füllt den Berg oben ein Viertel höher (kontoBerg).
  const gipfel = modus === "neu" ? [!usernameError(benutzer), !!alt, schritt === 2 && !emailError(email), schritt === 2 && !passwordError(pw)] : [];
  const gipfelKey = gipfel.map(Number).join("");
  const steigt = useNeueGipfel(gipfelKey);
  const felder = modus === "rein" ? 2 : modus === "name" ? 1 : schritt === 1 ? 1 : 2;
  // Beim neuen Konto steht oben der Berg: Alles darunter rückt um KONTO_BERG_H nach unten.
  const dyN = modus === "neu" ? KONTO_BERG_H : 0;
  const FY_ = (i: number) => FELD_Y[i] + dyN;
  const AY = FY_(0) + FELD_H + 34;
  const KY = FY_(felder - 1) + FELD_H + 16 + (modus === "neu" && schritt === 1 ? 74 : 0), HY = KY + 80, LY = HY + 58;
  const wechsel = modus === "neu" ? (schritt === 1 ? "Ich habe schon ein Konto" : "Zurück") : modus === "name" ? "Abmelden" : "Neu hier? Konto erstellen";
  const meldung = antwort || (versucht ? fehlt : "");
  // Google und Apple stehen unter dem Wechsel, nebeneinander; ist nur eines da, über die ganze Breite.
  const andere = (modus === "neu" && schritt === 1) || modus === "rein" ? FREMD.filter((f) => fremd[f.art]) : [];
  const FY = LY + 30, fb = andere.length > 1 ? (BR - 8) / 2 : BR;
  // Beide Schritte sind gleich hoch (der zweite hat ein Feld mehr, aber keine Altersfrage): Das Blatt springt nicht.
  const top = (andere.length ? 312 - 64 : 312) - (modus === "neu" ? KONTO_BERG_H - 8 : 0);

  const html = useSzene(() => {
    const auge = AB.t(RE - 20, (modus === "neu" ? FY_(1) : FELD_Y[1]) + 31, offen ? "Verbergen" : "Zeigen", "klein", { stark: true, anchor: "end" });
    const ruhig = server
      ? ["Dein Konto gilt auf jedem Gerät.", "Dein Passwort speichern wir nie lesbar."]
      : app.persistence.durable
        ? ["Vorschau: Dein Konto bleibt auf diesem Gerät.", "Die Menschen hier sind erfundene Beispiele."]
        : ["Dieses Fenster speichert nichts auf Dauer:", "Nach dem Schliessen ist das Konto wieder weg."];
    const spaeter = weglegbar ? AB.t(RE, 58, "Später", "text", { stark: true, anchor: "end" }) : "";
    const fremde = andere
      .map((f, i) => {
        const x = R + i * (fb + 8);
        return AB.rahmen(x, FY, fb, FREMD_H, { r: FREMD_H / 2, amp: 0.4, ecke: 0.5, seed: `fr${f.art}` }) + AB.t(x + fb / 2, FY + 29, `Weiter mit ${f.wort}`, "text", { stark: true, anchor: "middle" });
      })
      .join("");
    if (modus === "neu") {
      return (
        kontoBerg(gipfel, steigt, benutzer.trim() && !usernameError(benutzer) ? benutzer.trim() : "", ALTER_WAHL.find((a) => a.g === alt)?.wort ?? "", usernameError(benutzer) ? benutzer.trim().length / 6 : 0, benutzer) +
        (weglegbar ? AB.t(RE, 58, "Später", "text", { stark: true, anchor: "end", fill: WHITE }) : "") +
        AB.t(R, 58, `Schritt ${schritt} von 2`, "klein", { fill: WHITE, opacity: 0.78, stark: true }) +
        (schritt === 1
          ? AB.t(R, 88 + KONTO_BERG_H, "Wer bist du hier?", "kopf") +
            AB.t(R, 116 + KONTO_BERG_H, "Das sehen die anderen, wenn du mitkommst.", "text", { fill: INK2 }) +
            pille(FY_(0), "Benutzername", "k2") +
            // Runde 15 (simuliert): «Kreise zum Ankreuzen wie in der Schule». Das Alter wählt man auf zwei Hügeln.
            // Runde 17: «Halbkreis-Knöpfe wirken abgeschnitten», «alles grau». Jetzt wie die Wort-Hügel beim Einladen:
            // ganze farbige Hügel (in den Farben deines Namens), das Wort darunter. Der gewählte trägt den roten Punkt.
            ALTER_WAHL.map((a, i) => {
              // Runde 23 (simuliert): «zwei lila Halbkreise», «sehen nicht wie Knöpfe aus». Jetzt zwei Kacheln aus dem
              // Nachthimmel oben, je mit einem Hügel in den Farben deines Namens. Die gewählte hat einen hellen Rand, ihr
              // Hügel wächst und trägt den roten Punkt; die andere wird blass.
              const KB = (BR - 10) / 2, KH_ = 78, x = R + i * (KB + 10), y = AY - 34, an = alt === a.g, blass = !!alt && !an;
              const cx = x + KB - 54, b = y + KH_, hw = an ? 50 : 44, h = an ? 50 : 40, top = b - h, h6 = b - h * 0.62;
              const d = `M${cx - hw} ${b}C${cx - hw * 0.8} ${h6} ${cx - hw * 0.42} ${top} ${cx} ${top}C${cx + hw * 0.42} ${top} ${cx + hw * 0.8} ${h6} ${cx + hw} ${b}Z`;
              const [f1, f2] = nameFarben(benutzer), z = rng(hash("alt" + a.g));
              let sterne = "";
              for (let k = 0; k < 6; k++) sterne += `<circle class="funkelt" style="animation-delay:${(z() * 2.4).toFixed(2)}s" cx="${(x + 10 + z() * (KB - 20)).toFixed(1)}" cy="${(y + 8 + z() * 30).toFixed(1)}" r="${(0.6 + z() * 0.7).toFixed(1)}" fill="${WHITE}"/>`;
              return (
                `<g opacity="${blass ? 0.42 : 1}">` +
                `<defs><linearGradient id="alt-n${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071319"/><stop offset="1" stop-color="#17404A"/></linearGradient>` +
                `<linearGradient id="alt-f${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${i ? f2 : f1}"/><stop offset="1" stop-color="${i ? f1 : f2}"/></linearGradient>` +
                `<clipPath id="alt-c${i}"><rect x="${x}" y="${y}" width="${KB}" height="${KH_}" rx="20"/></clipPath></defs>` +
                `<rect x="${x}" y="${y}" width="${KB}" height="${KH_}" rx="20" fill="url(#alt-n${i})"/>` +
                `<g clip-path="url(#alt-c${i})">` + sterne +
                `<path class="${an ? "waechst" : ""}" d="${d}" fill="url(#alt-f${i})"/>` +
                `<path d="M${cx - hw * 0.62} ${b - h * 0.5}C${cx - hw * 0.4} ${top + 3} ${cx - hw * 0.2} ${top} ${cx} ${top}" fill="none" stroke="${WHITE}" stroke-opacity="0.5" stroke-width="1.6"/>` +
                "</g>" +
                (an ? `<rect x="${x + 1}" y="${y + 1}" width="${KB - 2}" height="${KH_ - 2}" rx="19" fill="none" stroke="${WHITE}" stroke-width="2"/>` : "") +
                AB.t(x + 14, y + 30, a.wort, "text", { stark: true, fill: WHITE }) +
                AB.t(x + 14, y + 50, i ? "ab 18" : "U18", "klein", { fill: WHITE, opacity: 0.7 }) +
                (an ? `<g class="landet">${dot(cx, top - 1, 10, "#071319", "altw" + i) + dot(cx, top - 1, 8, RED, "alt" + i)}</g>` : "") +
                "</g>"
              );
            }).join("") +
            knopfBreit(KY, "Weiter", gut, laeuft, true) +
            (meldung ? hinweis(HY, meldung, true) : hinweis(HY, ["Danach noch E-Mail und Passwort."], false))
          : AB.t(R, 88 + KONTO_BERG_H, "Wie kommst du wieder rein?", "kopf") +
            AB.t(R, 116 + KONTO_BERG_H, "Das sieht niemand ausser dir.", "text", { fill: INK2 }) +
            pille(FY_(0), "E-Mail", "k1") +
            pille(FY_(1), "Passwort", "k3") +
            auge +
            knopfBreit(KY, "Konto erstellen", gut, laeuft, true) +
            (meldung ? hinweis(HY, meldung, true) : hinweis(HY, ruhig, false))) +
        AB.t(M.B / 2, LY, wechsel, "text", { stark: true, anchor: "middle" }) +
        fremde
      );
    }
    if (modus === "rein") {
      return (
        AB.t(R, 54, "Anmelden", "rubrik", { fill: INK3 }) +
        spaeter +
        AB.t(R, 88, "Willkommen zurück.", "kopf") +
        AB.t(R, 116, server ? "Mit deiner E-Mail-Adresse" : "Mit E-Mail-Adresse oder Benutzername", "text", { fill: INK2 }) +
        AB.t(R, 136, "und deinem Passwort.", "text", { fill: INK2 }) +
        pille(FELD_Y[0], server ? "E-Mail" : "Konto", "k1") +
        pille(FELD_Y[1], "Passwort", "k3") +
        auge +
        knopfBreit(KY, "Anmelden", gut, laeuft) +
        (meldung
          ? hinweis(HY, meldung, true)
          : hinweis(HY, server ? ["Passwort vergessen? Zurücksetzen lässt es sich", "in dieser Testfassung noch nicht."] : ["Ein vergessenes Passwort lässt sich nicht zurück-", "holen: Das Konto liegt nur auf diesem Gerät."], false)) +
        AB.t(M.B / 2, LY, wechsel, "text", { stark: true, anchor: "middle" }) +
        fremde
      );
    }
    if (modus === "name") {
      return (
        AB.t(R, 54, "Fast fertig", "rubrik", { fill: INK3 }) +
        AB.t(R, 88, "Wie heisst du hier?", "kopf") +
        AB.t(R, 116, "Dein Benutzername steht bei allem,", "text", { fill: INK2 }) +
        AB.t(R, 136, "was du zeigst. So findet man dich.", "text", { fill: INK2 }) +
        pille(FELD_Y[0], "Benutzername", "k2") +
        knopfBreit(KY, "Weiter", gut, laeuft) +
        (meldung ? hinweis(HY, meldung, true) : hinweis(HY, ["Kleine Buchstaben, Zahlen, Punkt und Unterstrich.", "Ändern lässt er sich später nicht."], false)) +
        AB.t(M.B / 2, LY, wechsel, "text", { stark: true, anchor: "middle" })
      );
    }
    const ich = w.users[ME];
    return (
      AB.t(R, 54, "Dein Steckbrief", "rubrik", { fill: INK3 }) +
      AB.t(R, 88, server ? "So sehen dich die anderen." : "So zeigt dich die App.", "kopf") +
      (bildnis(ich, R + 28, PROFIL.bild, 28) || dot(R + 28, PROFIL.bild, 28, AB.SOFT, "pb") + AB.ikon("foto", R + 28, PROFIL.bild, 22, { c: INK2, w: 1.9 })) +
      AB.t(R + 72, PROFIL.bild - 4, ich?.avatar ? "Profilbild ändern" : "Profilbild wählen", "titel") +
      (bild.stand === MOMENT ? wartetSatz(R + 72, PROFIL.bild + 15, MOMENT, "klein") : AB.t(R + 72, PROFIL.bild + 15, kuerzen(bild.stand || "Ein Foto von dir. Es geht auch ohne.", "klein", BR - 72), "klein", { fill: INK3 })) +
      pille(PROFIL.felder[0], "Name", "k1") +
      pille(PROFIL.felder[1], "Ein Satz", "k2") +
      knopfBreit(PROFIL.knopf, "Fertig", gut) +
      (meldung ? hinweis(PROFIL.hinweis, meldung, true) : hinweis(PROFIL.hinweis, [`Gezeigt wird «${shortName(name) || "Vorname N."}»`, `und dein Benutzername @${s.account?.username ?? ""}.`], false))
    );
  }, [modus, offen, laeuft, gut, meldung, weglegbar, KY, HY, LY, FY, fb, wechsel, name, s.account, w.users, blobs, bild.stand, app.persistence.durable, server, andere.map((f) => f.art).join(), alt, AY, gipfelKey, steigt, benutzer, dyN, schritt]);

  return (
    <Blatt
      top={top}
      onClose={() => {
        if (!fertig.current) onWeg?.();
        nav.close();
      }}
      fest={!weglegbar}
      label={modus === "profil" ? "Dein Steckbrief" : modus === "neu" ? "Konto erstellen" : modus === "name" ? "Benutzername wählen" : "Anmelden"}
      mitTastatur
      grund={0.45}
    >
      {(zuBlatt) => {
        /** Schliesst nach getaner Sache: Was der Gast vorhatte, geht danach weiter. */
        const zu = (danach?: () => void) => {
          fertig.current = true;
          zuBlatt(danach);
        };
        const tippt = (setze: (v: string) => void) => (v: string) => {
          setAntwort("");
          setze(v);
        };
        const zuModus = (m: Modus) => {
          setModus(m);
          setSchritt(1);
          setVersucht(false);
          setAntwort("");
          setPw("");
          setOffen(false);
        };
        /** Nach dem Anmelden: Wer noch keinen Benutzernamen hat, wählt ihn; wer noch kein Profil hat, füllt es aus. */
        const weiter = (neu: boolean) => {
          const st = app.store.getState();
          if (!st.account) return;
          if (!st.account.username) {
            setBenutzer("");
            return zuModus("name");
          }
          if (!neu && st.me.name) return zu(onFertig);
          setNameWert(st.me.name);
          setSatz(st.me.about ?? "");
          zuModus("profil");
        };
        const los = async () => {
          setVersucht(true);
          if (!gut) return;
          if (modus === "neu" && schritt === 1) {
            setVersucht(false);
            setAntwort("");
            return setSchritt(2);
          }
          if (modus === "profil") {
            setName(app, name);
            setAbout(app, satz);
            return zu(onFertig);
          }
          setLaeuft(true);
          const r = modus === "neu" ? await register(app, { email, username: benutzer, password: pw, alter: alt ?? undefined }) : modus === "name" ? await chooseUsername(app, benutzer) : await login(app, wer, pw);
          setLaeuft(false);
          if (!r.ok) {
            // Ist der Benutzername schon vergeben, geht es zurück zum ersten Schritt, wo er steht.
            if (modus === "neu" && /benutzername/i.test(r.error)) setSchritt(1);
            return setAntwort(r.error);
          }
          weiter(modus !== "rein");
        };
        const mit = async (art: Provider) => {
          if (laeuft) return;
          if (modus === "neu" && !alt) return setAntwort(ALTER_FEHLT);
          setLaeuft(true);
          const r = await loginWith(app, art);
          // Klappt es, verlässt die Seite die App und kommt angemeldet zurück.
          if (!r.ok) {
            setLaeuft(false);
            setAntwort(r.error);
          }
        };
        const fx = R + WORT_B, fw = BR - WORT_B - 16, pwW = fw - 70;
        const pwFeld = (y: number, neu: boolean) => (
          <>
            <Feld key={`pw${offen}`} x={fx} y={y + 2} w={pwW} wert={pw} onWert={tippt(setPw)} label="Passwort" leer={neu ? "ab 8 Zeichen" : ""} typ={offen ? "text" : "password"} auto={neu ? "new-password" : "current-password"} max={200} onFertig={() => void los()} />
            <Tipp x={RE - 84} y={y - 2} w={84} label={offen ? "Passwort verbergen" : "Passwort zeigen"} an={offen} onTap={() => setOffen((o) => !o)} />
          </>
        );
        const benutzerFeld = (y: number) => (
          <Feld x={fx} y={y + 2} w={fw} wert={benutzer} onWert={tippt((v) => setBenutzer(v.toLowerCase().replace(/\s/g, "")))} label="Benutzername" leer="zum Beispiel nina.c" auto="username" max={USERNAME_MAX} onFertig={() => void los()} />
        );
        return (
          <>
            <Szene html={html} h={596 + dyN} />
            {meldung && (
              <p className="vorlesen" role="alert">
                {meldung}
              </p>
            )}
            {bild.feld}
            {weglegbar && <Tipp x={RE - 76} y={24} w={84} label="Später: ohne Konto weiter ansehen" onTap={() => zuBlatt()} />}
            {modus === "neu" && schritt === 1 && (
              <>
                {benutzerFeld(FY_(0))}
                {ALTER_WAHL.map((a, i) => (
                  <Tipp key={a.g} x={R + i * ((BR - 10) / 2 + 10)} y={AY - 34} w={(BR - 10) / 2} h={78} label={`Ich bin ${a.wort}`} an={alt === a.g} onTap={() => { setAntwort(""); setAlt(a.g); }} />
                ))}
              </>
            )}
            {modus === "neu" && schritt === 2 && (
              <>
                <Feld x={fx} y={FY_(0) + 2} w={fw} wert={email} onWert={tippt(setEmail)} label="E-Mail-Adresse" leer="du@beispiel.ch" typ="email" auto="email" tastatur="email" max={120} onFertig={() => void los()} />
                {pwFeld(FY_(1), true)}
              </>
            )}
            {modus === "rein" && (
              <>
                <Feld x={fx} y={FELD_Y[0] + 2} w={fw} wert={wer} onWert={tippt(setWer)} label={server ? "E-Mail-Adresse" : "E-Mail-Adresse oder Benutzername"} leer={server ? "du@beispiel.ch" : "E-Mail oder Benutzername"} typ={server ? "email" : undefined} auto={server ? "email" : "username"} tastatur="email" max={120} onFertig={() => void los()} />
                {pwFeld(FELD_Y[1], false)}
              </>
            )}
            {modus === "name" && benutzerFeld(FELD_Y[0])}
            {modus === "profil" && (
              <>
                <Tipp x={R} y={PROFIL.bild - 32} w={BR} h={64} label={w.users[ME]?.avatar ? "Profilbild ändern" : "Profilbild wählen"} onTap={bild.oeffne} />
                <Feld x={fx} y={PROFIL.felder[0] + 2} w={fw} wert={name} onWert={tippt(setNameWert)} label="Vorname und Name" leer="Vorname Name" auto="name" max={NAME_MAX} onFertig={() => void los()} />
                <Feld x={fx} y={PROFIL.felder[1] + 2} w={fw} wert={satz} onWert={setSatz} label="Ein Satz über dich, wenn du magst" leer="fährt Velo, kocht gern" max={ABOUT_MAX} onFertig={() => void los()} />
              </>
            )}
            <Tipp x={R} y={modus === "profil" ? PROFIL.knopf : KY} w={BR} h={56} label={modus === "profil" ? "Fertig" : modus === "neu" ? (schritt === 1 ? "Weiter" : "Konto erstellen") : modus === "name" ? "Weiter" : "Anmelden"} onTap={() => void los()} />
            {modus === "neu" && schritt === 2 && <Tipp x={R} y={LY - 33} w={BR} h={56} label="Zurück zu Name und Alter" onTap={() => { setVersucht(false); setAntwort(""); setSchritt(1); }} />}
            {(modus === "rein" || (modus === "neu" && schritt === 1)) && <Tipp x={R} y={LY - 33} w={BR} h={56} label={wechsel} onTap={() => zuModus(modus === "neu" ? "rein" : "neu")} />}
            {modus === "name" && <Tipp x={R} y={LY - 33} w={BR} h={56} label="Abmelden" onTap={() => zuBlatt(() => void signOut(app))} />}
            {andere.map((f, i) => (
              <Tipp key={f.art} x={R + i * (fb + 8)} y={FY} w={fb} h={FREMD_H} label={`Weiter mit ${f.wort}`} onTap={() => void mit(f.art)} />
            ))}
          </>
        );
      }}
    </Blatt>
  );
}

// ====================== «Bearbeiten» unter «Ich» (nicht gezeichnet) ======================

export function IchBlatt() {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const blobs = useBlobs();
  const [name, setNameWert] = useState(s.me.name);
  const [satz, setSatz] = useState(s.me.about ?? "");
  const [stand, setStand] = useState("");
  const [sicher, setSicher] = useState<"" | "ab" | "weg">("");
  const schliesse = useRef<(d?: () => void) => void>(() => undefined);
  const zeigen = useAuswahl((slides) => schliesse.current(() => nav.bearbeite(slides)));
  const profilbild = useAuswahl((slides) => void setAvatar(app, slides[0] ?? null), true);
  const foto = useRef<HTMLInputElement>(null);
  const heimWeg = useHeim();
  // Im Browser kommt eine Zeile dazu: wie inscunter auf den Home-Bildschirm kommt. Dann rücken die Zeilen zusammen.
  const mitApp = heimWeg !== "app";
  // Wer aufräumen darf, hat eine Zeile mehr: was Leute zuletzt gezeigt haben.
  const admin = app.sync.admin;
  // Wer das Alter noch nicht angegeben hat (ältere Konten, Google, Apple), tut es hier. Einmal.
  const ohneAlter = !!s.account && !s.alter;
  const zahl = 6 + (mitApp ? 1 : 0) + (admin ? 1 : 0) + (ohneAlter ? 1 : 0);
  const ZH = zahl > 6 ? 56 : 64;
  const TOP = zahl > 7 ? 96 : 152;
  // Die Zeilen liegen in einer Rolle: Im niedrigen Fenster ist das Blatt kürzer, dann lässt sich die Liste schieben.
  const REIHEN = 268, hoehe = useBlattHoehe(TOP), reihenH = zahl * ZH + 12;
  const ys = Array.from({ length: zahl }, (_, i) => ZH / 2 + i * ZH);
  let frei = 0;
  const yAlter = ohneAlter ? ys[frei++] : 0;
  const yZeigen = ys[frei++], yBild = ys[frei++], yRund = ys[frei++], yNach = ys[frei++];
  const yNeu = admin ? ys[frei++] : 0, yApp = mitApp ? ys[frei++] : 0, yAb = ys[frei++], yWeg = ys[frei];
  const konto = s.account;

  useEffect(() => {
    if (!sicher) return;
    const t = setTimeout(() => setSicher(""), 6000);
    return () => clearTimeout(t);
  }, [sicher]);

  const html = useSzene(() => {
    const ich = w.users[ME];
    return (
      AB.t(M.B / 2, 54, "Bearbeiten", "titel", { anchor: "middle" }) +
      (bildnis(ich, R + 28, 110, 28) || dot(R + 28, 110, 28, AB.SOFT, "pb") + AB.ikon("foto", R + 28, 110, 22, { c: INK2, w: 1.9 })) +
      AB.t(R + 72, 106, ich?.avatar ? "Profilbild ändern" : "Profilbild wählen", "titel") +
      (profilbild.stand === MOMENT ? wartetSatz(R + 72, 125, MOMENT, "klein") : AB.t(R + 72, 125, kuerzen(profilbild.stand || `@${konto?.username ?? ""} · ${konto?.email ?? ""}`, "klein", BR - 72), "klein", { fill: INK3 })) +
      pille(152, "Name", "k1") +
      pille(152 + 56, "Ein Satz", "k2")
    );
  }, [profilbild.stand, konto, w.users, blobs]);

  const zeilen = useSzene(() => {
    const zeile = (y: number, a: string, b: string, pfeil = true, strich = true) =>
      AB.t(R, y - 4, a, "titel") + AB.t(R, y + 15, kuerzen(b, "klein", BR - 24), "klein", { fill: INK3 }) + (pfeil ? AB.ikon("weiter", RE - 6, y, 12, { w: 1.8 }) : "") + (strich ? AB.haar(R, y + ZH / 2, RE) : "");
    return (
      (ohneAlter
        ? AB.t(R, yAlter - 4, "Wie alt bist du?", "titel") + AB.t(R, yAlter + 15, "Für Treffen unter Gleichaltrigen.", "klein", { fill: INK3 }) +
          AB.t(RE - 84, yAlter + 5, "14–17", "text", { stark: true, anchor: "end" }) + AB.t(RE - 6, yAlter + 5, "18+", "text", { stark: true, anchor: "end" }) + AB.haar(R, yAlter + ZH / 2, RE)
        : "") +
      zeile(yZeigen, "Zeigen", zeigen.stand || stand || "Fotos oder Videos wählen: als Einblick oder Spur.") +
      zeile(yBild, "Bild oben ändern", "Das Foto über deiner Bergkette.") +
      zeile(yRund, "Rundgang ansehen", "Noch einmal kurz durch die vier Orte.") +
      zeile(yNach, "Bildnachweise", "Woher die Fotos der Beispielwelt sind.") +
      (admin ? zeile(yNeu, "Neu von Leuten", "Was zuletzt gezeigt wurde. Du darfst aufräumen.") : "") +
      (heimWeg !== "app" ? zeile(yApp, "Als App behalten", HEIM_SATZ[heimWeg], heimWeg === "knopf") : "") +
      zeile(yAb, sicher === "ab" ? "Wirklich abmelden?" : "Abmelden", sicher === "ab" ? "Tippe noch einmal." : app.remote ? "Dein Konto bleibt. Du kannst dich wieder anmelden." : "Dein Konto bleibt auf diesem Gerät.", false) +
      zeile(yWeg, sicher === "weg" ? "Wirklich löschen?" : "Konto löschen", sicher === "weg" ? "Das lässt sich nicht zurückholen." : app.remote ? "Samt allem, was du gezeigt hast." : "Samt allem Eigenen auf diesem Gerät.", false, false) +
      // Die Bestätigung steht an einem anderen Ort als der erste Tipp: Zweimal dieselbe Stelle löscht nichts.
      (sicher === "weg" ? AB.t(RE, yWeg + 6, "Löschen", "text", { stark: true, anchor: "end" }) : "")
    );
  }, [stand, sicher, zeigen.stand, app.remote, heimWeg, admin, ZH, zahl, ohneAlter]);

  const fotoGewaehlt = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const fertig = await prepareImage(file);
      await setPhoto(app, fertig.blob);
      setStand("");
    } catch {
      setStand("Dieses Bild lässt sich nicht öffnen.");
    }
  };

  return (
    <Blatt top={TOP} onClose={nav.close} label="Bearbeiten" mitTastatur>
      {(zu) => {
        schliesse.current = zu;
        const zweimal = (art: "ab" | "weg", tun: () => Promise<unknown>) => () => {
          if (sicher !== art) return setSicher(art);
          zu(() => {
            nav.go(ORT.start);
            void tun();
          });
        };
        const fx = R + WORT_B, fw = BR - WORT_B - 16;
        return (
          <>
            <Szene html={html} h={REIHEN} />
            {zeigen.feld}
            {profilbild.feld}
            <input ref={foto} className="datei" type="file" accept="image/*" onChange={(e) => void fotoGewaehlt(e)} tabIndex={-1} aria-hidden="true" />
            <Tipp x={R} y={78} w={BR} h={64} label={w.users[ME]?.avatar ? "Profilbild ändern" : "Profilbild wählen"} onTap={profilbild.oeffne} />
            <Feld x={fx} y={154} w={fw} wert={name} onWert={setNameWert} label="Dein Name" leer="Vorname Name" max={NAME_MAX} onLos={() => setName(app, name)} onFertig={() => setName(app, name)} />
            <Feld x={fx} y={154 + 56} w={fw} wert={satz} onWert={setSatz} label="Ein Satz über dich" leer="fährt Velo, kocht gern" max={ABOUT_MAX} onLos={() => setAbout(app, satz)} onFertig={() => setAbout(app, satz)} />
            <div className="rolle" style={{ left: 0, top: REIHEN, width: M.B, height: hoehe - REIHEN }}>
              <div className="inhalt" style={{ height: reihenH }}>
                <Szene html={zeilen} h={reihenH} />
                {ohneAlter && (
                  <>
                    <Tipp x={RE - 140} y={yAlter - ZH / 2} w={68} h={ZH} label="Ich bin 14 bis 17" onTap={() => setAlter(app, "u18")} />
                    <Tipp x={RE - 64} y={yAlter - ZH / 2} w={64} h={ZH} label="Ich bin 18 oder älter" onTap={() => setAlter(app, "ab18")} />
                  </>
                )}
                <Tipp x={R} y={yZeigen - ZH / 2} w={BR} h={ZH} label="Zeigen: Fotos oder Videos wählen, als Einblick oder Spur" onTap={zeigen.oeffne} />
                <Tipp x={R} y={yBild - ZH / 2} w={BR} h={ZH} label="Bild oben ändern" onTap={() => foto.current?.click()} />
                <Tipp x={R} y={yRund - ZH / 2} w={BR} h={ZH} label="Rundgang ansehen" onTap={() => zu(() => setTourDone(app, false))} />
                <Tipp x={R} y={yNach - ZH / 2} w={BR} h={ZH} label="Bildnachweise" onTap={() => zu(() => nav.open({ k: "nachweise" }))} />
                {admin && <Tipp x={R} y={yNeu - ZH / 2} w={BR} h={ZH} label="Neu von Leuten: was zuletzt gezeigt wurde" onTap={() => zu(() => nav.open({ k: "neu" }))} />}
                {heimWeg === "knopf" && <Tipp x={R} y={yApp - ZH / 2} w={BR} h={ZH} label="Als App behalten: inscunter zu deinen Apps legen" onTap={() => void heim.ablegen()} />}
                <Tipp x={R} y={yAb - ZH / 2} w={BR} h={ZH} label={sicher === "ab" ? "Wirklich abmelden" : "Abmelden"} onTap={zweimal("ab", () => signOut(app))} />
                {sicher === "weg" ? (
                  <>
                    <Tipp x={R} y={yWeg - ZH / 2} w={BR - 124} h={ZH} label="Doch nicht löschen" onTap={() => setSicher("")} />
                    <Tipp x={RE - 116} y={yWeg - ZH / 2} w={124} h={ZH} label="Konto wirklich löschen: Das lässt sich nicht zurückholen" onTap={zweimal("weg", () => deleteAccount(app))} />
                  </>
                ) : (
                  <Tipp x={R} y={yWeg - ZH / 2} w={BR} h={ZH} label="Konto löschen" onTap={() => setSicher("weg")} />
                )}
              </div>
            </div>
          </>
        );
      }}
    </Blatt>
  );
}

// ====================== Bildnachweise ======================

export function Nachweise() {
  const nav = useNav();
  const TOP = 120, LISTE = 74, LISTE_H = useBlattHoehe(TOP) - LISTE - 40, ZH = 84, KOPF = 56;
  const h = KOPF + CREDITS.length * ZH + 8;
  const zeilen = useSzene(
    () =>
      AB.t(R, 14, MIT_SERVER ? "Fotos der Beispielwelt: Unsplash und Wikimedia Commons." : "Fotos und Videos der Beispielwelt: Wikimedia Commons.", "klein", { fill: INK2 }) +
      AB.t(R, 32, "Sie zeigen nicht die erfundenen Menschen.", "klein", { fill: INK2 }) +
      CREDITS.map((c, i) => {
        const y = KOPF + i * ZH + ZH / 2;
        return (
          AB.t(R + 60, y - 12, kuerzen(c.title.replace(/\.(jpe?g|png|webm|ogv|mp4)$/i, ""), "klein", BR - 60 - 18, true), "klein", { stark: true }) +
          AB.t(R + 60, y + 6, kuerzen(`${c.author} · ${c.license}`, "klein", BR - 60 - 18), "klein", { fill: INK3 }) +
          AB.t(R + 60, y + 24, kuerzen(c.changes, "klein", BR - 60 - 18), "klein", { fill: INK3 }) +
          AB.ikon("hinaus", RE - 7, y - 16, 14, { w: 1.7, c: INK3 }) +
          (i < CREDITS.length - 1 ? AB.haar(R + 60, y + ZH / 2, RE) : "")
        );
      }).join(""),
    [],
  );
  const fest = useSzene(() => AB.t(M.B / 2, 54, "Bildnachweise", "titel", { anchor: "middle" }), []);
  return (
    <Blatt top={TOP} onClose={nav.close} label="Bildnachweise">
      {() => (
        <>
          <Szene html={fest} h={80} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={zeilen} h={h} />
              {/* Die kleinen Bilder laden erst, wenn ihre Zeile in Sicht kommt: Es sind viele. */}
              {CREDITS.map((c, i) => (
                <img key={c.id} className="nachweis-bild" style={{ left: R, top: KOPF + i * ZH + ZH / 2 - 24 }} src={`media/${c.poster ?? c.file}`} width={48} height={48} loading="lazy" decoding="async" alt="" />
              ))}
              {CREDITS.map((c, i) => (
                <Verweis key={c.id} x={R} y={KOPF + i * ZH} w={BR} h={ZH} href={c.source} label={`${c.title}, ${c.author}, ${c.license}. Quelle öffnen`} />
              ))}
            </div>
          </div>
        </>
      )}
    </Blatt>
  );
}

// ====================== Neu von Leuten ======================

interface Neu {
  key: string;
  table: "reels" | "stories" | "comments" | "meetups";
  id: Id;
  wer: Id;
  art: string;
  text: string;
  at: string;
  bild?: Media;
  auf: () => void;
}

/**
 * Für wen aufräumen darf: was echte Leute zuletzt gezeigt haben, das Neueste zuoberst.
 * Ein Tipp öffnet es, «Entfernen» nimmt es nach einem zweiten Tipp für alle weg.
 */
export function Neues() {
  const app = useApp();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  useBlobs();
  const [sicher, setSicher] = useState("");
  const [weg, setWeg] = useState<string[]>([]);
  const TOP = 120, LISTE = 74, LISTE_H = useBlattHoehe(TOP) - LISTE - 40, ZH = 84, KOPF = 56, MAX = 60;

  useEffect(() => {
    if (!sicher) return;
    const t = setTimeout(() => setSicher(""), 6000);
    return () => clearTimeout(t);
  }, [sicher]);

  const liste = useMemo<Neu[]>(() => {
    const echt = (id: Id) => id !== ME && !!w.users[id] && !w.users[id].sample;
    const reelBild = new Map(w.reels.map((r) => [r.id, r.slides[0]]));
    const alle: Neu[] = [
      ...w.reels.filter((r) => echt(r.authorId)).map((r): Neu => ({ key: `r${r.id}`, table: "reels", id: r.id, wer: r.authorId, art: r.slides.length > 1 ? `Einblick, ${r.slides.length} Bilder` : "Einblick", text: r.caption || (r.song ? `Lied: ${r.song.title}` : "Ohne Satz"), at: r.takenAt, bild: r.slides[0], auf: () => nav.zeigeReel(r.id) })),
      ...w.stories.filter((x) => echt(x.authorId)).map((x): Neu => ({ key: `s${x.id}`, table: "stories", id: x.id, wer: x.authorId, art: "Spur", text: x.song ? `Lied: ${x.song.title}` : "24 Stunden zu sehen", at: x.at, bild: x.media, auf: () => nav.zeigeStory(x.authorId) })),
      ...w.comments.filter((c) => echt(c.fromId)).map((c): Neu => ({ key: `c${c.id}`, table: "comments", id: c.id, wer: c.fromId, art: "Antwort", text: c.text, at: c.at, bild: reelBild.get(c.reelId), auf: () => nav.zeigeReel(c.reelId) })),
      ...Object.values(w.meetups).filter((m) => !m.sample && echt(m.hostId)).map((m): Neu => ({ key: `m${m.id}`, table: "meetups", id: m.id, wer: m.hostId, art: "Treffen", text: `${m.title} · ${fmtDay(new Date(m.start))}`, at: m.start, bild: m.cover, auf: () => nav.zeigeTreffen(m.id) })),
    ];
    // Ein Treffen steht mit seinem Beginn in der Liste: Liegt er vorn, gilt «jetzt».
    const zeit = (n: Neu) => Math.min(new Date(n.at).getTime(), now.getTime());
    return alle.filter((n) => !weg.includes(n.key)).sort((a, b) => zeit(b) - zeit(a)).slice(0, MAX);
  }, [w, now, weg, nav]);

  const h = KOPF + Math.max(1, liste.length) * ZH + 8;
  const zeilen = useSzene(
    () =>
      AB.t(R, 14, "Was Leute zuletzt gezeigt haben, ohne die Beispiele.", "klein", { fill: INK2 }) +
      AB.t(R, 32, "Nur wer aufräumen darf, sieht diese Liste.", "klein", { fill: INK2 }) +
      (liste.length === 0
        ? AB.t(R, KOPF + 40, "Noch nichts.", "titel") + AB.t(R, KOPF + 62, "Sobald jemand etwas zeigt, steht es hier.", "klein", { fill: INK3 })
        : liste
            .map((n, i) => {
              const y = KOPF + i * ZH + ZH / 2, u = w.users[n.wer], ab = sicher === n.key;
              const wann = new Date(n.at) > now ? "steht an" : fmtAgo(new Date(n.at), now) === "jetzt" ? "jetzt" : `vor ${fmtAgo(new Date(n.at), now)}`;
              return (
                (n.bild ? "" : dot(R + 24, y, 24, AB.SOFT, "neu" + n.key)) +
                AB.t(R + 60, y - 12, kuerzen(`${shortName(u?.name ?? "")} · ${n.art}`, "klein", BR - 60 - 88, true), "klein", { stark: true }) +
                AB.t(R + 60, y + 6, kuerzen(n.text, "klein", BR - 60 - 88), "klein", { fill: INK2 }) +
                AB.t(R + 60, y + 24, kuerzen(`@${u?.username ?? ""} · ${wann}`, "klein", BR - 60 - 88), "klein", { fill: INK3 }) +
                AB.t(RE, y + 6, ab ? "Wirklich?" : "Entfernen", "klein", { stark: true, anchor: "end", fill: INK }) +
                (i < liste.length - 1 ? AB.haar(R + 60, y + ZH / 2, RE) : "")
              );
            })
            .join("")),
    [liste, sicher, w.users, now],
  );
  const fest = useSzene(() => AB.t(M.B / 2, 54, "Neu von Leuten", "titel", { anchor: "middle" }), []);
  return (
    <Blatt top={TOP} onClose={nav.close} label="Neu von Leuten">
      {(zu) => (
        <>
          <Szene html={fest} h={80} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={zeilen} h={h} />
              {liste.map((n, i) => n.bild && <img key={n.key} className="nachweis-bild" style={{ left: R, top: KOPF + i * ZH + ZH / 2 - 24 }} src={stillOf(n.bild)} width={48} height={48} loading="lazy" decoding="async" alt="" />)}
              {liste.map((n, i) => (
                <Tipp key={n.key} x={R} y={KOPF + i * ZH} w={BR - 92} h={ZH} label={`${shortName(w.users[n.wer]?.name ?? "")}, ${n.art}: ${n.text}. Ansehen`} onTap={() => zu(n.auf)} />
              ))}
              {liste.map((n, i) => (
                <Tipp
                  key={`x${n.key}`}
                  x={RE - 84}
                  y={KOPF + i * ZH + ZH / 2 - 28}
                  w={92}
                  label={sicher === n.key ? `Wirklich entfernen: ${n.art} von ${shortName(w.users[n.wer]?.name ?? "")}, für alle` : `${n.art} von ${shortName(w.users[n.wer]?.name ?? "")} entfernen`}
                  onTap={() => {
                    if (sicher !== n.key) return setSicher(n.key);
                    setSicher("");
                    setWeg((a) => [...a, n.key]);
                    removeAsAdmin(app, n.table, n.id);
                  }}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </Blatt>
  );
}
