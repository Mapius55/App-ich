// Zuerst die Grundlage, danach die Bildschirme: So gewinnen deren eigene Regeln.
import "./ui/styles/base.css";
import "./ui/styles/palettes.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { AppContext } from "./app/actions";
import { loadStore } from "./app/store";
import { buildSeed } from "./data/seed";
import { openPersistence, withBlobCache } from "./infra/persistence";
import { App } from "./ui/App";
import { AppProvider } from "./ui/context";

async function boot() {
  const root = document.getElementById("root");
  if (!root) return;
  const persistence = withBlobCache(await openPersistence());
  const store = await loadStore(persistence);
  const app: AppContext = {
    store,
    persistence,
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
