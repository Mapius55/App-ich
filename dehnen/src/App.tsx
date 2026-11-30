// The shell of Kehrwasser: one screen per route, the tab bar under it (not in the player),
// a soft transition between screens, and the onboarding before anything else.
// Screens take no props: they read the route with useRoute() (route.id, route.query) and the data with useStore().
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { navigate, useRoute } from "./router.ts";
import type { Route } from "./router.ts";
import { useStore } from "./store.ts";
import { Exercise } from "./screens/Exercise.tsx";
import { History } from "./screens/History.tsx";
import { Home } from "./screens/Home.tsx";
import { Library } from "./screens/Library.tsx";
import { Mix } from "./screens/Mix.tsx";
import { Onboarding } from "./screens/Onboarding.tsx";
import { Player } from "./screens/Player.tsx";
import { RoutineDetail } from "./screens/RoutineDetail.tsx";
import { Routines } from "./screens/Routines.tsx";
import { Settings } from "./screens/Settings.tsx";
import { cx } from "./ui/cx.ts";
import { TabBar } from "./ui/TabBar.tsx";
import { ToastHost } from "./ui/Toast.tsx";

function screenOf(route: Route): ReactNode {
  switch (route.name) {
    case "home":
      return <Home />;
    case "library":
      return <Library />;
    case "exercise":
      return <Exercise />;
    case "routines":
      return <Routines />;
    case "routine":
      return <RoutineDetail />;
    case "mix":
      return <Mix />;
    case "session":
      return <Player />;
    case "history":
      return <History />;
    case "settings":
      return <Settings />;
    case "notfound":
      return <Home />;
  }
}

export function App() {
  const route = useRoute();
  const onboarded = useStore((s) => s.onboarded);
  const view = useRef<HTMLDivElement>(null);
  const shown = useRef<string | null>(null);

  // an unknown address quietly becomes Heute
  useEffect(() => {
    if (route.name === "notfound") navigate("/", { replace: true, nav: "none" });
  }, [route.name]);

  // after a change of screen the focus starts at the top of the new one (keyboard, screen reader)
  useEffect(() => {
    if (!onboarded) return;
    const before = shown.current;
    shown.current = route.path;
    if (before !== null && before !== route.path) view.current?.focus({ preventScroll: true });
  }, [route.path, onboarded]);

  if (!onboarded) {
    return (
      <div className="kw-app kw-app--full">
        <main className="kw-outlet">
          <div className="kw-view">
            <Onboarding />
          </div>
        </main>
      </div>
    );
  }

  const tabs = route.tab !== null;
  return (
    <div className={cx("kw-app", tabs ? "kw-app--tabs" : "kw-app--full")}>
      <main className="kw-outlet">
        <div key={route.path} ref={view} tabIndex={-1} className={`kw-view kw-view--${route.nav}`}>
          {screenOf(route)}
        </div>
      </main>
      {tabs && <TabBar active={route.tab} />}
      <ToastHost />
    </div>
  );
}
