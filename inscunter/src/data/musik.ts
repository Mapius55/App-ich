// Mehr Lieder als die sechs eigenen:
// 1. Freie Musik, gesucht über Openverse (Creative Commons, nur Lizenzen, die Bild und Ton zusammen erlauben).
//    Gespielt wird die Datei der Quelle; Name, Urheber und Lizenz reisen mit dem Lied.
// 2. Ein Link zu Spotify oder SoundCloud. Diese Dienste erlauben nicht, ihre Lieder unter Bilder zu legen.
//    Darum zeigt die App nur den Namen; ein Tipp öffnet das Lied beim Dienst.

import type { Song } from "../domain/types";

/** Woher eine Tondatei kommen darf. Alles andere spielt die App nicht. */
const TON_HOST = /^https:\/\/(prod-1\.storage\.jamendo\.com|ccmixter\.org|upload\.wikimedia\.org|cdn\.freesound\.org)\/[^\s"'<>]{1,200}$/;
/** Wo die Quelle steht, damit der Nachweis erreichbar bleibt */
const QUELLE_HOST = /^https:\/\/(www\.jamendo\.com|jamendo\.com|ccmixter\.org|commons\.wikimedia\.org|freesound\.org)\/[^\s"'<>]{1,200}$/;
const SPOTIFY = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(track|album|playlist)\/([A-Za-z0-9]{10,40})/;
const SOUNDCLOUD = /^https:\/\/(?:www\.|m\.)?soundcloud\.com\/([A-Za-z0-9_-]{1,60})\/([A-Za-z0-9_-]{1,120})(?:\/([A-Za-z0-9_-]{1,120}))?/;
/** Nur diese Lizenzen: Bild und Ton zusammen sind erlaubt, auch wenn die App einmal Geld kostet. */
export const LIZENZEN = ["cc0", "pdm", "by", "by-sa"] as const;
const LIZENZ_NAME: Record<string, string> = { cc0: "CC0", pdm: "gemeinfrei", by: "CC BY", "by-sa": "CC BY-SA" };

export const istTonUrl = (u: unknown): u is string => typeof u === "string" && TON_HOST.test(u);
export const istQuelle = (u: unknown): u is string => typeof u === "string" && QUELLE_HOST.test(u);
export const lizenzName = (l: string | undefined): string => (l ? (LIZENZ_NAME[l.split(" ")[0]] ?? "") : "");

/** Ein Link zu einem Lied bei Spotify oder SoundCloud, sauber gemacht. Sonst nichts. */
export function liedLink(text: string): { link: string; dienst: "spotify" | "soundcloud" } | null {
  const t = text.trim();
  const s = SPOTIFY.exec(t);
  if (s) return { link: `https://open.spotify.com/${s[1]}/${s[2]}`, dienst: "spotify" };
  const c = SOUNDCLOUD.exec(t);
  if (c && !["discover", "search", "you", "stream", "upload", "pages", "terms-of-use"].includes(c[1])) {
    return { link: `https://soundcloud.com/${c[1]}/${c[2]}${c[3] ? `/${c[3]}` : ""}`, dienst: "soundcloud" };
  }
  return null;
}
export const istLiedLink = (u: unknown): u is string => typeof u === "string" && liedLink(u)?.link === u;
export const DIENST_NAME = { spotify: "Spotify", soundcloud: "SoundCloud" } as const;

const titelKurz = (t: string, max = 40) => t.replace(/\s+/g, " ").trim().slice(0, max);

/** Den Namen eines verlinkten Liedes holen. Klappt es nicht, steht der Dienst da. */
export async function liedVonLink(text: string, f: typeof fetch = fetch): Promise<Song | null> {
  const l = liedLink(text);
  if (!l) return null;
  const api = l.dienst === "spotify" ? `https://open.spotify.com/oembed?url=${encodeURIComponent(l.link)}` : `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(l.link)}`;
  let title = "";
  try {
    const r = await f(api);
    if (r.ok) {
      const j = (await r.json()) as { title?: unknown; author_name?: unknown };
      title = typeof j.title === "string" ? j.title : "";
    }
  } catch {
    // Ohne Netz bleibt der Name des Dienstes.
  }
  return { link: l.link, dienst: l.dienst, title: titelKurz(title) || `Lied auf ${DIENST_NAME[l.dienst]}` };
}

/** Häufige Wörter auf Deutsch, damit die Suche (meist englisch verschlagwortet) etwas findet. */
const WOERTER: Record<string, string> = {
  ruhig: "calm", entspannt: "relax", chillig: "chill", fröhlich: "happy", froh: "happy", traurig: "sad", gitarre: "guitar", klavier: "piano",
  sommer: "summer", winter: "winter", regen: "rain", berg: "mountain", berge: "mountain", nacht: "night", morgen: "morning", liebe: "love",
  tanz: "dance", tanzen: "dance", schnell: "fast", langsam: "slow", elektronisch: "electronic", trommel: "drums", schlagzeug: "drums",
  geige: "violin", stimme: "vocal", gesang: "vocal", sonne: "sun", meer: "sea", see: "lake", wald: "forest", reise: "travel", fest: "party",
  feier: "party", warm: "warm", kalt: "cold", episch: "epic", akustisch: "acoustic", ohne: "instrumental", jazz: "jazz", rock: "rock",
};
export function suchWorte(q: string): string {
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => WOERTER[w] ?? w)
    .join(" ");
}

export interface Fund {
  song: Song;
  /** Länge in Sekunden */
  sek: number;
}

/** Ein Treffer von Openverse, geprüft. Was nicht passt, fällt weg. */
export function fundAus(r: unknown): Fund | null {
  const o = r as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return null;
  const lizenz = typeof o.license === "string" ? o.license : "";
  if (!(LIZENZEN as readonly string[]).includes(lizenz)) return null;
  if (!istTonUrl(o.url)) return null;
  const quelle = istQuelle(o.foreign_landing_url) ? o.foreign_landing_url : undefined;
  const title = titelKurz(typeof o.title === "string" ? o.title : "");
  const von = titelKurz(typeof o.creator === "string" ? o.creator : "", 40);
  if (!title) return null;
  const version = typeof o.license_version === "string" && /^[0-9.]{1,4}$/.test(o.license_version) ? ` ${o.license_version}` : "";
  const sek = typeof o.duration === "number" && o.duration > 0 ? Math.round(o.duration / 1000) : 0;
  return { song: { url: o.url, title, von: von || "unbekannt", lizenz: `${lizenz}${version}`, quelle }, sek };
}

const merker = new Map<string, { funde: Fund[]; mehr: boolean }>();

/** Freie Musik suchen. Seite 1, 2, … Wirft bei Netzfehlern. */
export async function sucheMusik(q: string, seite = 1, f: typeof fetch = fetch): Promise<{ funde: Fund[]; mehr: boolean }> {
  const worte = suchWorte(q);
  if (!worte) return { funde: [], mehr: false };
  const key = `${worte}|${seite}`;
  const alt = merker.get(key);
  if (alt) return alt;
  const p = new URLSearchParams({
    q: worte,
    license: LIZENZEN.join(","),
    category: "music",
    source: "jamendo,ccmixter,wikimedia_audio",
    page_size: "20",
    page: String(seite),
    mature: "false",
  });
  const r = await f(`https://api.openverse.org/v1/audio/?${p}`);
  if (!r.ok) throw new Error(r.status === 429 ? "zu viele" : "netz");
  const j = (await r.json()) as { results?: unknown[]; page_count?: number };
  const funde = (j.results ?? []).map(fundAus).filter((x): x is Fund => !!x);
  const out = { funde, mehr: (j.page_count ?? 0) > seite };
  merker.set(key, out);
  return out;
}

/** Was unter einem Lied steht: «Titel · Urheber» oder «Titel · Spotify». */
export function liedZeile(s: Song): string {
  if (s.link && s.dienst) return `${s.title} · ${DIENST_NAME[s.dienst]}`;
  if (s.url) return `${s.title} · ${s.von ?? ""} · ${lizenzName(s.lizenz)}`;
  return s.title;
}

/** Hat das Lied einen Ton, den die App spielt? Ein Link hat keinen. */
export const spieltTon = (s: Song | undefined): boolean => !!s && !s.link;
