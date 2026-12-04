// Aus einem Passwort wird ein Abdruck, der sich nicht zurückrechnen lässt (PBKDF2 mit SHA-256 und eigenem Salz).
// Gespeichert wird nur der Abdruck. Kann der Browser das nicht selbst, rechnet ein eigenes SHA-256 mit weniger Runden.

import type { PasswordHasher, PasswordRecord } from "../app/ports";

const hex = (bytes: Uint8Array): string => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s: string): Uint8Array => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));
const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s);

// ---------- SHA-256 in eigener Rechnung (FIPS 180-4) ----------

const K = new Uint32Array(64);
{
  // Die Konstanten sind die Nachkommastellen der dritten Wurzeln der ersten 64 Primzahlen.
  let n = 0;
  for (let c = 2; n < 64; c++) {
    let prim = true;
    for (let d = 2; d * d <= c; d++) if (c % d === 0) prim = false;
    if (prim) K[n++] = (Math.cbrt(c) % 1) * 2 ** 32;
  }
}
const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256(data: Uint8Array): Uint8Array {
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  // Nach den Daten folgen ein Byte 0x80 und acht Bytes Länge; aufgefüllt wird auf ganze Blöcke von 64.
  const len = data.length, total = (((len + 8) >> 6) + 1) << 6;
  const m = new Uint8Array(total);
  m.set(data);
  m[len] = 0x80;
  const view = new DataView(m.buffer);
  view.setUint32(total - 8, Math.floor((len * 8) / 2 ** 32));
  view.setUint32(total - 4, (len * 8) >>> 0);
  const w = new Uint32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  H.forEach((v, i) => ov.setUint32(i * 4, v));
  return out;
}

/** Ersatz ohne Web-Crypto: SHA-256 immer wieder über Salz, Passwort und das Ergebnis davor. */
function iterated(password: string, salt: Uint8Array, rounds: number): string {
  const pw = utf8(password);
  let h = sha256(new Uint8Array([...salt, ...pw]));
  const buf = new Uint8Array(32 + salt.length + pw.length);
  buf.set(salt, 32);
  buf.set(pw, 32 + salt.length);
  for (let i = 1; i < rounds; i++) {
    buf.set(h, 0);
    h = sha256(buf);
  }
  return hex(h);
}

async function pbkdf2(subtle: SubtleCrypto, password: string, salt: Uint8Array, rounds: number): Promise<string> {
  const key = await subtle.importKey("raw", utf8(password) as BufferSource, "PBKDF2", false, ["deriveBits"]);
  const bits = await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: rounds }, key, 256);
  return hex(new Uint8Array(bits));
}

interface CryptoLike {
  subtle?: SubtleCrypto;
  getRandomValues?(array: Uint8Array): unknown;
}

export const PBKDF2 = "pbkdf2-sha256";
export const ITERATED = "sha256-iter";

export function createHasher(c: CryptoLike | undefined = globalThis.crypto, rounds = { [PBKDF2]: 150_000, [ITERATED]: 4_000 }): PasswordHasher {
  const derive = (algo: string, password: string, salt: Uint8Array, n: number): Promise<string> => {
    if (algo === PBKDF2) {
      if (!c?.subtle) return Promise.reject(new Error("Dieses Fenster kann das Passwort nicht prüfen."));
      return pbkdf2(c.subtle, password, salt, n);
    }
    return Promise.resolve(iterated(password, salt, n));
  };
  return {
    async make(password) {
      const salt = new Uint8Array(16);
      if (c?.getRandomValues) c.getRandomValues(salt);
      else for (let i = 0; i < salt.length; i++) salt[i] = Math.floor(Math.random() * 256);
      const algo = c?.subtle ? PBKDF2 : ITERATED;
      const n = rounds[algo];
      const record: PasswordRecord = { algo, salt: hex(salt), hash: await derive(algo, password, salt, n), rounds: n };
      return record;
    },
    async check(password, record) {
      try {
        const got = await derive(record.algo, password, unhex(record.salt), record.rounds);
        // Immer die ganze Länge vergleichen.
        let diff = got.length ^ record.hash.length;
        for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ record.hash.charCodeAt(i % record.hash.length || 0);
        return diff === 0;
      } catch {
        return false;
      }
    },
  };
}
