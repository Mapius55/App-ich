// Nachrichten: die Liste der Chats und ein einzelner Chat.
// Chats entstehen aus Treffen und Gruppen; direkt schreiben geht erst nach
// einer Begegnung.

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Id, Message, World } from "../../domain/types";
import { ME } from "../../domain/types";
import { NOTICES_PER_DAY, noticesForToday } from "../../domain/rules";
import { MIN, dayKey, fmtAgo, fmtDay, fmtTime } from "../../domain/time";
import { markRead, sendMessage } from "../../app/actions";
import { scheduleReply } from "../../app/demo";
import { chatMessages, chatTitle, myChats, parseChatId, type ChatSummary } from "../../app/world";
import { useApp, useAppState, useNav, useNow, useWorld } from "../context";
import { Avatar, Empty, Icon, IconButton, TopBar } from "../kit";
import "../styles/messages.css";

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

/**
 * Zeit für Chats: der Takt von `useNow`, aber sofort frisch, sobald eine
 * Nachricht dazukommt. So erscheint eine Antwort ohne Wartezeit.
 */
function useChatNow(everyMs: number): Date {
  const app = useApp();
  const state = useAppState();
  const tick = useNow(everyMs);
  // `state.messages` steht nur in der Liste: Jede neue Nachricht liest die Uhr neu ab.
  return useMemo(() => {
    const fresh = app.clock();
    return fresh.getTime() > tick.getTime() ? fresh : tick;
  }, [app, tick, state.messages]);
}

// ---------- Liste ----------

const KIND_LABEL = { meetup: "Treffen-Chat", group: "Gruppe", dm: "Direkt" } as const;

/** Unterzeile in der Liste: die letzte Nachricht, sonst die Art des Chats. */
function preview(c: ChatSummary, world: World): string {
  if (!c.last) return c.subtitle;
  const text = c.last.text.replace(/\s+/g, " ").slice(0, 90);
  if (c.last.fromId === ME) return `Du: ${text}`;
  if (c.chat.kind === "dm") return text;
  const from = world.users[c.last.fromId];
  return from ? `${firstName(from.name)}: ${text}` : text;
}

