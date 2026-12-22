import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// GitHub Pages serves the app under /<repo-name>/ (CI sets VITE_BASE=/<repo>/, so the app also
// still works at /App-ich/ until the repo is renamed). Locally the default is /bucket-list/.
const base = process.env.VITE_BASE ?? "/bucket-list/";

const page = (file: string) => fileURLToPath(new URL(file, import.meta.url));

// Linie (the sport app, sport/index.html) is a second page of this project with its own web app
// manifest (public/sport/manifest.webmanifest). The PWA plugin adds Bucket List's manifest link to
// every page; on the sport page it is taken out again, so the phone installs "Linie" as its own app.
function sportManifest(): Plugin {
  return {
    name: "linie-own-manifest",
    enforce: "post",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.path.includes("/sport/") && !ctx.filename.replaceAll("\\", "/").endsWith("/sport/index.html")) return html;
        // Linie's own link carries data-app="linie"; every other manifest link goes
        return html.replace(/\s*<link rel="manifest"(?![^>]*data-app="linie")[^>]*>/g, "");
      },
    },
  };
}

export default defineConfig({
  base,
  build: {
    rollupOptions: {
      input: { main: page("index.html"), sport: page("sport/index.html") },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // own service worker (src/sw.ts): app shell offline + coach notifications
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Bucket List",
        short_name: "Bucket List",
        description: "Deine Ziele. Deine Zeit.",
        lang: "de-CH",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "portrait",
        background_color: "#05060a",
        theme_color: "#05060a",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          // the wordmark inside the safe circle (scripts/brand/make.cjs), so round masks never cut it
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      injectManifest: {
        globPatterns: ["**/*.{js,css,html,svg,png,webmanifest}"],
      },
    }),
    // after the PWA plugin, so its manifest link is already in the page
    sportManifest(),
  ],
});
