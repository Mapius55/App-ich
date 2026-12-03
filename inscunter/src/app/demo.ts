// Nur für den Prototyp: Damit ein Chat nicht stumm bleibt, antwortet nach
// kurzer Zeit eine Person aus der Beispiel-Welt mit einem vorbereiteten Satz.
// In der echten App schreiben hier echte Menschen.

import type { Id } from "../domain/types";
import { ME } from "../domain/types";
import { currentWorld, sendMessage, type AppContext } from "./actions";
import { parseChatId } from "./world";

const REPLIES: Record<"dm" | "group" | "meetup", string[]> = {
  dm: ["Gern. Sag einfach, wann es dir passt.", "Hat Spass gemacht letztes Mal.", "Bis dann."],
  group: ["Bin dabei.", "Diese Woche kann ich nur am Samstag.", "Klingt gut. Ich frage noch nach, wer ein Auto hat."],
  meetup: [
    "Super, bis dann.",
    "Ich nehme eine Thermoskanne mit.",
    "Treffpunkt wie abgemacht. Wer ab Chur fährt: Ich habe noch zwei Plätze frei.",
  ],
};

function partner(app: AppContext, chatId: Id): Id | undefined {
  const w = currentWorld(app);
  const chat = parseChatId(chatId);
  if (chat.kind === "dm") return w.users[chat.refId] ? chat.refId : undefined;
  if (chat.kind === "group") return w.groups[chat.refId]?.memberIds.find((id) => id !== ME);
  const m = w.meetups[chat.refId];
  if (!m) return undefined;
  return [m.hostId, ...m.attendeeIds].find((id) => id !== ME);
}

/** Plant eine automatische Antwort. Gibt eine Funktion zum Abbrechen zurück. */
export function scheduleReply(app: AppContext, chatId: Id, delayMs = 1800): () => void {
  const from = partner(app, chatId);
  if (!from) return () => undefined;
  const kind = parseChatId(chatId).kind;
  const mine = app.store.getState().messages.filter((m) => m.chatId === chatId && m.fromId === ME).length;
  const lines = REPLIES[kind];
  const text = lines[(Math.max(1, mine) - 1) % lines.length];
  const timer = setTimeout(() => sendMessage(app, chatId, text, from), delayMs);
  return () => clearTimeout(timer);
}
