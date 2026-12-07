// Ende-zu-Ende-Verschlüsselung der Nachrichten.
//
// Jedes Konto hat ein Schlüsselpaar X-Wing (X25519 und ML-KEM-768 zusammen, IETF-Entwurf draft-connolly-cfrg-xwing-kem).
// Eine Nachricht wird einmal mit einem zufälligen Schlüssel (AES-256-GCM) verschlüsselt. Diesen Schlüssel bekommt jeder,
// der mitlesen darf, in einem eigenen Umschlag: X-Wing liefert ein gemeinsames Geheimnis, daraus wird mit HKDF der
// Schlüssel für den Umschlag. Solange X25519 oder ML-KEM hält, bleibt die Nachricht geheim.
//
// Das Passwort verlässt das Gerät nie. Aus ihm leitet das Gerät zwei Dinge ab (PBKDF2, dann HKDF):
//   - das Anmeldepasswort, das der Server bekommt,
//   - den Tresorschlüssel, mit dem der geheime Chat-Schlüssel verschlüsselt auf dem Server liegt (das Backup).
// Aus dem einen lässt sich das andere nicht berechnen.

import { ml_kem768_x25519 as xwing } from "@noble/post-quantum/hybrid.js";

const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;
/** Rechenrunden für PBKDF2-SHA256, wie OWASP sie empfiehlt: Das macht Durchprobieren teuer. */
export const RUNDEN = 600_000;

export function b64(u: Uint8Array): string {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unb64(s: string): Uint8Array {
  const t = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const zufall = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const roh = (u: Uint8Array): ArrayBuffer => u.slice().buffer as ArrayBuffer;

async function hkdf(geheim: Uint8Array, info: string): Promise<Uint8Array> {
  const k = await subtle().importKey("raw", roh(geheim), "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await subtle().deriveBits({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: enc.encode(info) }, k, 256));
}

async function aes(schluessel: Uint8Array, nutzung: "encrypt" | "decrypt"): Promise<CryptoKey> {
  return subtle().importKey("raw", roh(schluessel), "AES-GCM", false, [nutzung]);
}

async function zu(schluessel: Uint8Array, daten: Uint8Array, aad: string): Promise<{ iv: Uint8Array; c: Uint8Array }> {
  const iv = zufall(12);
  const c = new Uint8Array(await subtle().encrypt({ name: "AES-GCM", iv: roh(iv), additionalData: enc.encode(aad) }, await aes(schluessel, "encrypt"), roh(daten)));
  return { iv, c };
}

async function auf(schluessel: Uint8Array, iv: Uint8Array, c: Uint8Array, aad: string): Promise<Uint8Array> {
  return new Uint8Array(await subtle().decrypt({ name: "AES-GCM", iv: roh(iv), additionalData: enc.encode(aad) }, await aes(schluessel, "decrypt"), roh(c)));
}

// ---------- Passwort ----------

export interface Abgeleitet {
  /** Was der Server als Passwort bekommt */
  anmelden: string;
  /** Schliesst das Backup des Chat-Schlüssels auf. Bleibt auf dem Gerät. */
  tresor: Uint8Array;
}

/** Leitet aus Passwort und E-Mail-Adresse das Anmeldepasswort und den Tresorschlüssel ab. */
export async function ableiten(passwort: string, email: string, runden = RUNDEN): Promise<Abgeleitet> {
  const basis = await subtle().importKey("raw", enc.encode(passwort.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const salz = enc.encode("inscunter/v1/" + email.trim().toLowerCase());
  const master = new Uint8Array(await subtle().deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salz, iterations: runden }, basis, 256));
  return { anmelden: b64(await hkdf(master, "inscunter/anmelden")), tresor: await hkdf(master, "inscunter/chat-tresor") };
}

// ---------- Schlüsselpaar und Backup ----------

export interface Paar {
  pk: string;
  sk: string;
}

export function neuesPaar(): Paar {
  const { publicKey, secretKey } = xwing.keygen();
  return { pk: b64(publicKey), sk: b64(secretKey) };
}

/** Der geheime Schlüssel, verschlüsselt für den Server. */
export async function einschliessen(sk: string, tresor: Uint8Array): Promise<string> {
  const { iv, c } = await zu(tresor, unb64(sk), "inscunter/backup/v1");
  return b64(new Uint8Array([...iv, ...c]));
}

/** Holt den geheimen Schlüssel aus dem Backup. null, wenn das Passwort nicht passt. */
export async function ausschliessen(box: string, tresor: Uint8Array): Promise<string | null> {
  try {
    const roh = unb64(box);
    return b64(await auf(tresor, roh.subarray(0, 12), roh.subarray(12), "inscunter/backup/v1"));
  } catch {
    return null;
  }
}

// ---------- Nachrichten ----------

export interface Umschlag {
  an: string;
  /** X-Wing-Kapsel */
  e: string;
  i: string;
  /** der Nachrichtenschlüssel, verschlüsselt */
  k: string;
}

export interface Inhalt {
  v: 1;
  iv: string;
  c: string;
  u: Umschlag[];
}

/** Woran eine Nachricht gebunden ist: Sie lässt sich nicht in ein anderes Gespräch oder unter eine andere Kennung schieben. */
export const bindung = (gespraech: string, id: string) => `inscunter/nachricht/v1|${gespraech}|${id}`;

/** Verschlüsselt einen Text für alle Empfänger (sich selbst eingeschlossen, sonst kann man das Eigene nicht mehr lesen). */
export async function verschluesseln(text: string, empfaenger: { an: string; pk: string }[], aad: string): Promise<Inhalt> {
  const schluessel = zufall(32);
  const { iv, c } = await zu(schluessel, enc.encode(JSON.stringify({ t: text })), aad);
  const u: Umschlag[] = [];
  for (const { an, pk } of empfaenger) {
    const { cipherText, sharedSecret } = xwing.encapsulate(unb64(pk));
    const kek = await hkdf(sharedSecret, `inscunter/umschlag/v1|${an}|${aad}`);
    const w = await zu(kek, schluessel, aad);
    u.push({ an, e: b64(cipherText), i: b64(w.iv), k: b64(w.c) });
  }
  return { v: 1, iv: b64(iv), c: b64(c), u };
}

/** Öffnet eine Nachricht. null, wenn sie nicht für mich ist oder nicht stimmt. */
export async function entschluesseln(inhalt: unknown, ich: string, sk: string, aad: string): Promise<string | null> {
  try {
    const n = inhalt as Partial<Inhalt>;
    const meiner = Array.isArray(n.u) ? n.u.find((x) => x && x.an === ich) : undefined;
    if (n.v !== 1 || !meiner || typeof n.iv !== "string" || typeof n.c !== "string") return null;
    const geteilt = xwing.decapsulate(unb64(meiner.e), unb64(sk));
    const kek = await hkdf(geteilt, `inscunter/umschlag/v1|${ich}|${aad}`);
    const schluessel = await auf(kek, unb64(meiner.i), unb64(meiner.k), aad);
    const klar = JSON.parse(dec.decode(await auf(schluessel, unb64(n.iv), unb64(n.c), aad))) as { t?: unknown };
    return typeof klar.t === "string" ? klar.t.slice(0, 1000) : null;
  } catch {
    return null;
  }
}
