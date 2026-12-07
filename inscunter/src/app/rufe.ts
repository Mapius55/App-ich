// Rufe aufs Telefon: eine Stunde vor dem Treffen, wenn jemand zu deinem Treffen mitkommt, wenn dir jemand schreibt.
// Was gerufen wird, entscheidet die Datenbank (supabase/migrations/…_rufe.sql). Hier meldet sich nur das Gerät an und ab.

import type { AppContext } from "./actions";
import type { RufeLage } from "./ports";

/** Wie es auf diesem Gerät steht. Ist es an, trägt die App das Gerät still noch einmal ein: für das Konto, das jetzt offen ist. */
export async function rufeStand(app: AppContext): Promise<RufeLage> {
  if (!app.rufe || !app.remote || !app.store.getState().account) return "geht-nicht";
  const lage = await app.rufe.lage().catch((): RufeLage => "geht-nicht");
  if (lage === "an") {
    const remote = app.remote;
    void app.rufe
      .anmelden()
      .then((abo) => remote.insert("rufe_abos", { ...abo }))
      .catch(() => undefined);
  }
  return lage;
}

/** Einschalten. Kommt direkt aus einem Tippen, weil der Browser sonst nicht fragt. */
export async function rufeEin(app: AppContext): Promise<RufeLage> {
  if (!app.rufe || !app.remote) return "geht-nicht";
  let abo;
  try {
    abo = await app.rufe.anmelden();
  } catch {
    return app.rufe.lage().catch((): RufeLage => "geht-nicht");
  }
  await app.remote.insert("rufe_abos", { ...abo });
  return "an";
}

/** Ausschalten: Das Gerät meldet sich ab, und der Server vergisst es. */
export async function rufeAus(app: AppContext): Promise<RufeLage> {
  if (!app.rufe || !app.remote) return "geht-nicht";
  const endpoint = await app.rufe.abmelden();
  if (endpoint) await app.remote.remove("rufe_abos", { endpoint });
  return "aus";
}
