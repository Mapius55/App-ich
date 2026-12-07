// Eine Story ansehen: ein Foto oder Video über den ganzen Bildschirm, 24 Stunden lang zu sehen.
// Oben die Striche (einer je Story dieses Menschen), wer es war und seit wann. Rechts tippen: weiter. Links: zurück.
// In der Mitte hält ein Tipp an (Regel 12). Im Heft ist dieser Bildschirm nicht gezeichnet; er nimmt dessen Bausteine.

import { useEffect, useMemo, useRef, useState } from "react";
import type { Id } from "../../domain/types";
import { ME } from "../../domain/types";
import { STORY_HOURS, firstUnseen, isUpcoming, shortName, storyRows } from "../../domain/rules";
import { HOUR, fmtAgo, fmtDay } from "../../domain/time";
import { deleteStory, seeStory } from "../../app/actions";
import { Heim, ORT, Szene, Tipp, Verweis, useApp, useAppState, useBlobs, useBuehne, useNav, useNow, useRuhig, useSzene, useWorld } from "../basis";
import { Bild, beschreibung } from "../bild";
import { Vorlagen } from "../teile";
import { ton, useLied, useTon } from "../ton";
import { liedZeile, spieltTon } from "../../data/musik";
import { AB, BR, M, R, RE, WHITE, breite, gesicht, kuerzen, tonOf } from "../z";

/** So lange steht ein Foto. Ein Video läuft so lange, wie es ist, höchstens aber so lange. */
const FOTO_SEK = 5, VIDEO_SEK = 15;
const STRICH_Y = 70, KOPF_Y = 104, LUECKE = 5;
const FORT = "story-fort";
/** Der Schalter für den Ton steht links neben dem Kreuz. */
const TON_X = RE - 58;

