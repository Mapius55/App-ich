// Bilder und Videos für den Upload vorbereiten. Läuft nur im Browser.

export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
}

export interface VideoInfo {
  /** Länge in Sekunden; 0, wenn der Browser sie nicht verrät */
  duration: number;
  poster?: Blob;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Bild lässt sich nicht speichern"))), "image/jpeg", quality);
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Dieses Bild lässt sich nicht öffnen."));
    img.src = url;
  });
}

/**
 * Verkleinert ein Foto auf höchstens `maxSide` Pixel an der langen Seite und
 * speichert es als JPEG. Farben und Gesichter bleiben dabei, wie sie sind.
 */
export async function prepareImage(file: Blob, maxSide = 1440, quality = 0.85): Promise<PreparedImage> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Dieses Bild lässt sich nicht verarbeiten.");
    ctx.drawImage(img, 0, 0, width, height);
    return { blob: await canvasToBlob(canvas, quality), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Rechnet eine Farbstimmung in ein Foto. `faerben` bekommt die Bildpunkte (je vier Werte) und ändert sie. */
export async function recolorImage(file: Blob, faerben: (px: Uint8ClampedArray) => void, quality = 0.88): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Dieses Bild lässt sich nicht verarbeiten.");
    ctx.drawImage(img, 0, 0);
    const daten = ctx.getImageData(0, 0, canvas.width, canvas.height);
    faerben(daten.data);
    ctx.putImageData(daten, 0, 0);
    return await canvasToBlob(canvas, quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Liest Länge und ein Standbild aus einem Video. Gibt nie einen Fehler zurück. */
export function probeVideo(file: Blob, timeoutMs = 9000): Promise<VideoInfo> {
  const url = URL.createObjectURL(file);
  return ausVideo(url, timeoutMs, false).finally(() => URL.revokeObjectURL(url));
}

/** Ein Standbild aus einem Video im gemeinsamen Speicher: für Videos, die ohne Standbild hochgeladen wurden. */
export async function standbildAus(src: string): Promise<Blob | undefined> {
  return (await ausVideo(src, 15000, true)).poster;
}

// Ein iPhone-Video (.mov) zeigte nach dem Hochladen kein Standbild. Safari liefert ein Bild oft erst, wenn das
// Video einmal (stumm) gespielt hat; und nicht jedes Springen meldet sich zurück. Darum: kurz spielen, an
// eine frühe Stelle springen, und wenn das Springen schweigt, das Bild nehmen, das gerade da ist.
function ausVideo(url: string, timeoutMs: number, fremd: boolean): Promise<VideoInfo> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    let done = false;
    let duration = 0;
    let nachhut: ReturnType<typeof setTimeout> | undefined;

    const finish = (poster?: Blob) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(nachhut);
      video.removeAttribute("src");
      video.load();
      resolve({ duration, poster });
    };
    const timer = setTimeout(() => finish(), timeoutMs);
    let zeichnet = false;
    const zeichne = async () => {
      if (done || zeichnet) return;
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h || video.readyState < 2) return;
      zeichnet = true;
      try {
        const scale = Math.min(1, 720 / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return finish();
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(await canvasToBlob(canvas, 0.8));
      } catch {
        finish();
      }
    };

    if (fremd) video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.preload = "auto";
    video.onloadedmetadata = () => {
      duration = Number.isFinite(video.duration) ? video.duration : 0;
      const ziel = Math.min(0.3, duration > 0 ? duration / 2 : 0.3);
      const springe = () => {
        try {
          video.pause();
          video.currentTime = ziel;
        } catch {
          /* dann nimmt die Nachhut das erste Bild */
        }
        nachhut = setTimeout(() => void zeichne(), 1500);
      };
      const p = video.play();
      if (p && typeof p.then === "function") p.then(springe, springe);
      else springe();
    };
    video.onseeked = () => void zeichne();
    video.onerror = () => finish();
    video.src = url;
  });
}

export function isVideo(file: { type: string; name?: string }): boolean {
  if (file.type.startsWith("video/")) return true;
  return /\.(mp4|mov|m4v|webm)$/i.test(file.name ?? "");
}

export function isAudio(file: { type: string; name?: string }): boolean {
  if (file.type.startsWith("audio/")) return true;
  return /\.(mp3|m4a|aac|wav|ogg|oga|weba)$/i.test(file.name ?? "");
}

export function isImage(file: { type: string; name?: string }): boolean {
  if (file.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(file.name ?? "");
}
