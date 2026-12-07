// Nachrichten: die Liste der Gespräche und ein Gespräch. Beide als Blatt, wie die Kommentare:
// Man kommt von dort, wo man war, und kehrt dorthin zurück.
// Verschlüsselt wird auf dem Gerät. Die Zeile unter dem Titel sagt es, ohne Fachwort.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { User } from "../../domain/types";
import { shortName } from "../../domain/rules";
import { fmtAgo } from "../../domain/time";
import { chatOf, MAX_TEXT, type ChatState } from "../../app/chat";
import type { ChatMessage, Conversation } from "../../app/ports";
import { Blatt, Feld, Szene, Tipp, useApp, useAppState, useBlattHoehe, useNav, useNow, useSzene, useWorld } from "../basis";
import { AB, BR, INK, INK2, INK3, M, R, RE, WHITE, breite, dot, gesicht, kuerzen, umbruch } from "../z";

const TOP = 92;
const ZH = 72;
const SOFT = AB.SOFT;
const VERSCHLUESSELT = "Ende-zu-Ende verschlüsselt: nur ihr lest es.";
const UNLESBAR = "Auf diesem Gerät nicht zu öffnen.";

export function useChat(): ChatState {
  const app = useApp();
  const c = chatOf(app);
  return useSyncExternalStore(c.subscribe, c.get, c.get);
}

/** Wie ein Gespräch heisst: das Treffen oder der Mensch. */
function titelVon(g: Conversation, users: Record<string, User>): string {
  if (g.kind === "treffen") return g.title ?? "Runde";
  return shortName(users[g.partner ?? ""]?.name ?? "Jemand");
}

const vorname = (name: string) => name.split(" ")[0] ?? name;

// ====================== Die Gespräche ======================

export function Gespraeche() {
  const app = useApp();
  const nav = useNav();
  const w = useWorld();
  const s = useAppState();
  const now = useNow(30_000);
  const chat = useChat();
  const h = useBlattHoehe(TOP);
  const LISTE = 96, LISTE_H = h - LISTE - 56;
  const ich = s.account?.id ?? "";

  useEffect(() => {
    void chatOf(app).start();
  }, [app]);

  const zeilen = useSzene(() => {
    if (chat.status === "neu_anmelden")
      return AB.t(R, 28, "Melde dich einmal neu an.", "titel") + AB.t(R, 50, "Mit deinem Passwort öffnen sich deine Gespräche", "klein", { fill: INK3 }) + AB.t(R, 68, "auf diesem Gerät.", "klein", { fill: INK3 });
    if (chat.status !== "bereit") return AB.t(R, 28, "Einen Moment …", "text", { fill: INK3 });
    if (chat.list.length === 0)
      return AB.t(R, 28, "Noch keine Gespräche.", "titel") + AB.t(R, 50, "Sag bei einem Treffen zu: Dann bist du in seiner Runde.", "klein", { fill: INK3 });
    return chat.list
      .map((g, i) => {
        const y = 36 + i * ZH;
        const titel = titelVon(g, w.users);
        const l = g.last;
        const wer = !l ? "" : l.from === ich ? "Du: " : g.kind === "treffen" ? `${vorname(w.users[l.from]?.name ?? "")}: ` : "";
        const zeile = !l ? "Noch nichts geschrieben." : l.text === null ? UNLESBAR : wer + l.text.replace(/\s+/g, " ");
        const ungelesen = g.unread > 0;
        const kreis = g.kind === "direkt" ? gesicht(w.users[g.partner ?? ""], R + 22, y, { r: 22, fill: INK, ink: WHITE }) : AB.mensch(R + 22, y, titel.slice(0, 1).toUpperCase(), { r: 22, fill: SOFT, ink: INK });
        return (
          kreis +
          AB.t(R + 58, y - 4, kuerzen(titel, "titel", BR - 120), "titel") +
          AB.t(R + 58, y + 16, kuerzen(zeile, "klein", BR - 96, ungelesen), "klein", { fill: ungelesen ? INK : INK3, stark: ungelesen }) +
          (l ? AB.t(RE, y - 4, fmtAgo(new Date(l.at), now), "klein", { fill: INK3, anchor: "end" }) : "") +
          (ungelesen ? dot(RE - 4, y + 12, 4, INK, "u" + g.key) : "") +
          (i < chat.list.length - 1 ? AB.haar(R + 58, y + 36, RE) : "")
        );
      })
      .join("");
  }, [chat, w.users, now, ich]);
  const hoch = Math.max(LISTE_H, 36 + chat.list.length * ZH);
  const fest = useSzene(() => AB.t(M.B / 2, 54, "Gespräche", "titel", { anchor: "middle" }) + AB.t(M.B / 2, 76, VERSCHLUESSELT, "klein", { fill: INK3, anchor: "middle" }), []);

  return (
    <Blatt top={TOP} onClose={nav.close} label="Gespräche">
      {(zu) => (
        <>
          <Szene html={fest} h={96} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: hoch }}>
              <Szene html={zeilen} h={hoch} />
              {chat.status === "bereit" &&
                chat.list.map((g, i) => (
                  <Tipp
                    key={g.key}
                    x={R - 8}
                    y={36 + i * ZH - 34}
                    w={BR + 16}
                    h={ZH - 4}
                    label={`${titelVon(g, w.users)}${g.unread ? `, ${g.unread} neu` : ""}. Öffnen`}
                    onTap={() => zu(() => nav.open({ k: "gespraech", key: g.key }))}
                  />
                ))}
            </div>
          </div>
        </>
      )}
    </Blatt>
  );
}

