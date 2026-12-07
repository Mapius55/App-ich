// Zusagen ohne Konto (bei «Nur deine Leute»): Wer den Link hat, sagt mit dem Vornamen zu.
// Der Schlüssel der Zusage bleibt auf diesem Gerät. Mit ihm sieht man den Treffpunkt und kann wieder absagen.

import type { AppContext } from "./actions";
import { nachgeladen, reason } from "./sync";

const KEY = "inscunter.linkzusagen";
export type LinkZusage = { schluessel: string; name: string };

function alle(): Record<string, LinkZusage> {
  try {
    const r: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return r && typeof r === "object" && !Array.isArray(r) ? (r as Record<string, LinkZusage>) : {};
  } catch {
    return {};
  }
}

function speichern(z: Record<string, LinkZusage>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(z));
  } catch {
    /* Ohne Speicher gilt die Zusage trotzdem, nur dieses Gerät vergisst sie. */
  }
}

export function linkZusage(id: string): LinkZusage | undefined {
  const z = alle()[id];
  return z && typeof z.schluessel === "string" && typeof z.name === "string" ? z : undefined;
}

/** Der zuletzt verwendete Vorname: Beim nächsten Link steht er schon da. */
export function letzterVorname(): string {
  const z = Object.values(alle());
  return z.length ? String(z[z.length - 1].name ?? "") : "";
}

/** Das Treffen mit dem Schlüssel neu holen: Dann ist der Treffpunkt da. */
export async function linkTreffenHolen(app: AppContext, id: string): Promise<boolean> {
  if (!app.remote) return false;
  const teil = await app.remote.meetup(id, linkZusage(id)?.schluessel);
  if (!Array.isArray(teil.meetups) || teil.meetups.length === 0) return false;
  nachgeladen(app, { meetups: teil.meetups, users: Array.isArray(teil.users) ? teil.users : [] });
  return true;
}

export async function zusagenMitLink(app: AppContext, id: string, vorname: string): Promise<boolean> {
  const name = vorname.replace(/\s+/g, " ").trim().slice(0, 30);
  if (!app.remote || !name) return false;
  try {
    const r = await app.remote.zusagenMitLink(id, name);
    speichern({ ...alle(), [id]: { schluessel: r.schluessel, name: r.name } });
    await linkTreffenHolen(app, id).catch(() => false);
    return true;
  } catch (e) {
    app.notice.say(reason(e));
    return false;
  }
}

export async function absagenMitLink(app: AppContext, id: string): Promise<boolean> {
  const z = linkZusage(id);
  if (!app.remote || !z) return false;
  try {
    await app.remote.absagenMitLink(id, z.schluessel);
  } catch (e) {
    app.notice.say(reason(e));
    return false;
  }
  const rest = alle();
  delete rest[id];
  speichern(rest);
  await linkTreffenHolen(app, id).catch(() => false);
  return true;
}

/** Wer später ein Konto macht und dann mit Konto zusagt, braucht die Zusage ohne Konto nicht mehr. */
export function linkZusageAufloesen(app: AppContext, id: string): void {
  const z = linkZusage(id);
  if (!z || !app.remote) return;
  void app.remote.absagenMitLink(id, z.schluessel).catch(() => false);
  const rest = alle();
  delete rest[id];
  speichern(rest);
}
