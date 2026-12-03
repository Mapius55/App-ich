import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Ein einziges Skript und ein einziges Stylesheet mit festen Namen:
// so lässt sich derselbe Build als eigenständige Seite und als Artifact ausliefern.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: "app.js",
        assetFileNames: "[name][extname]",
        format: "iife", codeSplitting: false,
      },
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
