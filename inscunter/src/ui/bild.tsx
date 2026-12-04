// Fotos und Videos zeigen, und Dateien vom Gerät dafür vorbereiten.

import { useCallback, useEffect, useRef } from "react";
import type { Media } from "../domain/types";
import type { AppContext } from "../app/actions";
import { storeBlob } from "../app/actions";
import { CREDITS } from "../data/seed";
import { isImage, isVideo, prepareImage, probeVideo } from "../infra/media";
import { useBlobs } from "./basis";
import { rememberBlob, srcOf, stillOf } from "./z";

const GESEHEN = new Map(CREDITS.map((c) => [c.id, c.seen]));

/** Was auf einem Bild zu sehen ist, für alle, die es sich vorlesen lassen. */
export const beschreibung = (m: Media | undefined): string => (m?.credit ? (GESEHEN.get(m.credit) ?? "") : m?.kind === "video" ? "Video" : "Foto");

/** Ein Foto oder Video über die ganze Fläche. Ein Video läuft nur, solange `spielt` gilt, und immer ohne Ton. */
export function Bild({ m, spielt, onVideo }: { m: Media; spielt?: boolean; onVideo?: (v: HTMLVideoElement | null) => void }) {
  useBlobs();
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
    if (spielt) void v.play().catch(() => undefined);
    else v.pause();
  }, [spielt]);
  if (m.kind === "video") {
    return (
      <video
        ref={setze}
        className="voll"
        src={srcOf(m) || undefined}
        poster={stillOf(m) || undefined}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={beschreibung(m)}
      />
    );
  }
  const src = srcOf(m);
  return src ? <img className="voll" src={src} alt={beschreibung(m)} draggable={false} /> : null;
}

const MAX_VIDEO = 80 * 1024 * 1024;

/** Macht aus einer Datei vom Gerät ein Bild oder Video der App. Gibt einen Satz zurück, wenn es nicht geht. */
export async function aufnehmen(app: AppContext, file: File): Promise<Media | string> {
  try {
    if (isVideo(file)) {
      if (file.size > MAX_VIDEO) return "Dieses Video ist zu gross. Bis 80 MB geht es.";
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
