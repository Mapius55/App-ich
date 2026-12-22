// One training, opened from a list: what was planned, what was done, and the person's own marks
// (done or not, how hard, how it felt, a note). Recorded trainings are facts and cannot be changed here.
import { useEffect, useRef, useState } from "react";
import { dayLong, duration } from "../lib/dates";
import { looseRaces, races } from "../lib/metrics";
import { FEELING_LABEL, RPE_LABEL } from "../lib/sports";
import { actions, getState, useEntries, useStore, useToday } from "../lib/store";
import type { Entry, SessionStatus } from "../lib/types";
import { Glyph, Group, Scale, Segmented, StatusDot } from "../ui/controls";
import { km, whenLabel } from "../ui/EntryRow";
import { Icon } from "../ui/Icon";
import { Sheet, useCloseSheet } from "../ui/Sheet";
import { useUI } from "../ui/Shell";

const SOURCE: Record<string, string> = { polar: "Polar", garmin: "Garmin", suunto: "Suunto", coros: "Coros", wahoo: "Wahoo", strava: "Strava", whoop: "WHOOP", apple: "Apple Watch", manual: "von Hand" };

interface Marks {
  status?: SessionStatus;
  rpe?: number | null;
  feeling?: number | null;
  note?: string;
}

/** write the person's marks where they belong: on her own session, or as a mark on the platform's entry */
function saveMarks(entry: Entry, m: Marks) {
  const doc = getState().doc;
  if (entry.sessionId) {
    const s = doc.sessions.find((x) => x.id === entry.sessionId && !x.deleted);
    if (!s) return;
    const next = { ...s };
    if (m.status) {
      next.status = m.status;
      next.doneMin = m.status === "erledigt" ? (s.doneMin ?? s.plannedMin) : undefined;
    }
    if (m.rpe !== undefined) next.rpe = m.rpe ?? undefined;
    if (m.feeling !== undefined) next.feeling = m.feeling ?? undefined;
    if (m.note !== undefined) next.notes = m.note.trim() || undefined;
    actions.saveSession(next);
    return;
  }
  const id = entry.plannedId ?? entry.doneId;
  if (!id) return;
  const old = doc.marks.find((x) => x.id === id && !x.deleted);
  const next = { status: old?.status, rpe: old?.rpe, feeling: old?.feeling, note: old?.note, id };
  if (m.status) next.status = m.status === "geplant" ? undefined : m.status;
  if (m.rpe !== undefined) next.rpe = m.rpe ?? undefined;
  if (m.feeling !== undefined) next.feeling = m.feeling ?? undefined;
  if (m.note !== undefined) next.note = m.note.trim() || undefined;
  actions.saveMark(next);
}

