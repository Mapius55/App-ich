// Die Blätter von unten: Kommentare (AB_kommentare), Leute suchen (AB_suche), Anmelden (AB_gast).
// Dazu drei Blätter, die in den Heften nicht gezeichnet sind und aus denselben Bausteinen bestehen:
// Treffen suchen, «Bearbeiten» unter «Ich» und die Bildnachweise.

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import type { Id, Media, User } from "../../domain/types";
import { ME } from "../../domain/types";
import { SLIDES_MAX, initials, lastShared, lastSharedLine, nextLine, nextMeetupOf, searchPeople, shortName } from "../../domain/rules";
import { fmtAgo, fmtDay, fmtWhen } from "../../domain/time";
import { addComment, setName, setPhoto, signIn, signOut } from "../../app/actions";
import type { SignInWay } from "../../app/state";
import { commentsOf, upcomingMeetups } from "../../app/world";
import { CREDITS } from "../../data/seed";
import { prepareImage } from "../../infra/media";
import { Blatt, Feld, Szene, Tipp, Verweis, useApp, useAppState, useBlobs, useNav, useNow, useSzene, useWorld } from "../basis";
import { aufnehmen, beschreibung } from "../bild";
import { AB, BR, INK, INK2, INK3, M, R, RE, WHITE, breite, dot, kuerzen, srcOf, stillOf, umbruch } from "../z";

