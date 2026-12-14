import { IconList, IconPeople } from "./components/icons";
import { go, useRoute } from "./lib/router";
import { useApp } from "./lib/store";
import { Compare } from "./screens/Compare";
import { Group } from "./screens/Group";
import { Record } from "./screens/Record";
import { Review } from "./screens/Review";
import { Runs } from "./screens/Runs";

export function App() {
  const route = useRoute();
  const ready = useApp((s) => s.ready);
  const toast = useApp((s) => s.toast);

  if (!ready) return <div className="boot" aria-busy="true" />;

  const tabs = route.name === "runs" || route.name === "group";
  return (
    <>
      {route.name === "runs" && <Runs />}
      {route.name === "group" && <Group code={route.code} />}
      {route.name === "film" && <Record />}
      {route.name === "run" && <Review key={route.id} id={route.id} />}
      {route.name === "compare" && <Compare key={`${route.a}/${route.b}`} a={route.a} b={route.b} />}

      {tabs && (
        <nav className="tabs" aria-label="Hauptnavigation">
          <button className={route.name === "runs" ? "tab tab-on" : "tab"} onClick={() => go("/")} aria-current={route.name === "runs" ? "page" : undefined}>
            <IconList />
            Läufe
          </button>
          <button className="tab-film" onClick={() => go("/film")} aria-label="Filmen">
            <i />
            <span>Filmen</span>
          </button>
          <button className={route.name === "group" ? "tab tab-on" : "tab"} onClick={() => go("/gruppe")} aria-current={route.name === "group" ? "page" : undefined}>
            <IconPeople />
            Gruppe
          </button>
        </nav>
      )}

      {toast && (
        <div key={toast.id} className={`toast toast-${toast.tone}${tabs ? "" : " toast-low"}`} role={toast.tone === "error" ? "alert" : "status"}>
          {toast.text}
        </div>
      )}
    </>
  );
}
