// Ruft Geräte an: Die Datenbank meldet «X kommt mit», «X hat dir geschrieben» oder «In einer Stunde: …»,
// diese Funktion schickt es als Web-Push an alle Geräte, die das Konto angemeldet hat.
// Nur die Datenbank darf rufen: Sie schickt das gemeinsame Geheimnis im Kopf «x-rufe» (aus dem Vault).
// Inhalte von Nachrichten kommen nie hierher: Sie sind Ende-zu-Ende verschlüsselt, der Ruf sagt nur, dass etwas da ist.

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const OEFFENTLICH = Deno.env.get("VAPID_OEFFENTLICH") ?? "";
const GEHEIM = Deno.env.get("VAPID_GEHEIM") ?? "";
const SCHLUESSEL = Deno.env.get("RUFE_SCHLUESSEL") ?? "";
const sb = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });

webpush.setVapidDetails("https://mapius55.github.io/Inscunter/", OEFFENTLICH, GEHEIM);

/** Vergleich in fester Zeit: Wie weit ein falsches Geheimnis stimmt, verrät die Antwortzeit nicht. */
function gleich(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("nur POST", { status: 405 });
  if (!SCHLUESSEL || !gleich(req.headers.get("x-rufe") ?? "", SCHLUESSEL)) return new Response("nein", { status: 401 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return new Response("kein JSON", { status: 400 });
  }
  const an = Array.isArray(b.an) ? b.an.filter((x): x is string => typeof x === "string").slice(0, 200) : [];
  if (!an.length) return Response.json({ geschickt: 0 });
  const ziel = text(b.ziel, 120);
  const nutzlast = JSON.stringify({ titel: text(b.titel, 80), text: text(b.text, 160), ziel: /^#[a-z0-9_-]*$/i.test(ziel) ? ziel : "" });

  const { data: abos, error } = await sb.from("rufe_abos").select("user_id, endpoint, p256dh, auth").in("user_id", an);
  if (error) return new Response("Abos nicht lesbar", { status: 500 });

  let geschickt = 0;
  const weg: { user_id: string; endpoint: string }[] = [];
  await Promise.all(
    (abos ?? []).map(async (a) => {
      try {
        await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, nutzlast, { TTL: 60 * 60 * 6, urgency: "normal" });
        geschickt++;
      } catch (e) {
        // 404 und 410: Das Gerät hat das Abo aufgegeben (App gelöscht, Erlaubnis entzogen). Dann fällt es weg.
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) weg.push({ user_id: a.user_id, endpoint: a.endpoint });
      }
    }),
  );
  for (const w of weg) await sb.from("rufe_abos").delete().eq("user_id", w.user_id).eq("endpoint", w.endpoint);
  return Response.json({ geschickt, weg: weg.length });
});
