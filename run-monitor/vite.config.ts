import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// GitHub Pages serves the app under /<repository>/ (the workflow sets VITE_BASE).
// "./" works anywhere else, because the app keeps its screens after the # sign.
const base = process.env.VITE_BASE ?? "./";

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Run Monitor",
        short_name: "Run Monitor",
        description: "Kanuslalom filmen, Zeit und Strafsekunden nehmen, zwei Läufe vergleichen.",
        lang: "de-CH",
        start_url: ".",
        scope: ".",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#ffffff",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"],
        // films and the cloud are never answered from the cache
        navigateFallbackDenylist: [/\/storage\//],
      },
    }),
  ],
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
