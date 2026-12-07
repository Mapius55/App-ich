import { chatOf } from "./app/chat";
import "./ui/styles/app.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createContext, openRemoteSession, openSession, sessionEnded, type AppContext } from "./app/actions";
import { createStore } from "./app/store";
import { openCache, refresh } from "./app/sync";
import { buildSeed } from "./data/seed";
import { createHasher } from "./infra/passwort";
import { openPersistence, withBlobCache } from "./infra/persistence";
import { createRemote } from "./infra/supabase";
import { createRufe } from "./infra/rufe";
import { App } from "./ui/App";
import { AppProvider } from "./ui/basis";
import { rememberPath, setBlobLoader, setMediaUrl, setStandbildMacher } from "./ui/z";
import { standbildAus } from "./infra/media";

/** Die Zeichnungen messen ihre Schrift: Darum wartet der erste Bildschirm kurz auf die beiden Schriften. */
async function schriften(): Promise<void> {
  if (!("fonts" in document)) return;
  const laden = Promise.all([document.fonts.load("400 15px Inter"), document.fonts.load("650 15px Inter"), document.fonts.load("23px 'Nothing You Could Do'")]);
  await Promise.race([laden, new Promise((r) => setTimeout(r, 1500))]).catch(() => undefined);
}

const warte = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const clock = () => new Date();

/** Google oder Apple führen mit Angaben in der Adresse zurück. Sie haben ihren Dienst getan, wenn die App steht. */
function adresseRaeumen(): boolean {
  const u = new URL(location.href);
  const fehler = u.searchParams.has("error") || u.searchParams.has("error_description");
  let anders = false;
  for (const k of ["code", "error", "error_code", "error_description"]) {
    if (u.searchParams.has(k)) anders = true;
    u.searchParams.delete(k);
  }
  if (anders) history.replaceState(null, "", u.pathname + u.search + u.hash);
  return fehler;
}

/** Mit Server: Wer angemeldet ist, sagt er. Die Welt kommt von ihm und bleibt für unterwegs auf dem Gerät. */
async function mitServer(persistence: Awaited<ReturnType<typeof openPersistence>>, url: string, key: string): Promise<AppContext> {
  const remote = createRemote(url, key, location.origin + location.pathname);
  const sitzung = await openRemoteSession(persistence, remote);
  const store = createStore(persistence, sitzung.loaded, 250, sitzung.key);
  const app = createContext({ store, persistence, hasher: createHasher(), clock, remote, known: sitzung.known });
  app.onUpload = rememberPath;
  app.rufe = createRufe();
  setMediaUrl(remote.mediaUrl);
  const warDa = await openCache(app);
  const erster = refresh(app);
  // Beim allerersten Start, und wenn noch nicht klar ist, ob das Konto schon ein Profil hat, wartet die App kurz auf den Server.
  const konto = store.getState().account;
  if (!warDa || (konto && !konto.username)) await Promise.race([erster, warte(6000)]);
  if (adresseRaeumen()) app.notice.say("Die Anmeldung hat nicht geklappt. Versuch es noch einmal.");

  if (store.getState().account) void chatOf(app).start();
  const holen = () => {
    if (document.visibilityState === "visible") void refresh(app);
  };
  setInterval(holen, 60_000);
  document.addEventListener("visibilitychange", holen);
  window.addEventListener("online", holen);
  remote.onUser((u) => {
    if (!u) void sessionEnded(app).then(() => refresh(app));
  });
  return app;
}

/** Ohne Server: Alles lebt auf diesem Gerät, die Welt ist die Beispiel-Welt. */
async function ohneServer(persistence: Awaited<ReturnType<typeof openPersistence>>): Promise<AppContext> {
  // Wer zuletzt angemeldet war, ist es wieder: Sein Stand liegt unter seinem eigenen Schlüssel.
  const sitzung = await openSession(persistence);
  const store = createStore(persistence, sitzung.loaded, 250, sitzung.key);
  return createContext({ store, persistence, hasher: createHasher(), clock, seed: buildSeed(new Date()), accounts: sitzung.accounts });
}

/** Als eigenständige Seite bleibt die Hülle der App auf dem Gerät: Sie startet dann auch ohne Netz. In einem Artifact gibt es das nicht. */
function huelleBehalten(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator) || !document.querySelector('link[rel="manifest"]')) return;
  void navigator.serviceWorker.register("sw.js").catch(() => undefined);
  // Ein Ruf wurde angetippt, während die App offen war: Sie zeigt, wohin er führt (ein Treffen).
  navigator.serviceWorker.addEventListener("message", (e: MessageEvent) => {
    const d = e.data as { inscunter?: string; ziel?: string } | null;
    if (d?.inscunter === "ziel" && typeof d.ziel === "string" && /^#[a-z0-9_-]+$/i.test(d.ziel)) location.hash = d.ziel;
  });
}

/** Das Startbild (index.html) geht, sobald die App steht: kurz überblendet, nicht abgewartet. */
function startbildWeg(): void {
  const bild = document.getElementById("start");
  if (!bild) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bild.classList.add("weg");
    setTimeout(() => bild.remove(), 260);
  }));
}

async function boot() {
  const root = document.getElementById("root");
  if (!root) return;
  const [persistence] = await Promise.all([openPersistence().then(withBlobCache), schriften()]);
  setBlobLoader((id) => persistence.getBlob(id));
  setStandbildMacher(standbildAus);
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;
  const app = url && key ? await mitServer(persistence, url, key) : await ohneServer(persistence);
  // Vor dem Schliessen den letzten Stand sichern.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void app.store.flush();
  });
  createRoot(root).render(
    <StrictMode>
      <AppProvider app={app}>
        <App />
      </AppProvider>
    </StrictMode>,
  );
  startbildWeg();
  huelleBehalten();
}

void boot();
