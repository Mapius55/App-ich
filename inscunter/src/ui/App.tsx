// Das Gerüst: fünf Tabs unten, darüber gestapelte Bildschirme.

import { useEffect, useRef, type ReactNode } from "react";
import { addScreenTime } from "../app/actions";
import { NavProvider, ToastProvider, useApp, useAppState, useNav, type Route, type Tab } from "./context";
import { Icon, type IconName } from "./kit";
import { Onboarding } from "./screens/Onboarding";
import { HeuteScreen } from "./screens/Heute";
import { EntdeckenScreen } from "./screens/Entdecken";
import { PlaceScreen } from "./screens/Place";
import { ReelsScreen, ReelListScreen } from "./screens/Reels";
import { ComposeScreen } from "./screens/Compose";
import { GruppenScreen, GroupScreen, NewGroupScreen } from "./screens/Gruppen";
import { MeetupScreen, NewMeetupScreen } from "./screens/Meetup";
import { IchScreen, EditProfileScreen, UserScreen } from "./screens/Ich";
import { MessagesScreen, ChatScreen } from "./screens/Messages";
import { SettingsScreen, RulesScreen, CreditsScreen } from "./screens/Settings";

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "heute", label: "Heute", icon: "heute" },
  { id: "entdecken", label: "Entdecken", icon: "entdecken" },
  { id: "reels", label: "Reels", icon: "reels" },
  { id: "gruppen", label: "Gruppen", icon: "gruppen" },
  { id: "ich", label: "Ich", icon: "ich" },
];

/** Bildschirme mit einer einzigen Aufgabe zeigen die Tab-Leiste nicht. */
const FOCUSED: Route["name"][] = ["chat", "compose", "reelList", "newMeetup", "newGroup", "editProfile"];

function routeScreen(route: Route, active: boolean): ReactNode {
  switch (route.name) {
    case "meetup":
      return <MeetupScreen id={route.id} />;
    case "newMeetup":
      return <NewMeetupScreen groupId={route.groupId} placeId={route.placeId} />;
    case "place":
      return <PlaceScreen id={route.id} />;
    case "group":
      return <GroupScreen id={route.id} />;
    case "newGroup":
      return <NewGroupScreen />;
    case "user":
      return <UserScreen id={route.id} />;
    case "messages":
      return <MessagesScreen />;
    case "chat":
      return <ChatScreen id={route.id} />;
    case "compose":
      return <ComposeScreen meetupId={route.meetupId} groupId={route.groupId} placeId={route.placeId} />;
    case "editProfile":
      return <EditProfileScreen />;
    case "settings":
      return <SettingsScreen />;
    case "rules":
      return <RulesScreen />;
    case "credits":
      return <CreditsScreen />;
    case "reelList":
      return <ReelListScreen ids={route.ids} index={route.index} title={route.title} active={active} />;
  }
}

function Shell() {
  const app = useApp();
  const nav = useNav();
  const visited = useRef<Set<Tab>>(new Set([nav.tab]));
  visited.current.add(nav.tab);

  const top = nav.stack[nav.stack.length - 1];
  const covered = nav.stack.length > 0;
  const night = top ? top.name === "reelList" : nav.tab === "reels";
  const showTabs = !top || !FOCUSED.includes(top.name);

  useEffect(() => {
    document.documentElement.dataset.screen = night ? "night" : "day";
  }, [night]);

  // Zeit in der App zählen, solange sie sichtbar ist.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") addScreenTime(app, 10);
    }, 10_000);
    return () => clearInterval(t);
  }, [app]);

  const tabScreen = (tab: Tab): ReactNode => {
    const active = nav.tab === tab && !covered;
    switch (tab) {
      case "heute":
        return <HeuteScreen />;
      case "entdecken":
        return <EntdeckenScreen />;
      case "reels":
        return <ReelsScreen active={active} />;
      case "gruppen":
        return <GruppenScreen />;
      case "ich":
        return <IchScreen />;
    }
  };

  return (
    <>
      <main className="app__main">
        {TABS.filter((t) => visited.current.has(t.id)).map((t) => (
          <section key={t.id} className="layer" data-covered={nav.tab !== t.id || covered} aria-label={t.label}>
            {tabScreen(t.id)}
          </section>
        ))}
        {nav.stack.map((route, i) => (
          <section key={`${i}:${route.name}`} className="layer layer--pushed" data-covered={i < nav.stack.length - 1}>
            {routeScreen(route, i === nav.stack.length - 1)}
          </section>
        ))}
      </main>
      {showTabs && (
        <nav className="tabbar" data-night={night} aria-label="Bereiche">
          {TABS.map((t) => (
            <button key={t.id} type="button" className="tab" aria-current={nav.tab === t.id ? "page" : undefined} onClick={() => nav.go(t.id)}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}
    </>
  );
}

export function App() {
  const state = useAppState();
  return (
    <div className="app">
      <ToastProvider>
        {state.onboarded ? (
          <NavProvider>
            <Shell />
          </NavProvider>
        ) : (
          <Onboarding />
        )}
      </ToastProvider>
    </div>
  );
}
