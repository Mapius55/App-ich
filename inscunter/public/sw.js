// Damit inscunter wie eine App startet, auch ohne Netz: Die Hülle (Seite, Skript, Schrift) und gesehene Bilder bleiben auf dem Gerät.
// Was vom Server kommt (Konto, Welt, Hochgeladenes), geht immer über das Netz und wird hier nicht angefasst.
// Videos und Lieder auch nicht: Sie werden in Stücken geladen.

const VERSION = "1";
const HUELLE = `inscunter-huelle-${VERSION}`, BILDER = `inscunter-bilder-${VERSION}`;
const KERN = ["./", "app.js", "style.css", "manifest.webmanifest", "icon-192.png"];
const BILDER_MAX = 260;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(HUELLE)
      .then((c) => c.addAll(KERN))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((namen) => Promise.all(namen.filter((n) => n.startsWith("inscunter-") && n !== HUELLE && n !== BILDER).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const brauchbar = (res) => res && (res.ok || res.type === "opaque");

/** Erst das Gerät, sonst das Netz: für Bilder und Schrift, die sich unter ihrem Namen nicht ändern. */
async function vomGeraet(req) {
  const cache = await caches.open(BILDER);
  const da = await cache.match(req);
  if (da) return da;
  const res = await fetch(req);
  if (brauchbar(res)) {
    await cache.put(req, res.clone());
    void stutzen(cache);
  }
  return res;
}

/** Erst das Netz, damit eine neue Fassung ankommt; ohne Netz die letzte, die da ist. */
async function vomNetz(req, seite) {
  const cache = await caches.open(HUELLE);
  try {
    const res = await fetch(req);
    if (brauchbar(res)) await cache.put(seite ? "./" : req, res.clone());
    return res;
  } catch (fehler) {
    const da = (await cache.match(req, { ignoreSearch: true })) ?? (seite ? await cache.match("./") : undefined);
    if (da) return da;
    throw fehler;
  }
}

async function stutzen(cache) {
  const alle = await cache.keys();
  for (const alt of alle.slice(0, Math.max(0, alle.length - BILDER_MAX))) await cache.delete(alt);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const u = new URL(req.url);
  const eigen = u.origin === self.location.origin;
  const schrift = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (!eigen && !schrift) return;
  if (/\.(mp4|webm|mov|mp3|m4a)$/i.test(u.pathname)) return;
  if (schrift || /\/media\//.test(u.pathname) || /\.(png|jpe?g|webp|woff2?)$/i.test(u.pathname)) e.respondWith(vomGeraet(req));
  else e.respondWith(vomNetz(req, req.mode === "navigate"));
});