// ====================== Ein Gespräch ======================

interface Zeile {
  m: ChatMessage;
  y: number;
  zeilen: string[];
  eigen: boolean;
  name: string;
  bw: number;
  bh: number;
}

export function Gespraech({ schluessel }: { schluessel: string }) {
  const app = useApp();
  const nav = useNav();
  const w = useWorld();
  const s = useAppState();
  const now = useNow(30_000);
  const chat = useChat();
  const h = useBlattHoehe(TOP);
  const [text, setText] = useState("");
  const rolle = useRef<HTMLDivElement>(null);
  const ich = s.account?.id ?? "";
  const LISTE = 96, FY = h - 72, LISTE_H = FY - 40 - LISTE;
  const offen = chat.offen?.key === schluessel ? chat.offen : null;
  const g = chat.list.find((x) => x.key === schluessel);
  const treffen = schluessel.startsWith("t:");
  const partner = treffen ? undefined : schluessel.slice(2);
  const meetup = treffen ? w.meetups[schluessel.slice(2)] : undefined;
  const titel = treffen ? (g?.title ?? meetup?.title ?? "Runde") : shortName(w.users[partner ?? ""]?.name ?? "Jemand");

  useEffect(() => {
    const c = chatOf(app);
    void c.open(schluessel);
    return () => c.close();
  }, [app, schluessel]);

  const lage = useMemo(() => {
    let y = 20;
    const rows: Zeile[] = [];
    let vorher = "";
    for (const m of offen?.list ?? []) {
      const eigen = m.from === ich;
      const t = m.text ?? UNLESBAR;
      const zeilen = umbruch(t, "text", BR - 96);
      const bw = Math.min(BR - 72, Math.max(...zeilen.map((z) => breite(z, "text"))) + 28);
      const name = !eigen && treffen && m.from !== vorher ? vorname(w.users[m.from]?.name ?? "") : "";
      if (name) y += 18;
      const bh = 20 + zeilen.length * 20;
      rows.push({ m, y, zeilen, eigen, name, bw, bh });
      y += bh + 8;
      vorher = m.from;
    }
    return { rows, h: Math.max(LISTE_H, y + 8) };
  }, [offen, ich, treffen, w.users, LISTE_H]);

  // Neues steht unten: dorthin rollen.
  const zahl = lage.rows.length;
  useEffect(() => {
    rolle.current?.scrollTo({ top: rolle.current.scrollHeight });
  }, [zahl]);

  const zeilen = useSzene(() => {
    if (!offen || offen.laedt) return AB.t(R, 28, "Einen Moment …", "text", { fill: INK3 });
    if (lage.rows.length === 0) return AB.t(R, 28, treffen ? "Noch niemand hat in der Runde geschrieben." : "Noch nichts geschrieben.", "text", { fill: INK3 });
    return lage.rows
      .map(({ m, y, zeilen: zz, eigen, name, bw, bh }) => {
        const x = eigen ? RE - bw : R + (treffen ? 40 : 0);
        const wartet = m.id.startsWith("wartet-");
        const fill = eigen ? INK : SOFT, ink = eigen ? WHITE : m.text === null ? INK3 : INK2;
        return (
          (name ? AB.t(x + 14, y - 6, name, "klein", { fill: INK3, stark: true }) : "") +
          (treffen && !eigen && name ? gesicht(w.users[m.from], R + 16, y + 16, { r: 16, fill: INK, ink: WHITE }) : "") +
          AB.flaeche(x, y, bw, bh, fill, { r: 18, amp: 0.4, ecke: 0.5, opacity: wartet ? 0.55 : 1, seed: "b" + m.id }) +
          zz.map((z, i) => AB.t(x + 14, y + 25 + i * 20, z, "text", { fill: ink })).join("")
        );
      })
      .join("");
  }, [offen, lage, treffen, w.users]);

  const letzte = offen?.list[offen.list.length - 1];
  const darf = !!offen && offen.allowed && chat.status === "bereit";
  const erste = !!offen && offen.list.some((m) => m.from === ich);
  const fest = useSzene(
    () =>
      AB.ikon("zu", R + 12, 54, 20, { w: 2 }) +
      AB.t(M.B / 2, 54, kuerzen(titel, "titel", BR - 96), "titel", { anchor: "middle" }) +
      AB.t(M.B / 2, 76, letzte ? `${VERSCHLUESSELT.split(":")[0]} · zuletzt ${fmtAgo(new Date(letzte.at), now)}` : VERSCHLUESSELT.split(":")[0], "klein", { fill: INK3, anchor: "middle" }) +
      AB.haar(0, LISTE, M.B) +
      (darf
        ? AB.flaeche(R, FY - 24, BR - 56, 48, SOFT, { r: 24, amp: 0.5 }) + dot(RE - 20, FY, 20, text.trim() ? INK : AB.GRAU, "senden") + AB.ikon("hoch", RE - 20, FY, 18, { c: WHITE, w: 2.4 })
        : offen && !offen.laedt
          ? AB.t(R, FY - 4, treffen ? "Schreiben kann, wer zugesagt hat." : erste ? "Deine erste Nachricht ist da." : "Schreiben geht hier gerade nicht.", "klein", { fill: INK3 }) + (treffen || !erste ? "" : AB.t(R, FY + 14, kuerzen(`Weiter geht es, wenn ${titel} antwortet.`, "klein", BR), "klein", { fill: INK3 }))
          : ""),
    [titel, letzte?.at, now, darf, offen?.laedt, text.trim() === "", FY, treffen, erste],
  );

  const senden = () => {
    const t = text;
    if (!t.trim()) return;
    setText("");
    void chatOf(app).send(t).then((ok) => {
      if (!ok) setText(t);
    });
  };
  const zumTitel = () => {
    if (treffen && meetup) return nav.zeigeTreffen(meetup.id);
    if (partner && w.users[partner]) return nav.push({ k: "profil", userId: partner });
  };

  return (
    <Blatt top={TOP} onClose={nav.close} label={`Gespräch: ${titel}`} mitTastatur>
      {(zu) => (
        <>
          <Szene html={fest} h={h} />
          <Tipp cx={R + 12} cy={54} label="Zurück zu den Gesprächen" onTap={() => zu(() => nav.open({ k: "gespraeche" }))} />
          <Tipp x={R + 48} y={26} w={BR - 96} h={56} label={treffen ? `${titel}: Treffen ansehen` : `${titel}: Steckbrief ansehen`} onTap={() => zu(zumTitel)} />
          <div
            className="rolle"
            ref={rolle}
            style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}
            onScroll={(e) => e.currentTarget.scrollTop < 40 && void chatOf(app).older()}
            role="log"
            aria-label="Gespräche"
            aria-live="polite"
          >
            <div className="inhalt" style={{ height: lage.h }}>
              <Szene html={zeilen} h={lage.h} />
              {/* Zum Vorlesen: jede Nachricht als Satz, wer sie schrieb und wann. */}
              <ol className="vorlesen">
                {lage.rows.map((r) => (
                  <li key={r.m.id}>{`${r.eigen ? "Du" : shortName(w.users[r.m.from]?.name ?? "Jemand")}, ${fmtAgo(new Date(r.m.at), now)}: ${r.m.text ?? UNLESBAR}`}</li>
                ))}
              </ol>
            </div>
          </div>
          {darf && (
            <>
              <Feld x={R + 20} y={FY - 24} w={BR - 92} wert={text} onWert={setText} label={`Nachricht an ${titel}`} leer="Schreib etwas …" max={MAX_TEXT} onFertig={senden} />
              <Tipp cx={RE - 20} cy={FY} label={text.trim() ? "Senden" : "Senden: zuerst etwas schreiben"} onTap={senden} />
            </>
          )}
        </>
      )}
    </Blatt>
  );
}