const SOFT = AB.SOFT;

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
  const TOP = 328, FY = M.hauptOhneY - TOP, LISTE = 74, LISTE_H = 336;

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
                AB.mensch(R + 16, y, u ? initials(u.name) : "?", { r: 16, fill: INK, ink: WHITE }) +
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
        .map((r) => AB.flaeche(80, r.loopY + 80, 34, 20, "#fff", { r: 10, amp: 0.3, ecke: 0.4, opacity: 0.94 }) + AB.t(97, r.loopY + 94, "GIF", "rubrik", { anchor: "middle", ls: 0.4 }))
        .join(""),
    [lage],
  );
  const fest = useSzene(
    () =>
      AB.t(M.B / 2, 54, "Kommentare", "titel", { anchor: "middle" }) +
      AB.haar(0, 410, M.B) +
      AB.flaeche(R, FY - 24, 290, 48, SOFT, { r: 24, amp: 0.5 }) +
      AB.rahmen(258, FY - 12, 44, 24, { r: 12, amp: 0.3, ecke: 0.4 }) +
      AB.t(280, FY + 4, "GIF", "rubrik", { anchor: "middle", ls: 0.4 }) +
      dot(RE - 20, FY, 20, INK, "senden") +
      AB.ikon("hoch", RE - 20, FY, 18, { c: WHITE, w: 2.4 }),
    [FY],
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
    <Blatt top={TOP} onClose={nav.close} label="Kommentare" mitTastatur>
      {(zu) => (
        <>
          <Szene html={fest} h={516} />
          <div className="rolle" ref={rolle} style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: lage.h }}>
              <Szene html={zeilen} h={lage.h} />
              {lage.rows.map((r) => r.c.loop && <Schleife key={r.c.id} m={r.c.loop} x={72} y={r.loopY} />)}
              <Szene html={marken} h={lage.h} />
              {lage.rows.map(
                (r) =>
                  r.linkY > 0 && (
                    <Tipp key={r.c.id} x={64} y={r.linkY - 40} w={150} label="Treffen ansehen" onTap={() => zu(() => r.c.meetupId && nav.zeigeTreffen(r.c.meetupId))} />
                  ),
              )}
            </div>
          </div>
          {hinweis && <p className="zeile" style={{ left: R, top: 386, width: BR }}>{hinweis}</p>}
          <Feld x={R + 20} y={FY - 24} w={206} wert={text} onWert={setText} label="Kommentar" leer="Schreib etwas …" max={280} onFertig={senden} />
          <input ref={datei} className="datei" type="file" accept="video/*" onChange={schleife} tabIndex={-1} aria-hidden="true" />
          <Tipp cx={280} cy={FY} w={48} label="Eigene kurze Schleife anhängen, zwei Sekunden, ohne Ton" onTap={() => datei.current?.click()} />
          <Tipp cx={RE - 20} cy={FY} label="Senden" onTap={senden} />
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
  const [q, setQ] = useState("");
  const TOP = 328, FY = M.hauptOhneY - TOP, LISTE = 100, LISTE_H = 264;
  const ich = s.account ? ME : null;

  const leute = useMemo(() => searchPeople(q, ich, Object.values(w.users), w.reels, Object.values(w.meetups)), [q, ich, w]);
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
        ? AB.t(R, 34, "Niemand mit diesem Namen.", "text", { stark: true }) + AB.t(R, 54, "Vielleicht zeigt die Person kein Reel.", "klein", { fill: INK3 })
        : leute
            .map((u, i) => {
              const y = 32 + i * 64;
              return (
                AB.mensch(R + 20, y, initials(u.name), { r: 20, fill: INK, ink: WHITE }) +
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
      (q.trim() === "" && leute.length > 0 ? AB.t(R, 92, "AUS DEINEN RUNDEN", "rubrik", { fill: INK3 }) : "") +
      AB.t(R, 376, "Gefunden wird, wer ein Reel zeigt", "klein", { fill: INK3 }) +
      AB.t(R, 394, "oder mit dir draussen war.", "klein", { fill: INK3 }) +
      AB.flaeche(R, FY - 24, BR, 48, SOFT, { r: 24, amp: 0.5 }) +
      AB.ikon("lupe", R + 26, FY, 18, { c: INK2 }),
    [q.trim() === "", leute.length > 0, FY],
  );

  return (
    <Blatt top={TOP} onClose={nav.close} label="Leute suchen" mitTastatur>
      {(zu) => (
        <>
          <Szene html={fest} h={516} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={zeilen} h={h} />
              {!leer && leute.map((u, i) => <Tipp key={u.id} x={R} y={i * 64} w={BR} h={64} label={`${shortName(u.name)}. ${zweite(u)}`} onTap={() => zu(() => nav.push({ k: "profil", userId: u.id }))} />)}
            </div>
          </div>
          <Feld x={R + 46} y={FY - 24} w={BR - 62} wert={q} onWert={setQ} label="Name" leer="Name …" max={40} />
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
  const TOP = 328, FY = M.hauptOhneY - TOP, LISTE = 100, LISTE_H = 290;
  const gast = !s.account;

  const liste = useMemo(() => {
    const wort = q.trim().toLowerCase();
    return upcomingMeetups(w, now).filter((m) => !wort || [m.title, m.group, m.region, gast ? "" : m.place].some((t) => t.toLowerCase().includes(wort)));
  }, [q, w, now, gast]);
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
                AB.t(R + 52, y + 15, kuerzen(`${gast ? fmtDay(wann) : fmtWhen(wann)} · ${m.region}`, "klein", BR - 52), "klein", { fill: INK3 }) +
                (i < liste.length - 1 ? AB.haar(R + 52, y + 32, RE) : "")
              );
            })
            .join(""),
    [liste, leer, gast, blobs],
  );
  const fest = useSzene(
    () =>
      AB.t(M.B / 2, 54, "Treffen", "titel", { anchor: "middle" }) +
      (q.trim() === "" && !leer ? AB.t(R, 92, "DIE NÄCHSTEN TAGE", "rubrik", { fill: INK3 }) : "") +
      AB.flaeche(R, FY - 24, BR, 48, SOFT, { r: 24, amp: 0.5 }) +
      AB.ikon("lupe", R + 26, FY, 18, { c: INK2 }),
    [q.trim() === "", leer, FY],
  );

  return (
    <Blatt top={TOP} onClose={nav.close} label="Treffen suchen" mitTastatur>
      {(zu) => (
        <>
          <Szene html={fest} h={516} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: h }}>
              <Szene html={zeilen} h={h} />
              {liste.map((m, i) => (
                <Tipp key={m.id} x={R} y={i * 64} w={BR} h={64} label={`${m.title}, ${fmtDay(new Date(m.start))}, ${m.region}`} onTap={() => zu(() => nav.zeigeTreffen(m.id))} />
              ))}
            </div>
          </div>
          <Feld x={R + 46} y={FY - 24} w={BR - 62} wert={q} onWert={setQ} label="Was oder wo" leer="Was oder wo …" max={40} />
        </>
      )}
    </Blatt>
  );
}

// ====================== Anmelden ======================

const WEGE: { via: SignInWay; wort: string }[] = [
  { via: "apple", wort: "Weiter mit Apple" },
  { via: "google", wort: "Weiter mit Google" },
  { via: "email", wort: "Weiter mit E-Mail" },
];

/**
 * Das Blatt lässt sich nicht wegwischen (Entscheidung 15, Weg C).
 * Was nach dem Knopf kommt, ist im Heft nicht gezeichnet: Hier ist es ein Feld für den Namen.
 * Die Anmeldung ist gespielt, es gibt keinen Server und keinen fremden Dienst.
 */
