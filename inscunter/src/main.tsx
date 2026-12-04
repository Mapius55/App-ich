import "./ui/styles/app.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { openSession, type AppContext } from "./app/actions";
import { createStore } from "./app/store";
import { buildSeed } from "./data/seed";
import { createHasher } from "./infra/passwort";
import { openPersistence, withBlobCache } from "./infra/persistence";
import { App } from "./ui/App";
import { AppProvider } from "./ui/basis";
import { setBlobLoader } from "./ui/z";

/** Die Zeichnungen messen ihre Schrift: Darum wartet der erste Bildschirm kurz auf die beiden Schriften. */
async function schriften(): Promise<void> {
  if (!("fonts" in document)) return;
  const laden = Promise.all([document.fonts.load("400 15px Inter"), document.fonts.load("650 15px Inter"), document.fonts.load("23px 'Nothing You Could Do'")]);
  await Promise.race([laden, new Promise((r) => setTimeout(r, 1500))]).catch(() => undefined);
}

async function boot() {
  const root = document.getElementById("root");
  if (!root) return;
  const [persistence] = await Promise.all([openPersistence().then(withBlobCache), schriften()]);
  // Wer zuletzt angemeldet war, ist es wieder: Sein Stand liegt unter seinem eigenen Schlüssel.
  const sitzung = await openSession(persistence);
  const store = createStore(persistence, sitzung.loaded, 250, sitzung.key);
  setBlobLoader((id) => persistence.getBlob(id));
  const app: AppContext = {
    store,
    persistence,
    hasher: createHasher(),
    accounts: sitzung.accounts,
    seed: buildSeed(new Date()),
    clock: () => new Date(),
  };
  // Vor dem Schliessen den letzten Stand sichern.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void store.flush();
  });
  createRoot(root).render(
    <StrictMode>
      <AppProvider app={app}>
        <App />
      </AppProvider>
    </StrictMode>,
  );
}

void boot();
