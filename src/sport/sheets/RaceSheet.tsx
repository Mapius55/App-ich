// A race: a gate on the line. Before it: where, when, how important, what for. After it: rank and runs.
import { useState } from "react";
import { addDays, dayMonth, relativeDay } from "../lib/dates";
import { DISCIPLINES, PRIORITY_HINT } from "../lib/sports";
import { actions, getState, useToday } from "../lib/store";
import type { Day, Priority, RaceRun } from "../lib/types";
import { DayField, Field, Group, Segmented, TextArea, TextField, Toggle } from "../ui/controls";
import { Icon } from "../ui/Icon";
import { Sheet, useCloseSheet } from "../ui/Sheet";
import { useDraft } from "../ui/useDraft";
import { useUI } from "../ui/Shell";

/** "92.41", "92,41" or "1:32.41" → seconds */
export function parseTime(v: string): number | undefined {
  const t = v.trim().replace(",", ".");
  if (!t) return undefined;
  const m = /^(?:(\d{1,2}):)?(\d{1,3}(?:\.\d{1,2})?)$/.exec(t);
  if (!m) return undefined;
  const s = (m[1] ? Number(m[1]) * 60 : 0) + Number(m[2]);
  return s > 0 && s < 3600 ? Math.round(s * 100) / 100 : undefined;
}
/** seconds as the field shows them and reads them back: "92.41", from 1000 s on "18:30.00" */
export const formatTime = (s: number): string => {
  const c = Math.round(s * 100);
  if (c < 100000) return (c / 100).toFixed(2);
  const rest = (c % 6000) / 100;
  return `${Math.floor(c / 6000)}:${rest < 10 ? "0" : ""}${rest.toFixed(2)}`;
};
/** a time for reading: "92.41 s", "18:30.00" */
export const timeLabel = (s: number): string => (Math.round(s * 100) < 100000 ? `${formatTime(s)} s` : formatTime(s));

interface RunDraft {
  time: string;
  penalties: string;
}
const runTotal = (r: RunDraft): number | null => {
  const t = parseTime(r.time);
  if (t === undefined) return null;
  const p = Number(r.penalties) || 0;
  return Math.round((t + p) * 100) / 100;
};

function DeleteButton({ id }: { id: string }) {
  const close = useCloseSheet();
  const { toast } = useUI();
  return (
    <div className="sheet__actions">
      <button
        type="button"
        className="btn btn--block btn--danger"
        onClick={() => {
          actions.removeRace(id);
          toast("Rennen gelöscht", () => actions.restore("races", id));
          close();
        }}
      >
        <Icon name="trash" />
        Rennen löschen
      </button>
    </div>
  );
}

