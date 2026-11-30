// Build-time switches of Kehrwasser (see data/index.ts).
interface ImportMetaEnv {
  /** "1" = show exercises that have no animation yet, also in a production build */
  readonly VITE_DEHNEN_ALL?: string;
  /** "1" = the single-file build (scripts/dehnen/single-file.mjs): no service worker */
  readonly VITE_KEHRWASSER_SINGLE?: string;
}
