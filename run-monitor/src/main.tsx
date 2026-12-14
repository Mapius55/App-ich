import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/barlow-condensed/latin-500.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-ext-500.css";
import "@fontsource/barlow-condensed/latin-ext-600.css";
import "@fontsource/barlow-condensed/latin-ext-700.css";
import "./styles.css";
import { App } from "./App";
import type { Cloud } from "./lib/cloud";
import { cloudConfigured } from "./lib/config";
import { init } from "./lib/store";

async function pickCloud(): Promise<Cloud | null> {
  // "?demo" on the development server: a cloud that lives in this tab, with a group and a few people
  if (import.meta.env.DEV && new URLSearchParams(location.search).has("demo")) {
    const { demoCloud } = await import("./lib/memoryCloud");
    return demoCloud();
  }
  if (!cloudConfigured()) return null;
  const { SupabaseCloud } = await import("./lib/supabaseCloud");
  return new SupabaseCloud();
}

void pickCloud().then((cloud) => init(cloud));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