export function Anmelden({ onFertig }: { onFertig: () => void }) {
  const app = useApp();
  const nav = useNav();
  const [weg, setWeg] = useState<SignInWay | null>(null);
  const [name, setNameWert] = useState("");
  const gut = name.trim().length >= 2;
  const y0 = [162, 231, 299];

  const html = useSzene(() => {
    const kopf = AB.t(R, 54, "ANMELDEN", "rubrik", { fill: INK3 });
    if (weg === null) {
      return (
        kopf +
        AB.t(R, 88, "Damit du mitkommen kannst.", "kopf") +
        AB.t(R, 116, "Mit einem Konto gibst du Herzen, schreibst", "text", { fill: INK2 }) +
        AB.t(R, 136, "und sagst bei einem Treffen zu.", "text", { fill: INK2 }) +
        AB.flaeche(R, y0[0], BR, 56, INK, { r: 28, amp: 0.5, seed: "g1" }) +
        AB.t(M.B / 2, y0[0] + 34, WEGE[0].wort, "titel", { fill: WHITE, anchor: "middle" }) +
        AB.rahmen(R + 1, y0[1], BR - 2, 54, { r: 27, amp: 0.5, w: M.strich.klein, seed: "g2" }) +
        AB.t(M.B / 2, y0[1] + 33, WEGE[1].wort, "titel", { anchor: "middle" }) +
        AB.rahmen(R + 1, y0[2], BR - 2, 54, { r: 27, amp: 0.5, w: M.strich.klein, seed: "g3" }) +
        AB.t(M.B / 2, y0[2] + 33, WEGE[2].wort, "titel", { anchor: "middle" })
      );
    }
    return (
      kopf +
      AB.t(RE, 56, "Zurück", "text", { stark: true, anchor: "end" }) +
      AB.t(R, 88, "Wie heisst du?", "kopf") +
      AB.t(R, 116, "Vorname und Name. Gezeigt wird «Vorname N.».", "text", { fill: INK2 }) +
      AB.flaeche(R, y0[0], BR, 56, SOFT, { r: 28, amp: 0.5, seed: "g4" }) +
      AB.flaeche(R, y0[1], BR, 56, gut ? INK : AB.GRAU, { r: 28, amp: 0.5, seed: "g1" }) +
      AB.t(M.B / 2, y0[1] + 34, "Weiter", "titel", { fill: WHITE, anchor: "middle" }) +
      AB.t(R, y0[2] + 22, "Im Prototyp ist die Anmeldung gespielt:", "klein", { fill: INK3 }) +
      AB.t(R, y0[2] + 40, "Es entsteht kein Konto, nichts wird verschickt.", "klein", { fill: INK3 })
    );
  }, [weg, gut]);

  return (
    <Blatt top={446} onClose={nav.close} fest label="Anmelden" mitTastatur grund={0.45}>
      {(zu) => {
        const fertig = () => {
          if (!gut || !weg) return;
          signIn(app, weg, name);
          zu(onFertig);
        };
        return (
          <>
            <Szene html={html} h={398} />
            {weg === null ? (
              WEGE.map((g, i) => <Tipp key={g.via} x={R} y={y0[i]} w={BR} h={56} label={g.wort} onTap={() => setWeg(g.via)} />)
            ) : (
              <>
                <Tipp x={RE - 72} y={22} w={80} label="Zurück" onTap={() => setWeg(null)} />
                <Feld x={R + 24} y={y0[0] + 4} w={BR - 48} wert={name} onWert={setNameWert} label="Vorname und Name" leer="Vorname Name" art="feld--titel" max={40} onFertig={fertig} fokus />
                <Tipp x={R} y={y0[1]} w={BR} h={56} label="Weiter" onTap={fertig} />
              </>
            )}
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
  const nav = useNav();
  const [name, setNameWert] = useState(s.me.name);
  const [stand, setStand] = useState("");
  const [sicher, setSicher] = useState(false);
  const reel = useRef<HTMLInputElement>(null);
  const foto = useRef<HTMLInputElement>(null);
  const ys = [164, 228, 292, 356];

  useEffect(() => {
    if (!sicher) return;
    const t = setTimeout(() => setSicher(false), 4000);
    return () => clearTimeout(t);
  }, [sicher]);

  const html = useSzene(() => {
    const zeile = (y: number, a: string, b: string, pfeil = true, strich = true) =>
      AB.t(R, y - 4, a, "titel") + AB.t(R, y + 15, b, "klein", { fill: INK3 }) + (pfeil ? AB.ikon("weiter", RE - 6, y, 12, { w: 1.8 }) : "") + (strich ? AB.haar(R, y + 32, RE) : "");
    return (
      AB.t(M.B / 2, 54, "Bearbeiten", "titel", { anchor: "middle" }) +
      AB.flaeche(R, 78, BR, 48, SOFT, { r: 24, amp: 0.5 }) +
      zeile(ys[0], "Reel zeigen", stand || "Fotos oder Videos wählen, höchstens acht.") +
      zeile(ys[1], "Bild oben ändern", "Das Foto über deiner Bergkette.") +
      zeile(ys[2], "Bildnachweise", "Woher die Fotos der Beispielwelt sind.") +
      zeile(ys[3], sicher ? "Wirklich abmelden?" : "Abmelden", sicher ? "Tippe noch einmal. Das lässt sich nicht zurückholen." : "Löscht alles Eigene auf diesem Gerät.", false, false)
    );
  }, [stand, sicher]);

  const reelGewaehlt = async (e: ChangeEvent<HTMLInputElement>, zu: (d?: () => void) => void) => {
    const files = [...(e.target.files ?? [])].slice(0, SLIDES_MAX);
    e.target.value = "";
    if (files.length === 0) return;
    setStand("Einen Moment …");
    const slides: Media[] = [];
    let fehler = "";
    for (const f of files) {
      const m = await aufnehmen(app, f);
      if (typeof m === "string") fehler = m;
      else slides.push(m);
    }
    if (slides.length === 0) return setStand(fehler || "Das hat nicht geklappt.");
    setStand("");
    zu(() => nav.bearbeite(slides));
  };
  const fotoGewaehlt = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const fertig = await prepareImage(file);
      await setPhoto(app, fertig.blob);
    } catch {
      setStand("Dieses Bild lässt sich nicht öffnen.");
    }
  };

  return (
    <Blatt top={328} onClose={nav.close} label="Bearbeiten" mitTastatur>
      {(zu) => (
        <>
          <Szene html={html} h={516} />
          <Feld x={R + 20} y={78} w={BR - 40} wert={name} onWert={setNameWert} label="Dein Name" leer="Vorname Name" max={40} onLos={() => setName(app, name)} onFertig={() => setName(app, name)} />
          <input ref={reel} className="datei" type="file" accept="image/*,video/*" multiple onChange={(e) => void reelGewaehlt(e, zu)} tabIndex={-1} aria-hidden="true" />
          <input ref={foto} className="datei" type="file" accept="image/*" onChange={(e) => void fotoGewaehlt(e)} tabIndex={-1} aria-hidden="true" />
          <Tipp x={R} y={ys[0] - 32} w={BR} h={64} label="Reel zeigen: Fotos oder Videos wählen" onTap={() => reel.current?.click()} />
          <Tipp x={R} y={ys[1] - 32} w={BR} h={64} label="Bild oben ändern" onTap={() => foto.current?.click()} />
          <Tipp x={R} y={ys[2] - 32} w={BR} h={64} label="Bildnachweise" onTap={() => zu(() => nav.open({ k: "nachweise" }))} />
          <Tipp
            x={R}
            y={ys[3] - 32}
            w={BR}
            h={64}
            label={sicher ? "Wirklich abmelden" : "Abmelden"}
            onTap={() => {
              if (!sicher) return setSicher(true);
              zu(() => {
                nav.go(0);
                void signOut(app);
              });
            }}
          />
        </>
      )}
    </Blatt>
  );
}

// ====================== Bildnachweise ======================

export function Nachweise() {
  const nav = useNav();
  const TOP = 120, LISTE = 74, LISTE_H = 844 - TOP - LISTE - 40, ZH = 84, KOPF = 56;
  const h = KOPF + CREDITS.length * ZH + 8;
  const zeilen = useSzene(
    () =>
      AB.t(R, 14, "Fotos und Videos der Beispielwelt: Wikimedia Commons.", "klein", { fill: INK2 }) +
      AB.t(R, 32, "Sie zeigen nicht die erfundenen Menschen.", "klein", { fill: INK2 }) +
      CREDITS.map((c, i) => {
        const y = KOPF + i * ZH + ZH / 2;
        return (
          AB.bild(`media/${c.poster ?? c.file}`, R, y - 24, 48, 48) +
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
