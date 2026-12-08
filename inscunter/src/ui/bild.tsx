// Fotos und Videos zeigen, und Dateien vom Gerät dafür vorbereiten.

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import type { Media } from "../domain/types";
import type { AppContext } from "../app/actions";
import { storeBlob } from "../app/actions";
import { SLIDES_MAX } from "../domain/rules";
import { CREDITS } from "../data/seed";
import { applyLook, lookCss } from "../domain/looks";
import { isImage, isVideo, prepareImage, probeVideo, recolorImage } from "../infra/media";
import { useApp, useBlobs } from "./basis";
import { ton as schalter, useTon } from "./ton";
import { RED, rememberBlob, srcOf, stillOf } from "./z";

const GESEHEN = new Map(CREDITS.map((c) => [c.id, c.seen]));

/** Was auf einem Bild zu sehen ist, für alle, die es sich vorlesen lassen. */
export const beschreibung = (m: Media | undefined): string => (m?.credit ? (GESEHEN.get(m.credit) ?? "") : m?.kind === "video" ? "Video" : "Foto");

/**
 * Ein Foto oder Video über die ganze Fläche. Ein Video läuft nur, solange `spielt` gilt.
 * Mit `ton` ist es zu hören, wenn der Ton der App an ist; liegt ein Lied darüber, bleibt es stumm.
 */
export function Bild({ m, spielt, onVideo, ton, look }: { m: Media; spielt?: boolean; onVideo?: (v: HTMLVideoElement | null) => void; ton?: boolean; look?: string }) {
  useBlobs();
  const laut = useTon() && !!ton;
  const ref = useRef<HTMLVideoElement | null>(null);
  // Derselbe Rückruf bei jedem Zeichnen: Sonst meldet React das Video jedes Mal ab und wieder an.
  const melde = useRef(onVideo);
  melde.current = onVideo;
  const setze = useCallback((v: HTMLVideoElement | null) => {
    ref.current = v;
    melde.current?.(v);
  }, []);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = !laut;
    if (!spielt) return v.pause();
    const ab = ton ? schalter.video(v) : undefined;
    void v.play().catch((e: unknown) => {
      if (v.muted) return;
      // Ohne Tipp kein Ton: Das Bild läuft stumm weiter, der Schalter zeigt «aus».
      v.muted = true;
      schalter.abgelehnt(e);
      void v.play().catch(() => undefined);
    });
    return ab;
  }, [spielt, laut, ton]);
  const farbe = lookCss(look ?? m.look);
  if (m.kind === "video") {
    return (
      <video
        ref={setze}
        className="voll"
        style={farbe ? { filter: farbe } : undefined}
        src={srcOf(m) || undefined}
        poster={stillOf(m) || undefined}
        muted={!laut}
        loop
        playsInline
        preload="metadata"
        aria-label={beschreibung(m)}
      />
    );
  }
  const src = srcOf(m);
  // Einem gezeigten Foto ist die Farbstimmung eingerechnet; `look` gibt es nur beim Bearbeiten als Vorschau.
  return src ? <img className="voll" style={look ? { filter: lookCss(look) } : undefined} src={src} alt={beschreibung(m)} draggable={false} /> : null;
}

/**
 * Rechnet eine Farbstimmung ein: einem Foto ganz. Ein Video trägt sie als Angabe und zeigt sie beim Abspielen;
 * nur sein Standbild wird umgerechnet, damit es in Listen gleich aussieht.
 */
export async function faerben(app: AppContext, m: Media, look: string): Promise<Media> {
  const rechnen = async (blobId: string | undefined, src: string): Promise<string> => {
    const roh = (blobId ? await app.persistence.getBlob(blobId) : undefined) ?? (await (await fetch(src)).blob());
    const neu = await recolorImage(roh, (px) => applyLook(px, look));
    const id = await storeBlob(app, neu);
    rememberBlob(id, neu);
    return id;
  };
  if (m.kind === "video") {
    const still = stillOf(m);
    if (!still) return { ...m, look };
    const { poster: _a, posterPath: _b, ...rest } = m;
    return { ...rest, look, posterBlob: await rechnen(m.posterBlob, still) };
  }
  return { kind: "photo", blob: await rechnen(m.blob, srcOf(m)) };
}

