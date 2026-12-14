// Public connection details of the cloud (Supabase). Both values ship to every
// browser by design; the data is protected by row level security.
// Empty values mean: no cloud, everything stays on the device.
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

// People sign in with a plain username. Supabase Auth wants an e-mail address,
// so each username maps to an address on a reserved domain that can never
// receive mail (RFC 2606). It differs from the domain of other apps in the same
// Supabase project, so their accounts stay separate.
export const USERNAME_DOMAIN: string = import.meta.env.VITE_USERNAME_EMAIL_DOMAIN || "nutzer.run-monitor.example";

export const VIDEO_BUCKET = "rm-videos";

/** Largest film the cloud takes (Supabase free plan: 50 MB per file). */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

/** Recording quality: 720p at about 2.2 Mbit/s keeps three minutes under the limit above. */
export const VIDEO_BITS_PER_SECOND = 2_200_000;
export const AUDIO_BITS_PER_SECOND = 64_000;
/** A recording stops by itself here, so no film grows past the upload limit. */
export const MAX_RECORDING_MS = 170_000;

export const cloudConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
