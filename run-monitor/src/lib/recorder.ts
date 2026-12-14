// Camera and recording. The browser films through MediaRecorder; marks are
// timed against the moment the recorder really started, so they point into the film.

import { AUDIO_BITS_PER_SECOND, VIDEO_BITS_PER_SECOND } from "./config";

// MP4 first: it is the one format that plays on every phone, iPhones included.
const CANDIDATES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

export function pickMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  return CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

export const canRecord = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

export interface Camera {
  stream: MediaStream;
  /** false when the microphone was refused and the film has no sound */
  sound: boolean;
  /** zoom range of the lens, when the phone lets the browser use it */
  zoom: { min: number; max: number; step: number; value: number } | null;
  setZoom(value: number): void;
  close(): void;
}

type ZoomCapabilities = MediaTrackCapabilities & { zoom?: { min: number; max: number; step: number } };
type ZoomSettings = MediaTrackSettings & { zoom?: number };

export async function openCamera(wantSound = true): Promise<Camera> {
  const video: MediaTrackConstraints = {
    facingMode: { ideal: "environment" },
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30 },
  };
  let stream: MediaStream;
  let sound = wantSound;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video, audio: wantSound });
  } catch (e) {
    // the camera alone is enough: try again without the microphone
    if (!wantSound) throw e;
    stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
    sound = false;
  }
  const track = stream.getVideoTracks()[0];
  const caps = (track.getCapabilities?.() ?? {}) as ZoomCapabilities;
  const settings = track.getSettings() as ZoomSettings;
  const zoom =
    caps.zoom && caps.zoom.max > caps.zoom.min
      ? { min: caps.zoom.min, max: caps.zoom.max, step: caps.zoom.step || 0.1, value: settings.zoom ?? caps.zoom.min }
      : null;
  return {
    stream,
    sound,
    zoom,
    setZoom(value) {
      void track.applyConstraints({ advanced: [{ zoom: value } as MediaTrackConstraintSet] }).catch(() => undefined);
    },
    close() {
      for (const t of stream.getTracks()) t.stop();
    },
  };
}

export interface Take {
  blob: Blob;
  mime: string;
  durationMs: number;
}

export interface Recording {
  /** milliseconds since the recording began; the clock every mark is read from */
  now(): number;
  stop(): Promise<Take>;
  /** throw the recording away */
  cancel(): void;
}

export function startRecording(stream: MediaStream): Promise<Recording> {
  return new Promise((resolve, reject) => {
    const mime = pickMime();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, {
        ...(mime ? { mimeType: mime } : {}),
        videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
        audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      });
    } catch (e) {
      reject(e);
      return;
    }
    const chunks: Blob[] = [];
    let t0 = 0;
    let stoppedAt = 0;
    let done: ((t: Take) => void) | null = null;
    let failed: ((e: unknown) => void) | null = null;
    let cancelled = false;

    rec.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    rec.onerror = (e) => {
      const err = (e as unknown as { error?: unknown }).error ?? new Error("Aufnahme fehlgeschlagen");
      if (failed) failed(err);
      else reject(err);
    };
    rec.onstop = () => {
      if (cancelled) return;
      const type = (rec.mimeType || mime || "video/mp4").split(";")[0];
      done?.({ blob: new Blob(chunks, { type }), mime: type, durationMs: Math.max(0, stoppedAt - t0) });
    };
    rec.onstart = () => {
      t0 = performance.now();
      resolve({
        now: () => performance.now() - t0,
        stop: () =>
          new Promise<Take>((res, rej) => {
            done = res;
            failed = rej;
            stoppedAt = performance.now();
            if (rec.state !== "inactive") rec.stop();
          }),
        cancel: () => {
          cancelled = true;
          if (rec.state !== "inactive") rec.stop();
        },
      });
    };
    // a slice every second: if the app is closed mid-film, less is lost in memory limits
    rec.start(1000);
  });
}

/** A small still from the running camera, for the list of runs. */
export function snapshot(video: HTMLVideoElement, width = 320): string | null {
  if (!video.videoWidth) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((width * video.videoHeight) / video.videoWidth);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  try {
    return canvas.toDataURL("image/jpeg", 0.6);
  } catch {
    return null;
  }
}

/** Length and a still of a film that was not recorded here (picked from the phone's library). */
export function probeVideo(blob: Blob): Promise<{ durationMs: number; thumb: string | null }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    const finish = (ok: boolean) => {
      const durationMs = Number.isFinite(v.duration) ? Math.round(v.duration * 1000) : 0;
      const thumb = ok ? snapshot(v) : null;
      URL.revokeObjectURL(url);
      v.removeAttribute("src");
      resolve({ durationMs, thumb });
    };
    const timer = setTimeout(() => finish(false), 8000);
    v.onerror = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      reject(new Error("Dieses Video lässt sich nicht lesen."));
    };
    v.onloadedmetadata = () => {
      // a frame a little way in: the very first one is often black
      v.currentTime = Math.min(1, (v.duration || 2) / 2);
    };
    v.onseeked = () => {
      clearTimeout(timer);
      finish(true);
    };
    v.src = url;
  });
}

/** Keeps the screen on while filming. Returns a function that lets it sleep again. */
export function keepAwake(): () => void {
  type Sentinel = { release(): Promise<void> };
  const nav = navigator as Navigator & { wakeLock?: { request(type: "screen"): Promise<Sentinel> } };
  let lock: Sentinel | null = null;
  let over = false;
  const take = () => {
    if (over || !nav.wakeLock || document.visibilityState !== "visible") return;
    nav.wakeLock.request("screen").then(
      (l) => {
        if (over) void l.release();
        else lock = l;
      },
      () => undefined,
    );
  };
  // the lock is dropped whenever the page is hidden; take it again on return
  document.addEventListener("visibilitychange", take);
  take();
  return () => {
    over = true;
    document.removeEventListener("visibilitychange", take);
    void lock?.release().catch(() => undefined);
  };
}
