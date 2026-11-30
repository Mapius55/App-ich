// Routinen (placeholder): built-in and own routines follow.
import { allRoutines } from "../data/index.ts";
import { href, routinePath } from "../router.ts";
import { useStore } from "../store.ts";
import { Empty } from "../ui/Empty.tsx";
import { Screen } from "../ui/Screen.tsx";

export function Routines() {
  const custom = useStore((s) => s.routines);
  const list = allRoutines(custom);
  return (
    <Screen title="Routinen">
      {list.length === 0 ? (
        <Empty icon="routines" title="Noch keine Routinen">
          Feste Abläufe für vor und nach dem Training folgen hier.
        </Empty>
      ) : (
        <ul className="kw-list">
          {list.map((r) => (
            <li key={r.id}>
              <a className="kw-rowline" style={{ minHeight: 56 }} href={href(routinePath(r.id))}>
                <span className="kw-grow kw-truncate">{r.name}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