export function StoryAnsicht({ authorId, aktiv }: { authorId: Id; aktiv: boolean }) {
  const app = useApp();
  const s = useAppState();
  const w = useWorld();
  const nav = useNav();
  const now = useNow();
  const { H, dy } = useBuehne();
  const ruhig = useRuhig();
  const blobs = useBlobs();
  const ich = s.account ? ME : null;

  // Die Reihenfolge der Menschen steht beim Öffnen fest: zuerst der gewählte, dann die nach ihm.
  const [gesehenBeimStart] = useState(s.seenStories);
  const reihen = useMemo(() => {
    const alle = storyRows(w.stories, ich, gesehenBeimStart, now);
    const i = alle.findIndex((r) => r.authorId === authorId);
    return i < 0 ? [] : alle.slice(i);
  }, [w.stories, ich, gesehenBeimStart, now, authorId]);
  const [ort, setOrt] = useState<{ a: number; i: number }>(() => ({ a: 0, i: reihen[0] ? firstUnseen(reihen[0], s.seenStories) : 0 }));
  const [halt, setHalt] = useState(false);
  const [sicher, setSicher] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const striche = useRef<HTMLDivElement>(null);

  const reihe = reihen[Math.min(ort.a, reihen.length - 1)];
  const i = reihe ? Math.min(ort.i, reihe.stories.length - 1) : 0;
  const story = reihe?.stories[i];
  const n = reihe?.stories.length ?? 0;
  const autor = reihe ? w.users[reihe.authorId] : undefined;
  const eigen = reihe?.authorId === ME;
  const treffen = story?.meetupId ? w.meetups[story.meetupId] : undefined;
  const offen = treffen && isUpcoming(treffen, now) ? treffen : undefined;
  const sw = n > 0 ? (BR - (n - 1) * LUECKE) / n : BR;
  const steht = halt || sicher || !aktiv;
  const laut = useTon();
  const hatTon = !!story && (spieltTon(story.song) || story.media.kind === "video");
  const lied = story?.song ? kuerzen(liedZeile(story.song), "klein", 240) : "";
  /** Freie Musik und verlinkte Lieder führen zu ihrer Quelle */
  const liedZiel = story?.song?.link ?? story?.song?.quelle;
  // Tragen mehrere Stories dasselbe Lied, läuft es von einer zur nächsten weiter.
  useLied(tonOf(story?.song), !steht);

  const lage = useRef({ reihen, ort, steht, video, dauer: FOTO_SEK });
  lage.current = {
    reihen,
    ort: { a: Math.min(ort.a, Math.max(0, reihen.length - 1)), i },
    steht,
    video,
    dauer: story?.media.kind === "video" ? Math.min(VIDEO_SEK, video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : (story.media.duration ?? 8)) : FOTO_SEK,
  };

  const geh = useRef((d: 1 | -1) => {
    const { reihen: rr, ort: o } = lage.current;
    const r = rr[o.a];
    if (!r) return nav.pop();
    if (d > 0) {
      if (o.i < r.stories.length - 1) return setOrt({ a: o.a, i: o.i + 1 });
      if (o.a < rr.length - 1) return setOrt({ a: o.a + 1, i: firstUnseen(rr[o.a + 1], app.store.getState().seenStories) });
      return nav.pop();
    }
    if (o.i > 0) return setOrt({ a: o.a, i: o.i - 1 });
    if (o.a > 0) return setOrt({ a: o.a - 1, i: 0 });
    // Die erste Story beginnt von vorn.
    setOrt({ a: 0, i: 0 });
    setNeu((x) => x + 1);
  }).current;
  const [neu, setNeu] = useState(0);

  // Gibt es nichts mehr zu sehen (die letzte eigene Story ist entfernt), schliesst sich der Bildschirm.
  useEffect(() => {
    if (!story) nav.pop();
  }, [story, nav]);

  // Was im Bild steht, ist angesehen.
  const storyId = story?.id;
  useEffect(() => {
    if (aktiv && storyId) seeStory(app, storyId);
    setHalt(false);
    setSicher(false);
  }, [aktiv, storyId, app]);

  // Der Strich füllt sich, dann kommt die nächste Story. Mit «Bewegung reduzieren» steht er voll da.
  useEffect(() => {
    if (!aktiv || !storyId) return;
    const el = striche.current?.querySelector<SVGRectElement>(`#${FORT} rect`);
    let fort = 0, zuletzt = performance.now(), raf = 0;
    const schritt = (t: number) => {
      // Die erste Zeit des Bildtakts kann vor «jetzt» liegen: nie rückwärts zählen.
      const dt = Math.min(0.1, Math.max(0, (t - zuletzt) / 1000));
      zuletzt = t;
      if (!lage.current.steht) fort += dt / lage.current.dauer;
      if (fort >= 1) return geh(1);
      el?.setAttribute("width", ruhig ? "400" : Math.max(0, fort * (sw + 4)).toFixed(1));
      raf = requestAnimationFrame(schritt);
    };
    raf = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(raf);
  }, [aktiv, storyId, neu, ruhig, sw, geh]);

  // Pfeiltasten: zurück und weiter. Leertaste: anhalten.
  useEffect(() => {
    if (!aktiv) return;
    const on = (e: KeyboardEvent) => {
      if (document.querySelector('[aria-modal="true"]')) return;
      if (e.key === "ArrowRight") geh(1);
      else if (e.key === "ArrowLeft") geh(-1);
      else if (e.key === " ") setHalt((h) => !h);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [aktiv, geh]);

  const name = autor ? (eigen ? "Du" : shortName(autor.name)) : "";
  const wannText = story ? fmtAgo(new Date(story.at), now) : "";
  const wann = wannText === "jetzt" ? wannText : `vor ${wannText}`;
  const bleibt = story ? Math.max(1, Math.ceil(STORY_HOURS - (now.getTime() - new Date(story.at).getTime()) / HOUR)) : 0;

  const linien = useSzene(() => {
    let out = "";
    for (let k = 0; k < n; k++) {
      const x0 = R + k * (sw + LUECKE), x1 = x0 + sw;
      const voll = AB.strecke(x0, STRICH_Y, x1, STRICH_Y, { w: 2.6, c: WHITE, wackel: 0.2, seed: `st${k}` });
      out += AB.strecke(x0, STRICH_Y, x1, STRICH_Y, { w: 2.6, c: WHITE, wackel: 0.2, opacity: 0.38, seed: `st${k}` });
      if (k < i) out += voll;
      else if (k === i) out += `<clipPath id="${FORT}"><rect x="${x0 - 2}" y="${STRICH_Y - 8}" width="0" height="16"/></clipPath><g clip-path="url(#${FORT})">${voll}</g>`;
    }
    return out;
  }, [n, i, sw, storyId, neu]);

  const fest = useSzene(() => {
    if (!story) return "";
    const nx = R + 46;
    const unten = offen
      ? AB.schleier(628 + dy, 716 + dy, M.schleier, 0.82, H) +
        AB.ikon("berg", R + 12, M.hauptOhneY + dy, 22, { c: WHITE }) +
        AB.t(R + 36, M.hauptOhneY + dy - 3, kuerzen(offen.title, "titel", BR - 60), "titel", { fill: WHITE }) +
        AB.t(R + 36, M.hauptOhneY + dy + 16, `${fmtDay(new Date(offen.start))} · Treffen ansehen`, "klein", { fill: WHITE }) +
        AB.ikon("weiter", RE - 6, M.hauptOhneY + dy, 12, { c: WHITE, w: 1.8 })
      : eigen
        ? AB.schleier(628 + dy, 716 + dy, M.schleier, 0.82, H) +
          AB.t(R, M.hauptOhneY + dy + 5, sicher ? "Das lässt sich nicht zurückholen." : `Noch ${bleibt} Std zu sehen.`, "klein", { fill: WHITE }) +
          AB.t(RE, M.hauptOhneY + dy + 6, sicher ? "Wirklich entfernen" : "Entfernen", "text", { stark: true, anchor: "end", fill: WHITE })
        : "";
    // Text endet vor dem ersten Zeichen rechts (Ton oder Schliessen).
    const rechts = (hatTon ? TON_X : RE - 12) - 24;
    return (
      AB.dach({ voll: 124, aus: 232 }) +
      gesicht(autor, R + 18, KOPF_Y, { r: 18 }) +
      // Mit einem Lied steht es unter dem Namen.
      AB.t(nx, KOPF_Y + (lied ? -3 : 6), kuerzen(name, "titel", rechts - nx), "titel", { fill: WHITE }) +
      AB.t(nx + breite(name, "titel") + 10, KOPF_Y + (lied ? -3 : 6), kuerzen(halt ? `${wann} · angehalten` : wann, "klein", Math.max(0, rechts - nx - breite(name, "titel") - 10)), "klein", { fill: WHITE }) +
      (lied ? AB.t(nx, KOPF_Y + 15, kuerzen(`Lied: ${lied}`, "klein", rechts - nx), "klein", { fill: WHITE }) : "") +
      (hatTon ? AB.ikon(laut ? "ton" : "stumm", TON_X, KOPF_Y, M.zeichen.mittel, { c: WHITE, rand: true }) : "") +
      AB.ikon("zu", RE - 12, KOPF_Y, M.zeichen.mittel, { c: WHITE, rand: true }) +
      unten
    );
  }, [story, autor, name, wann, halt, offen, eigen, sicher, bleibt, H, dy, blobs, hatTon, laut, lied]);

  if (!story || !reihe) return <div className="ansicht ansicht--nacht" />;
  const zumMenschen = () => (eigen ? nav.go(ORT.ich) : nav.replace({ k: "profil", userId: reihe.authorId }));
  const mitteY = 148, mitteH = H - mitteY - 150;
  return (
    <div className="ansicht ansicht--nacht">
      <h1 className="vorlesen">{`Spur von ${name}, ${wann}. ${i + 1} von ${n}. ${beschreibung(story.media)}`}</h1>
      <Bild key={story.id + neu} m={story.media} spielt={!steht} ton={!spieltTon(story.song)} onVideo={setVideo} />
      <Vorlagen key={`v${story.id}${neu}`} parts={story.parts ?? LEER} aktiv={aktiv} video={story.media.kind === "video" ? video : undefined} />
      <Szene html={fest} h={H} />
      <div ref={striche}>
        <Szene html={linien} h={96} />
      </div>

      <Tipp x={0} y={mitteY} w={110} h={mitteH} label="Vorherige Spur" onTap={() => geh(-1)} className="tipp--durch" />
      <Tipp x={110} y={mitteY} w={170} h={mitteH} label={halt ? "Weiterlaufen lassen" : "Anhalten"} an={halt} onTap={() => setHalt((x) => !x)} className="tipp--durch" />
      <Tipp x={280} y={mitteY} w={110} h={mitteH} label="Nächste Spur" onTap={() => geh(1)} className="tipp--durch" />
      <Tipp x={R - 8} y={KOPF_Y - 28} w={Math.min(250, 62 + breite(name, "titel"))} label={eigen ? "Zu deinem Steckbrief" : `Steckbrief von ${name}`} onTap={zumMenschen} />
      {hatTon && <Tipp cx={TON_X} cy={KOPF_Y} w={44} label={`${story.song ? `Lied: ${story.song.title}. ` : ""}${laut ? "Ton ausschalten" : "Ton einschalten"}`} an={laut} onTap={() => ton.setze(!laut)} />}
      {liedZiel && lied && <Verweis x={R + 40} y={KOPF_Y + 4} w={Math.min(breite(`Lied: ${lied}`, "klein"), (hatTon ? TON_X : RE - 12) - 24 - R - 46) + 12} h={34} href={liedZiel} label={`Lied: ${story?.song ? liedZeile(story.song) : ""}. Bei der Quelle öffnen`} />}
      <Tipp cx={RE - 12} cy={KOPF_Y} w={48} label="Schliessen" onTap={() => nav.pop()} />
      {offen && <Tipp x={R - 8} y={M.hauptOhneY + dy - 30} w={BR + 16} h={60} label={`${offen.title}, ${fmtDay(new Date(offen.start))}. Treffen ansehen`} onTap={() => nav.zeigeTreffen(offen.id)} />}
      {!offen && eigen && (
        <Tipp
          x={RE - 190}
          y={M.hauptOhneY + dy - 28}
          w={198}
          label={sicher ? "Wirklich entfernen: Das lässt sich nicht zurückholen" : "Spur entfernen"}
          onTap={() => {
            if (!sicher) return setSicher(true);
            deleteStory(app, story.id);
          }}
        />
      )}
      <Heim hell />
    </div>
  );
}

const LEER: never[] = [];