/** Auf dem Gerät gehen 80 MB. Der gemeinsame Speicher nimmt Dateien bis 50 MB. */
const MAX_VIDEO_MB = { geraet: 80, server: 50 };

/** Macht aus einer Datei vom Gerät ein Bild oder Video der App. Gibt einen Satz zurück, wenn es nicht geht. */
export async function aufnehmen(app: AppContext, file: File): Promise<Media | string> {
  try {
    if (isVideo(file)) {
      const mb = app.remote ? MAX_VIDEO_MB.server : MAX_VIDEO_MB.geraet;
      if (file.size > mb * 1024 * 1024) return `Dieses Video ist zu gross. Bis ${mb} MB geht es.`;
      const info = await probeVideo(file);
      const blob = await storeBlob(app, file);
      rememberBlob(blob, file);
      let posterBlob: string | undefined;
      if (info.poster) {
        posterBlob = await storeBlob(app, info.poster);
        rememberBlob(posterBlob, info.poster);
      }
      return { kind: "video", blob, posterBlob, duration: info.duration || undefined };
    }
    if (isImage(file)) {
      const fertig = await prepareImage(file);
      const blob = await storeBlob(app, fertig.blob);
      rememberBlob(blob, fertig.blob);
      return { kind: "photo", blob };
    }
    return "Diese Datei ist weder Foto noch Video.";
  } catch (e) {
    return e instanceof Error ? e.message : "Diese Datei lässt sich nicht öffnen.";
  }
}

/**
 * Fotos und Videos vom Gerät wählen: ein unsichtbares Feld, eine Funktion, die es öffnet,
 * und ein Satz, wenn etwas nicht geht. `nurBild` nimmt genau ein Foto.
 */
/** Der Satz, solange eine Datei vorbereitet wird. Wer ihn zeigt, setzt die Ladeanzeige davor. */
export const MOMENT = "Einen Moment …";

/** Ein Stand als Zeile (HTML): Während es läuft, steigt davor der Punkt an der kleinen Bergkante (wie z.ts: wartet). */
export function StandZeile({ text }: { text: string }): ReactNode {
  if (text !== MOMENT) return text;
  return (
    <>
      <svg className="wartet-zeile" width="30" height="16" viewBox="-3 -15 30 17" aria-hidden="true">
        <path d="M0 0L13 -12L26 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity=".6" />
        <circle className="wartet" cx="-0.4" cy="-5.6" r="3.4" fill={RED} />
      </svg>
      {text}
    </>
  );
}

export function useAuswahl(fertig: (slides: Media[]) => void, nurBild = false): { feld: ReactNode; oeffne: () => void; stand: string } {
  const app = useApp();
  const ref = useRef<HTMLInputElement>(null);
  const [stand, setStand] = useState("");
  const melde = useRef(fertig);
  melde.current = fertig;
  const gewaehlt = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, nurBild ? 1 : SLIDES_MAX);
    e.target.value = "";
    if (files.length === 0) return;
    setStand(MOMENT);
    const slides: Media[] = [];
    let fehler = "";
    for (const f of files) {
      const m = nurBild && !isImage(f) ? "Diese Datei ist kein Foto." : await aufnehmen(app, f);
      if (typeof m === "string") fehler = m;
      else slides.push(m);
    }
    if (slides.length === 0) return setStand(fehler || "Das hat nicht geklappt.");
    setStand("");
    // Ging ein Teil nicht, sagt es die App, statt die Datei stumm wegzulassen.
    if (fehler) app.notice.say(`Nicht alles kam mit. ${fehler}`);
    melde.current(slides);
  };
  // Ein Satz, warum es nicht ging, bleibt ein paar Sekunden stehen und geht dann von selbst.
  useEffect(() => {
    if (!stand || stand === MOMENT) return;
    const t = setTimeout(() => setStand(""), 8000);
    return () => clearTimeout(t);
  }, [stand]);
  const feld = <input ref={ref} className="datei" type="file" accept={nurBild ? "image/*" : "image/*,video/*"} multiple={!nurBild} onChange={(e) => void gewaehlt(e)} tabIndex={-1} aria-hidden="true" />;
  return { feld, oeffne: () => ref.current?.click(), stand };
}
