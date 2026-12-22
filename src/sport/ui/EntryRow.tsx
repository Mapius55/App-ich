// One training in a list: the sport's mark, title, a line of detail, its state.
import { duration } from "../lib/dates";
import { MOMENT_LABEL } from "../lib/sports";
import { actions, getState } from "../lib/store";
import type { Entry } from "../lib/types";
import { Glyph, StatusDot } from "./controls";
import { useUI } from "./Shell";

export const km = (v: number) => `${v.toFixed(1)} km`;

/** "Abend", "18:30" or "" */
export const whenLabel = (e: Pick<Entry, "time" | "moment">): string => e.time ?? (e.moment ? MOMENT_LABEL[e.moment] : "");

export function entryMeta(e: Entry): string {
  const parts: string[] = [];
  const when = whenLabel(e);
  if (e.status === "erledigt") {
    if (e.doneMin) parts.push(duration(e.doneMin));
    if (e.distanceKm) parts.push(km(e.distanceKm));
    if (e.restricted) parts.push("Details nur in Nolio");
  } else {
    if (when) parts.push(when);
    if (e.plannedMin) parts.push(duration(e.plannedMin));
    if (e.status === "offen") parts.push("nicht eingetragen");
    if (e.status === "ausgefallen") parts.push("ausgefallen");
  }
  const hint = (e.description ?? e.notes ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join(" · ");
  if (hint) parts.push(hint);
  return parts.join(" · ");
}

/** Can the person tick this off here? Recorded trainings are facts; the rest is hers to mark. */
export const canToggle = (e: Entry) => !e.doneId;

export function toggleDone(e: Entry) {
  if (e.sessionId) {
    const s = getState().doc.sessions.find((x) => x.id === e.sessionId);
    if (!s) return;
    if (s.status === "erledigt") actions.saveSession({ ...s, status: "geplant", doneMin: undefined });
    else actions.saveSession({ ...s, status: "erledigt", doneMin: s.doneMin ?? s.plannedMin });
  } else if (e.plannedId && !e.doneId) {
    const mark = getState().doc.marks.find((m) => m.id === e.plannedId && !m.deleted);
    if (e.status === "erledigt") actions.saveMark({ ...mark, id: e.plannedId, status: undefined });
    else actions.saveMark({ ...mark, id: e.plannedId, status: "erledigt" });
  }
}

export function EntryRow({ entry, compact }: { entry: Entry; compact?: boolean }) {
  const { open } = useUI();
  const meta = entryMeta(entry);
  return (
    <li>
      <div
        className={`entry${compact ? " entry--compact" : ""}`}
        data-status={entry.status}
        role="button"
        tabIndex={0}
        onClick={() => open({ kind: "entry", key: entry.key })}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            open({ kind: "entry", key: entry.key });
          }
        }}
      >
        <Glyph category={entry.category} small={compact} />
        <div className="entry__body">
          <div className="entry__title">
            <span>{entry.title}</span>
            {entry.isRace && <span className="pill">Rennen</span>}
          </div>
          {meta && <div className="entry__meta">{meta}</div>}
        </div>
        <div className="entry__side">
          <StatusDot status={entry.status} title={entry.title} onToggle={canToggle(entry) ? () => toggleDone(entry) : undefined} />
        </div>
      </div>
    </li>
  );
}
