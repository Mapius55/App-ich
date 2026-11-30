// TabBar: the four tabs at the bottom. Tabs are peers: switching replaces the history entry, so "back" always means "up".
import type { CSSProperties, MouseEvent } from "react";
import { getRoute, href, navigate, scrollToTop, TAB_PATH } from "../router.ts";
import type { TabId } from "../router.ts";
import { Icon } from "./icons.tsx";
import type { IconName } from "./icons.tsx";

export interface TabBarProps {
  /** the tab the current route belongs to (route.tab) */
  active: TabId | null;
}

export const TABS: readonly { id: TabId; label: string; icon: IconName }[] = [
  { id: "heute", label: "Heute", icon: "today" },
  { id: "uebungen", label: "Übungen", icon: "exercises" },
  { id: "routinen", label: "Routinen", icon: "routines" },
  { id: "verlauf", label: "Verlauf", icon: "history" },
];

export function TabBar({ active }: TabBarProps) {
  const index = TABS.findIndex((t) => t.id === active);

  const go = (e: MouseEvent<HTMLAnchorElement>, tab: TabId) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const path = TAB_PATH[tab];
    const route = getRoute();
    if (route.path === path) {
      // the tab that is already open: back to the top
      scrollToTop();
      return;
    }
    const same = route.tab === tab;
    // from a screen inside the tab back to its root; between tabs a soft fade that keeps the scroll position
    navigate(path, { replace: true, nav: same ? "back" : "fade", keepScroll: !same });
  };

  return (
    <nav className="kw-tabbar" aria-label="Bereiche">
      {index >= 0 && <span className="kw-tabbar__mark" style={{ "--kw-tab": index } as CSSProperties} aria-hidden="true" />}
      {TABS.map((t) => (
        <a key={t.id} className="kw-tab" href={href(TAB_PATH[t.id])} aria-current={t.id === active ? "page" : undefined} onClick={(e) => go(e, t.id)} draggable={false}>
          <Icon name={t.icon} size={24} />
          <span className="kw-tab__label">{t.label}</span>
        </a>
      ))}
    </nav>
  );
}
