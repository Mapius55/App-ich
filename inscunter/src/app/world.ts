// Setzt die Beispiel-Welt und den eigenen Zustand zu der Welt zusammen,
// die die App zeigt. Dazu Abfragen, die mehrere Bildschirme brauchen.

import type { Chat, Group, Id, Meetup, Message, Reel, User, World } from "../domain/types";
import { ME } from "../domain/types";
import { isUpcoming } from "../domain/rules";
import type { UserState } from "./state";

export function buildWorld(seed: World, s: UserState): World {
  const me: User = {
    ...s.me,
    following: s.following.length,
    met: s.met.length,
  };

  const users: Record<Id, User> = { ...seed.users, [ME]: me };
  for (const id of s.following) {
    const u = users[id];
    if (u) users[id] = { ...u, followers: u.followers + 1 };
  }

  const meetups: Record<Id, Meetup> = {};
  for (const m of Object.values(seed.meetups)) {
    const a = s.attendance[m.id];
    meetups[m.id] = a ? { ...m, attendeeIds: a.attendeeIds, waitlistIds: a.waitlistIds } : m;
  }
  for (const m of s.meetups) meetups[m.id] = m;

  const groups: Record<Id, Group> = {};
  for (const g of Object.values(seed.groups)) {
    const members = s.memberships[g.id];
    groups[g.id] = members ? { ...g, memberIds: members } : g;
  }
  for (const g of s.groups) groups[g.id] = g;

  const liked = new Set(s.liked);
  const blocked = new Set(s.blocked);
  const reels: Reel[] = [...s.reels, ...seed.reels]
    .filter((r) => !blocked.has(r.authorId))
    .map((r) => (liked.has(r.id) ? { ...r, likes: r.likes + 1 } : r));

  return {
    users,
    places: seed.places,
    groups,
    meetups,
    reels,
    stories: seed.stories.filter((st) => !blocked.has(st.authorId)),
    chats: seed.chats,
    messages: [...seed.messages, ...s.messages],
  };
}

// ---------- Abfragen ----------

export function myGroups(w: World): Group[] {
  return Object.values(w.groups).filter((g) => g.memberIds.includes(ME));
}

export function upcomingMeetups(w: World, now: Date): Meetup[] {
  return Object.values(w.meetups)
    .filter((m) => isUpcoming(m, now))
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}

/** Treffen, bei denen ich zugesagt habe oder die ich leite. */
export function myMeetups(w: World, now: Date): Meetup[] {
  return upcomingMeetups(w, now).filter((m) => m.hostId === ME || m.attendeeIds.includes(ME));
}

export function myWaitlist(w: World, now: Date): Meetup[] {
  return upcomingMeetups(w, now).filter((m) => m.waitlistIds.includes(ME));
}

export function reelsOf(w: World, authorId: Id): Reel[] {
  return w.reels
    .filter((r) => r.authorId === authorId)
    .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
}

export function reelsAt(w: World, placeId: Id): Reel[] {
  return w.reels
    .filter((r) => r.placeId === placeId)
    .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
}

export function reelsOfGroup(w: World, groupId: Id): Reel[] {
  return w.reels
    .filter((r) => r.groupId === groupId)
    .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
}

// ---------- Chats ----------

export const dmChatId = (userId: Id) => `dm:${userId}`;
export const groupChatId = (groupId: Id) => `group:${groupId}`;
export const meetupChatId = (meetupId: Id) => `meetup:${meetupId}`;

export function parseChatId(chatId: Id): Chat {
  const i = chatId.indexOf(":");
  const kind = chatId.slice(0, i) as Chat["kind"];
  return { id: chatId, kind, refId: chatId.slice(i + 1) };
}

export interface ChatSummary {
  chat: Chat;
  title: string;
  subtitle: string;
  last?: Message;
  unread: number;
  /** für das Bild in der Liste */
  userId?: Id;
}

function messagesOf(w: World, chatId: Id): Message[] {
  return w.messages
    .filter((m) => m.chatId === chatId)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

export function chatMessages(w: World, chatId: Id, now: Date): Message[] {
  return messagesOf(w, chatId).filter((m) => new Date(m.at).getTime() <= now.getTime() + 1000);
}

export function chatTitle(w: World, chat: Chat): string {
  if (chat.kind === "dm") return w.users[chat.refId]?.name ?? "Unbekannt";
  if (chat.kind === "group") return w.groups[chat.refId]?.name ?? "Gruppe";
  return w.meetups[chat.refId]?.title ?? "Treffen";
}

/**
 * Meine Chats: Treffen, bei denen ich dabei bin, meine Gruppen und
 * Direktnachrichten mit Menschen, die ich getroffen habe.
 */
export function myChats(w: World, s: UserState, now: Date): ChatSummary[] {
  const list: ChatSummary[] = [];
  const add = (chat: Chat, subtitle: string, userId?: Id) => {
    const msgs = chatMessages(w, chat.id, now);
    const readAt = s.readAt[chat.id] ? new Date(s.readAt[chat.id]).getTime() : 0;
    const unread = msgs.filter((m) => m.fromId !== ME && new Date(m.at).getTime() > readAt).length;
    list.push({ chat, title: chatTitle(w, chat), subtitle, last: msgs[msgs.length - 1], unread, userId });
  };
  for (const m of myMeetups(w, now)) add(parseChatId(meetupChatId(m.id)), "Treffen");
  for (const g of myGroups(w)) add(parseChatId(groupChatId(g.id)), "Gruppe");
  const dmUsers = new Set<Id>(s.met);
  for (const m of s.messages) {
    if (m.chatId.startsWith("dm:")) dmUsers.add(m.chatId.slice(3));
  }
  for (const id of dmUsers) {
    if (!w.users[id] || s.blocked.includes(id)) continue;
    add(parseChatId(dmChatId(id)), "Direkt", id);
  }
  return list.sort((a, b) => {
    const ta = a.last ? new Date(a.last.at).getTime() : 0;
    const tb = b.last ? new Date(b.last.at).getTime() : 0;
    return tb - ta;
  });
}

export function unreadTotal(w: World, s: UserState, now: Date): number {
  return myChats(w, s, now).reduce((sum, c) => sum + c.unread, 0);
}
