// Handing a film to the phone: the share sheet where there is one ("Video sichern"
// on the iPhone), a plain download everywhere else.

import { videoExtension } from "./cloud";
import type { Run } from "./types";

export function fileNameFor(run: Pick<Run, "athlete" | "recordedAt" | "mime">): string {
  const d = new Date(run.recordedAt);
  const p = (n: number) => String(n).padStart(2, "0");
  const when = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
  const who = run.athlete
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `Lauf_${who ? `${who}_` : ""}${when}.${videoExtension(run.mime)}`;
}

/** Returns false when the person closed the share sheet without choosing. */
export async function handOver(blob: Blob, name: string): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type || "video/mp4" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return false;
      // some browsers announce sharing and then refuse the file: fall through to the download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