function Body({ entry }: { entry: Entry }) {
  const now = useToday();
  const { open, toast } = useUI();
  const close = useCloseSheet();
  const recorded = useStore((s) => (entry.doneId ? s.ext.done.find((d) => d.id === entry.doneId) : undefined));
  // a competition from the training plan that is not yet a gate on the line
  const loose = useStore((s) => looseRaces([entry], races(s.doc), entry.day).length > 0);
  const [note, setNote] = useState(entry.notes ?? "");
  const noteRef = useRef(note);
  noteRef.current = note;
  const entryRef = useRef(entry);
  entryRef.current = entry;
  // the note is written when the field loses focus and when the sheet goes away
  const commitNote = () => {
    if ((entryRef.current.notes ?? "") !== noteRef.current.trim()) saveMarks(entryRef.current, { note: noteRef.current });
  };
  useEffect(() => commitNote, []);

  const own = !!entry.sessionId;
  const fixed = !!entry.doneId;
  const done = entry.status === "erledigt";
  const when = whenLabel(entry);
  const facts: [string, string][] = [];
  if (entry.plannedMin) facts.push(["Geplant", duration(entry.plannedMin)]);
  if (done && entry.doneMin) facts.push(["Dauer", duration(entry.doneMin)]);
  if (entry.distanceKm) facts.push(["Distanz", km(entry.distanceKm)]);
  if (done && entry.load) facts.push(["Belastung", String(Math.round(entry.load))]);
  if (fixed) facts.push(["Aufgezeichnet", [SOURCE[entry.source ?? ""] ?? entry.source, entry.device].filter(Boolean).join(" · ") || "Nolio"]);

  return (
    <>
      <div className="entryhead">
        <Glyph category={entry.category} />
        <div className="grow">
          <h3 className="t-title2">{entry.title}</h3>
          <p className="t-subhead t-2">
            {dayLong(entry.day)}
            {when ? ` · ${when}` : ""}
          </p>
        </div>
        <StatusDot status={entry.status} />
      </div>

      {loose && (
        <button type="button" className="btn btn--block btn--prominent entry__take" onClick={() => open({ kind: "race", day: entry.day, title: entry.title })}>
          <Icon name="gate" />
          Als Rennen auf die Linie setzen
        </button>
      )}

      {entry.description && (
        <Group title={entry.origin === "nolio" ? "Vom Trainer" : "Plan"}>
          <p className="entrytext">{entry.description}</p>
        </Group>
      )}

      {facts.length > 0 && (
        <Group>
          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className="num">{v}</dd>
              </div>
            ))}
          </dl>
          {entry.restricted && <p className="form-note">Die Messwerte dieses Trainings bleiben in Nolio.</p>}
        </Group>
      )}

      {!fixed && (
        <Group title="Stand">
          <Segmented<SessionStatus>
            label="Stand"
            value={entry.status === "offen" ? "geplant" : entry.status}
            options={[
              { value: "geplant", label: entry.day < now ? "Offen" : "Geplant" },
              { value: "erledigt", label: "Erledigt" },
              { value: "ausgefallen", label: "Ausgefallen" },
            ]}
            onChange={(status) => saveMarks(entry, { status })}
          />
        </Group>
      )}

      {done && (
        <Group title="Wie war es?">
          {recorded?.rpe != null ? (
            <div className="field">
              <span className="field__label">Anstrengung</span>
              <span className="field__control num">
                {recorded.rpe} · {RPE_LABEL[recorded.rpe] ?? ""}
              </span>
            </div>
          ) : (
            <Scale label="Anstrengung" max={10} words={RPE_LABEL} value={entry.rpe} onChange={(rpe) => saveMarks(entry, { rpe })} />
          )}
          {recorded?.feeling != null ? (
            <div className="field">
              <span className="field__label">Gefühl</span>
              <span className="field__control">{FEELING_LABEL[recorded.feeling] ?? recorded.feeling}</span>
            </div>
          ) : (
            <Scale label="Gefühl" max={5} words={FEELING_LABEL} value={entry.feeling} onChange={(feeling) => saveMarks(entry, { feeling })} />
          )}
        </Group>
      )}

      <Group title="Notiz">
        <textarea className="input" rows={3} maxLength={4000} aria-label="Notiz" placeholder="Linie, Wasserstand, Material, was hängen blieb" value={note} onChange={(e) => setNote(e.target.value)} onBlur={commitNote} />
      </Group>

      {own ? (
        <div className="sheet__actions">
          <button type="button" className="btn btn--block" onClick={() => open({ kind: "session", id: entry.sessionId })}>
            <Icon name="pencil" />
            Bearbeiten
          </button>
          <button
            type="button"
            className="btn btn--block btn--danger"
            onClick={() => {
              const id = entry.sessionId!;
              actions.removeSession(id);
              toast("Training gelöscht", () => actions.restore("sessions", id));
              close();
            }}
          >
            <Icon name="trash" />
            Löschen
          </button>
        </div>
      ) : (
        <p className="form-note">Dieses Training kommt aus Nolio. Plan und Aufzeichnung änderst du dort, deine Notiz bleibt in Linie.</p>
      )}
    </>
  );
}

export function EntrySheet({ entryKey, onClose }: { entryKey: string; onClose: () => void }) {
  const now = useToday();
  const entries = useEntries(now);
  const entry = entries.find((e) => e.key === entryKey);
  useEffect(() => {
    if (!entry) onClose();
  }, [entry, onClose]);
  if (!entry) return null;
  return (
    <Sheet title="Training" onClose={onClose}>
      <Body entry={entry} />
    </Sheet>
  );
}