/** `day` and `title` start a new race, for one taken over from the training plan */
export function RaceSheet({ id, day, title, onClose }: { id?: string; day?: Day; title?: string; onClose: () => void }) {
  const now = useToday();
  const [old] = useState(() => (id ? getState().doc.races.find((r) => r.id === id && !r.deleted) : undefined));
  const draftKey = `race:${id ?? "neu"}`;
  const [f, setF, dirty] = useDraft(draftKey, () => ({
      title: old?.title ?? title ?? "",
      day: old?.day ?? day ?? addDays(now, 28),
      multi: !!old?.endDay && old.endDay !== old.day,
      endDay: old?.endDay ?? addDays(old?.day ?? day ?? addDays(now, 28), 1),
      location: old?.location ?? "",
      priority: (old?.priority ?? "B") as Priority,
      discipline: old?.discipline ?? getState().doc.profile.discipline ?? "",
      goal: old?.goal ?? "",
      notes: old?.notes ?? "",
      rank: old?.result?.rank ? String(old.result.rank) : "",
      runs: (old?.result?.runs?.length ? old.result.runs : [{}]).map((r: RaceRun): RunDraft => ({ time: r.time ? formatTime(r.time) : "", penalties: r.penalties ? String(r.penalties) : "" })),
      resultNote: old?.result?.note ?? "",
  }));
  const set = <K extends keyof typeof f>(key: K, value: (typeof f)[K]) => setF((x) => ({ ...x, [key]: value }));
  const setRun = (i: number, patch: Partial<RunDraft>) => setF((x) => ({ ...x, runs: x.runs.map((r, k) => (k === i ? { ...r, ...patch } : r)) }));
  const started = f.day <= now;
  const totals = f.runs.map(runTotal).filter((t): t is number => t !== null);
  const best = totals.length ? Math.min(...totals) : null;

  const unread = (r: RunDraft) => r.time.trim() !== "" && parseTime(r.time) === undefined;
  const [checked, setChecked] = useState(false);
  const save = () => {
    if (!f.title.trim() || (started && f.runs.some(unread))) {
      // say what is missing, and put the keyboard on it
      setChecked(true);
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('.sheet [aria-invalid="true"]')?.focus();
        document.querySelector<HTMLElement>(".sheet .form-error")?.scrollIntoView({ block: "nearest" });
      });
      return false;
    }
    const runs: RaceRun[] = f.runs.map((r) => ({ time: parseTime(r.time), penalties: Number(r.penalties) > 0 ? Math.min(999, Math.round(Number(r.penalties))) : undefined })).filter((r) => r.time !== undefined);
    const rank = Number(f.rank);
    const result = { rank: Number.isInteger(rank) && rank > 0 && rank < 1000 ? rank : undefined, runs: runs.length ? runs : undefined, note: f.resultNote.trim() || undefined };
    actions.saveRace({
      id: old?.id,
      title: f.title.trim(),
      day: f.day,
      endDay: f.multi && f.endDay > f.day ? f.endDay : undefined,
      location: f.location.trim() || undefined,
      priority: f.priority,
      discipline: f.discipline.trim() || undefined,
      goal: f.goal.trim() || undefined,
      notes: f.notes.trim() || undefined,
      result: result.rank || result.runs || result.note ? result : undefined,
    });
  };

  return (
    <Sheet title="Rennen" onClose={onClose} cancelLabel="Abbrechen" dirty={dirty} action={{ label: "Sichern", onAct: save }}>
      <Group>
        <input
          className="input input--title"
          aria-label="Name des Rennens"
          aria-required="true"
          aria-invalid={(checked && !f.title.trim()) || undefined}
          aria-describedby={checked && !f.title.trim() ? "rennen-name-fehlt" : undefined}
          placeholder="Name des Rennens"
          maxLength={80}
          value={f.title}
          onChange={(e) => set("title", e.target.value)}
        />
        {checked && !f.title.trim() && (
          <p id="rennen-name-fehlt" className="form-error" role="alert">
            Gib dem Rennen einen Namen.
          </p>
        )}
        <TextField label="Ort" value={f.location} onChange={(v) => set("location", v)} placeholder="Strecke oder Ort" maxLength={80} />
      </Group>

      <Group title="Wann" note={f.day > now ? `Das Tor steht ${relativeDay(f.day, now)} auf deiner Linie.` : undefined}>
        <DayField label={f.multi ? "Erster Tag" : "Tag"} value={f.day} onChange={(v) => setF((x) => ({ ...x, day: v, endDay: x.multi && x.endDay > v ? x.endDay : addDays(v, 1) }))} />
        <Toggle label="Mehrere Tage" value={f.multi} onChange={(v) => set("multi", v)} />
        {f.multi && <DayField label="Letzter Tag" value={f.endDay} min={addDays(f.day, 1)} onChange={(v) => set("endDay", v)} />}
      </Group>

      <Group title="Bedeutung" note={PRIORITY_HINT[f.priority]}>
        <Segmented<Priority>
          label="Bedeutung"
          value={f.priority}
          options={[
            { value: "A", label: "A-Rennen" },
            { value: "B", label: "B-Rennen" },
            { value: "C", label: "C-Rennen" },
          ]}
          onChange={(v) => set("priority", v)}
        />
        <div className="chips" role="group" aria-label="Kategorie">
          {DISCIPLINES.map((d) => (
            <button key={d} type="button" aria-pressed={f.discipline === d} className="chip" onClick={() => set("discipline", f.discipline === d ? "" : d)}>
              {d}
            </button>
          ))}
        </div>
        <TextField label="Ziel" value={f.goal} onChange={(v) => set("goal", v)} placeholder="Final, Top 10, zwei saubere Läufe" maxLength={120} stack />
      </Group>

      {started && (
        <Group title="Resultat" note={best !== null ? `Bester Lauf: ${timeLabel(best)}` : "Zeit in Sekunden, Strafsekunden dazu (2 pro Berührung, 50 pro Tor)."}>
          <TextField label="Rang" value={f.rank} onChange={(v) => set("rank", v.replace(/\D/g, ""))} inputMode="numeric" placeholder="–" maxLength={3} />
          {f.runs.map((r, i) => (
            <Field key={i} label={`Lauf ${i + 1}`}>
              <span className="runfield">
                <input
                  className="input"
                  inputMode="decimal"
                  aria-label={`Lauf ${i + 1}: Zeit in Sekunden`}
                  aria-invalid={(checked && unread(r)) || undefined}
                  aria-describedby={checked && unread(r) ? "rennen-zeit-fehler" : undefined}
                  placeholder="92.41"
                  maxLength={8}
                  value={r.time}
                  onChange={(e) => setRun(i, { time: e.target.value })}
                />
                <span className="t-footnote t-2">+</span>
                <input
                  className="input runfield__pen"
                  inputMode="numeric"
                  aria-label={`Lauf ${i + 1}: Strafsekunden`}
                  placeholder="0"
                  maxLength={3}
                  value={r.penalties}
                  onChange={(e) => setRun(i, { penalties: e.target.value.replace(/\D/g, "") })}
                />
                <span className="t-footnote t-2">s</span>
              </span>
            </Field>
          ))}
          {checked && f.runs.some(unread) && (
            <p id="rennen-zeit-fehler" className="form-error" role="alert">
              Diese Zeit lässt sich nicht lesen. Schreib sie als 92.41 oder 1:32.41.
            </p>
          )}
          {f.runs.length < 4 && (
            <button type="button" className="link" onClick={() => set("runs", [...f.runs, { time: "", penalties: "" }])}>
              <Icon name="plus" />
              Lauf hinzufügen
            </button>
          )}
          <TextArea label="Rückblick" value={f.resultNote} onChange={(v) => set("resultNote", v)} placeholder="Was lief, was nimmst du mit?" />
        </Group>
      )}

      <Group>
        <TextArea label="Notiz" value={f.notes} onChange={(v) => set("notes", v)} placeholder="Anreise, Unterkunft, Trainingszeiten, Material" />
      </Group>

      {old && <DeleteButton id={old.id} />}
      {!old && !started && <p className="form-note">Rang und Laufzeiten trägst du nach dem Rennen ein, ab dem {dayMonth(f.day)}.</p>}
    </Sheet>
  );
}