export function MessagesScreen() {
  const state = useAppState();
  const world = useWorld();
  const nav = useNav();
  const now = useChatNow(15_000);

  const notices = noticesForToday(state.notices, now);
  const chats = myChats(world, state, now);
  const hasNotices = notices.length > 0;

  return (
    <>
      <TopBar title="Nachrichten" />
      <div className="scroll">
        {hasNotices && (
          <section className="section msg-first" aria-labelledby="msg-notices">
            <h2 className="eyebrow msg-eyebrow" id="msg-notices">
              Mitteilungen heute
            </h2>
            <div className="rows">
              {notices.map((n) => {
                const meetup = n.meetupId ? world.meetups[n.meetupId] : undefined;
                const body = (
                  <span className="row__main">
                    <span className="msg-notice__text">{n.text}</span>
                    <span className="msg-notice__ago">{fmtAgo(new Date(n.at), now)}</span>
                  </span>
                );
                return meetup ? (
                  <button
                    key={n.id}
                    type="button"
                    className="row msg-notice"
                    onClick={() => nav.push({ name: "meetup", id: meetup.id })}
                  >
                    <span className="dot" aria-hidden="true" />
                    {body}
                    <span className="row__end">
                      <span className="vh">Treffen öffnen</span>
                      <Icon name="chevron" size={20} />
                    </span>
                  </button>
                ) : (
                  <div key={n.id} className="row msg-notice">
                    {body}
                  </div>
                );
              })}
            </div>
            <p className="small msg-rule">Höchstens {NOTICES_PER_DAY} pro Tag, nur zu Treffen.</p>
          </section>
        )}

        <section className={hasNotices ? "section" : "section msg-first"} aria-label="Chats">
          {hasNotices && chats.length > 0 && <h2 className="eyebrow msg-eyebrow">Chats</h2>}
          {chats.length === 0 ? (
            <Empty
              title="Noch keine Chats."
              action={
                <button type="button" className="btn btn--ink" onClick={() => nav.go("heute")}>
                  Treffen ansehen
                </button>
              }
            >
              Chats entstehen aus Treffen und Gruppen. Direkt schreiben kannst du Menschen, die du getroffen hast.
            </Empty>
          ) : (
            <div className="rows">
              {chats.map((c) => (
                <button
                  key={c.chat.id}
                  type="button"
                  className="row msg-row"
                  data-unread={c.unread > 0}
                  onClick={() => nav.push({ name: "chat", id: c.chat.id })}
                >
                  {c.userId ? (
                    <Avatar user={world.users[c.userId]} />
                  ) : (
                    <span className="msg-kindbox">
                      <Icon name={c.chat.kind === "meetup" ? "calendar" : "gruppen"} />
                    </span>
                  )}
                  <span className="row__main">
                    <span className="row__title">
                      <span className="vh">{KIND_LABEL[c.chat.kind]}: </span>
                      {c.title}
                    </span>
                    <span className="row__sub">{preview(c, world)}</span>
                  </span>
                  {(c.last || c.unread > 0) && (
                    <span className="row__end msg-row__end">
                      {c.last && <span>{fmtAgo(new Date(c.last.at), now)}</span>}
                      {c.unread > 0 && (
                        <span className="msg-unread">
                          {c.unread}
                          <span className="vh"> ungelesen</span>
                        </span>
                      )}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

// ---------- Chat ----------

/** Nachrichten derselben Person gehören zu einer Folge, wenn sie kurz nacheinander kommen. */
const RUN_GAP = 10 * MIN;
const MESSAGE_MAX = 500;

interface Run {
  key: Id;
  fromId: Id;
  mine: boolean;
  /** Zeile für den Tageswechsel vor dieser Folge */
  day: string | null;
  messages: Message[];
}

function buildRuns(messages: Message[], now: Date): Run[] {
  const runs: Run[] = [];
  let prevDay = "";
  let prevAt = 0;
  for (const m of messages) {
    const at = new Date(m.at);
    const day = dayKey(at);
    const last = runs[runs.length - 1];
    const newDay = day !== prevDay;
    if (!last || newDay || last.fromId !== m.fromId || at.getTime() - prevAt > RUN_GAP) {
      runs.push({ key: m.id, fromId: m.fromId, mine: m.fromId === ME, day: newDay ? fmtDay(at, now) : null, messages: [m] });
    } else {
      last.messages.push(m);
    }
    prevDay = day;
    prevAt = at.getTime();
  }
  return runs;
}

function people(n: number): string {
  return n === 1 ? "1 Person" : `${n} Leute`;
}

type Access = "ok" | "nach-treffen" | "blockiert" | "nur-zugesagte" | "nur-mitglieder";

export function ChatScreen({ id }: { id: Id }) {
  const app = useApp();
  const state = useAppState();
  const world = useWorld();
  const nav = useNav();
  const now = useChatNow(5000);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const chat = parseChatId(id);
  const meetup = chat.kind === "meetup" ? world.meetups[chat.refId] : undefined;
  const group = chat.kind === "group" ? world.groups[chat.refId] : undefined;
  const other = chat.kind === "dm" && chat.refId !== ME ? world.users[chat.refId] : undefined;
  const exists = !!(meetup || group || other);

  const all = exists ? chatMessages(world, id, now) : [];

  let access: Access = "ok";
  if (other) {
    if (state.blocked.includes(other.id)) access = "blockiert";
    else if (!state.met.includes(other.id) && all.length === 0) access = "nach-treffen";
  } else if (meetup) {
    if (meetup.hostId !== ME && !meetup.attendeeIds.includes(ME)) access = "nur-zugesagte";
  } else if (group) {
    if (!group.memberIds.includes(ME)) access = "nur-mitglieder";
  }
  const open = exists && access === "ok";

  const messages = open ? all : [];
  const lastId = messages.length > 0 ? messages[messages.length - 1].id : "";
  const runs = buildRuns(messages, now);

  const top = nav.stack[nav.stack.length - 1];
  const onTop = top?.name === "chat" && top.id === id;

  // Beim Öffnen und bei jeder neuen Nachricht ans Ende.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId, onTop]);

  useEffect(() => {
    if (open && onTop && lastId) markRead(app, id);
  }, [app, id, open, onTop, lastId]);

  // Das Feld wächst mit dem Text, bis etwa vier Zeilen.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const sc = scrollRef.current;
    const atEnd = !!sc && sc.scrollHeight - sc.scrollTop - sc.clientHeight < 48;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 3}px`;
    if (sc && atEnd) sc.scrollTop = sc.scrollHeight;
  }, [text]);

  if (!exists) {
    return (
      <>
        <TopBar title="Chat" />
        <div className="scroll">
          <Empty
            title="Diesen Chat gibt es nicht mehr."
            action={
              <button type="button" className="btn btn--quiet" onClick={() => nav.pop()}>
                Zurück
              </button>
            }
          />
        </div>
      </>
    );
  }

  const send = () => {
    if (!open) return;
    const sent = sendMessage(app, id, text);
    if (!sent) return;
    setText("");
    // Die Antwort darf auch eintreffen, wenn der Bildschirm schon zu ist.
    scheduleReply(app, id);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const crowd = meetup ? new Set([meetup.hostId, ...meetup.attendeeIds]) : new Set(group?.memberIds ?? []);
  const kindLine = other ? KIND_LABEL.dm : `${KIND_LABEL[meetup ? "meetup" : "group"]} · ${people(crowd.size)}`;
  const showNames = !other;
  // Im Prototyp antwortet jemand aus der Beispiel-Welt, wenn ausser mir jemand da ist.
  const someoneAnswers = other ? true : [...crowd].some((x) => x !== ME);

  let info: ReactNode = null;
  let toTarget: (() => void) | null = null;
  let targetLabel = "";
  if (meetup) {
    toTarget = () => nav.push({ name: "meetup", id: meetup.id });
    targetLabel = "Zum Treffen";
  } else if (group) {
    toTarget = () => nav.push({ name: "group", id: group.id });
    targetLabel = "Zur Gruppe";
  } else if (other) {
    toTarget = () => nav.push({ name: "user", id: other.id });
    targetLabel = "Zum Profil";
  }
  if (toTarget) info = <IconButton icon="info" label={targetLabel} onClick={toTarget} />;

  const lockText: Record<Exclude<Access, "ok">, string> = {
    "nach-treffen": "Direkt schreiben könnt ihr nach einem Treffen.",
    blockiert: `Du hast ${other ? firstName(other.name) : "diese Person"} blockiert. Ihr könnt euch nicht schreiben.`,
    "nur-zugesagte": "Diesen Chat sehen nur Leute, die zugesagt haben.",
    "nur-mitglieder": "Diesen Chat sehen nur Mitglieder der Gruppe.",
  };

  return (
    <>
      <TopBar title={chatTitle(world, chat)} right={info} />
      <div className="scroll msg-scroll" ref={scrollRef}>
        <p className="small msg-kind">{kindLine}</p>
        {open && messages.length === 0 && <p className="meta msg-none">Noch keine Nachricht. Schreib die erste.</p>}
        <div role="log" aria-label="Verlauf">
          {runs.map((run) => {
            const from = world.users[run.fromId];
            const name = run.mine ? "Du" : from ? firstName(from.name) : "Unbekannt";
            const last = run.messages[run.messages.length - 1];
            return (
              <Fragment key={run.key}>
                {run.day && <p className="small msg-day">{run.day}</p>}
                <div className={run.mine ? "msg-run msg-run--me" : "msg-run"}>
                  {showNames && !run.mine ? <span className="msg-from">{name}</span> : <span className="vh">{name}</span>}
                  {run.messages.map((m) => (
                    <p key={m.id} className="msg-bubble">
                      {m.text}
                    </p>
                  ))}
                  <span className="msg-time">{fmtTime(new Date(last.at))}</span>
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>

      {access === "ok" ? (
        <div className="msg-compose">
          {someoneAnswers && (
            <p className="small msg-compose__hint">
              Im Prototyp antwortet {other ? firstName(other.name) : "die Gruppe"} automatisch.
            </p>
          )}
          <div className="msg-compose__row">
            <textarea
              ref={inputRef}
              className="input msg-input"
              rows={1}
              placeholder="Nachricht"
              aria-label="Nachricht"
              enterKeyHint="send"
              maxLength={MESSAGE_MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKeyDown}
            />
            <button type="button" className="iconbtn msg-send" aria-label="Senden" disabled={!text.trim()} onClick={send}>
              <Icon name="send" />
            </button>
          </div>
        </div>
      ) : (
        <div className="msg-compose">
          <p className="note">
            <Icon name="lock" size={20} />
            <span>{lockText[access]}</span>
          </p>
          {toTarget && (
            <button type="button" className="btn btn--quiet btn--block msg-lockbtn" onClick={toTarget}>
              {targetLabel}
            </button>
          )}
        </div>
      )}
    </>
  );
}
