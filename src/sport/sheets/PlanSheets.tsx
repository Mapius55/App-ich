// The parts of the season plan that are not races: phases (a stretch with a weekly target), camps and
// breaks, and the season as a list.
import { useEffect, useState } from "react";
import { addDays, dayMonth, dayRange, daysBetween, weekStart } from "../lib/dates";
import { draftFor, dropDraft, keepDraft } from "../lib/hot";
import { camps, phases, races } from "../lib/metrics";
import { PHASE_HOURS, PHASE_KINDS, PHASE_LABEL } from "../lib/sports";
import { actions, getState, useStore, useToday } from "../lib/store";
import type { Camp, PhaseKind } from "../lib/types";
import { resultLine } from "../screens/Year";
import { DayField, Group, Segmented, Stepper, TextArea, TextField } from "../ui/controls";
import { Icon } from "../ui/Icon";
import { Sheet, useCloseSheet } from "../ui/Sheet";
import { useUI } from "../ui/Shell";

function DeleteButton({ label, undo, onDelete }: { label: string; undo: () => void; onDelete: () => void }) {
  const close = useCloseSheet();
  const { toast } = useUI();
  return (
    <div className="sheet__actions">
      <button
        type="button"
        className="btn btn--block btn--danger"
        onClick={() => {
          onDelete();
          toast(`${label} gelöscht`, undo);
          close();
        }}
      >
        <Icon name="trash" />
        {label} löschen
      </button>
    </div>
  );
}

const weeksLabel = (start: string, end: string) => {
  const days = daysBetween(start, end) + 1;
  const weeks = Math.round(days / 7);
  return days < 7 ? `${days} ${days === 1 ? "Tag" : "Tage"}` : `${weeks} ${weeks === 1 ? "Woche" : "Wochen"}`;
};

export function PhaseSheet({ id, onClose }: { id?: string; onClose: () => void }) {
  const now = useToday();
  const [old] = useState(() => (id ? getState().doc.phases.find((p) => p.id === id && !p.deleted) : undefined));
  const draftKey = `phase:${id ?? "neu"}`;
  const [f, setF] = useState(() =>
    draftFor(draftKey, () => {
      // a new phase starts where the last one ends
      const last = phases(getState().doc).at(-1);
      const start = old?.start ?? (last && last.end >= addDays(now, -14) ? addDays(last.end, 1) : weekStart(now));
      const kind: PhaseKind = old?.kind ?? "grundlage";
      return { kind, title: old?.title ?? "", start, end: old?.end ?? addDays(start, 27), hours: old?.weeklyHours ?? PHASE_HOURS[kind], focus: old?.focus ?? "", touched: !!old };
    }),
  );
  useEffect(() => {
    keepDraft(draftKey, f);
    return () => dropDraft(draftKey);
  }, [draftKey, f]);
  const set = <K extends keyof typeof f>(key: K, value: (typeof f)[K]) => setF((x) => ({ ...x, [key]: value }));

  const save = () => {
    actions.savePhase({ id: old?.id, kind: f.kind, title: f.title.trim() || PHASE_LABEL[f.kind], start: f.start, end: f.end < f.start ? f.start : f.end, weeklyHours: f.hours, focus: f.focus.trim() || undefined });
  };

  return (
    <Sheet title="Phase" onClose={onClose} cancelLabel="Abbrechen" action={{ label: "Sichern", onAct: save }}>
      <Group title="Art">
        <div className="chips" role="radiogroup" aria-label="Art der Phase">
          {PHASE_KINDS.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={f.kind === k} className="chip" onClick={() => setF((x) => ({ ...x, kind: k, hours: x.touched ? x.hours : PHASE_HOURS[k] }))}>
              {PHASE_LABEL[k]}
            </button>
          ))}
        </div>
        <TextField label="Name" value={f.title} onChange={(v) => set("title", v)} placeholder={PHASE_LABEL[f.kind]} maxLength={60} />
      </Group>

      <Group title="Dauer" note={`${weeksLabel(f.start, f.end < f.start ? f.start : f.end)} · ${dayRange(f.start, f.end)}`}>
        <DayField label="Von" value={f.start} onChange={(v) => setF((x) => ({ ...x, start: v, end: x.end < v ? addDays(v, 27) : x.end }))} />
        <DayField label="Bis" value={f.end} min={f.start} onChange={(v) => set("end", v)} />
      </Group>

      <Group title="Wochenziel" note="So breit wird der Fluss in diesen Wochen. Die Woche misst sich daran.">
        <Stepper label="Pro Woche" value={f.hours} step={0.5} min={0} max={40} format={(v) => `${v} h`} onChange={(v) => setF((x) => ({ ...x, hours: v, touched: true }))} />
        <TextField label="Schwerpunkt" value={f.focus} onChange={(v) => set("focus", v)} placeholder="Technik in den Aufwärtstoren, Maximalkraft" maxLength={140} stack />
      </Group>

      {old && <DeleteButton label="Phase" onDelete={() => actions.removePhase(old.id)} undo={() => actions.restore("phases", old.id)} />}
    </Sheet>
  );
}

export function CampSheet({ id, onClose }: { id?: string; onClose: () => void }) {
  const now = useToday();
  const [old] = useState(() => (id ? getState().doc.camps.find((c) => c.id === id && !c.deleted) : undefined));
  const draftKey = `camp:${id ?? "neu"}`;
  const [f, setF] = useState(() =>
    draftFor(draftKey, () => {
      const start = old?.start ?? addDays(weekStart(now), 14);
      return { kind: (old?.kind ?? "lager") as Camp["kind"], title: old?.title ?? "", start, end: old?.end ?? addDays(start, 6), location: old?.location ?? "", notes: old?.notes ?? "" };
    }),
  );
  useEffect(() => {
    keepDraft(draftKey, f);
    return () => dropDraft(draftKey);
  }, [draftKey, f]);
  const set = <K extends keyof typeof f>(key: K, value: (typeof f)[K]) => setF((x) => ({ ...x, [key]: value }));
  const fallback = f.kind === "lager" ? "Trainingslager" : "Pause";

  const save = () => {
    actions.saveCamp({ id: old?.id, kind: f.kind, title: f.title.trim() || fallback, start: f.start, end: f.end < f.start ? f.start : f.end, location: f.location.trim() || undefined, notes: f.notes.trim() || undefined });
  };

  return (
    <Sheet title={f.kind === "lager" ? "Lager" : "Pause"} onClose={onClose} cancelLabel="Abbrechen" action={{ label: "Sichern", onAct: save }}>
      <Group>
        <Segmented<Camp["kind"]>
          label="Art"
          value={f.kind}
          options={[
            { value: "lager", label: "Trainingslager" },
            { value: "pause", label: "Pause" },
          ]}
          onChange={(v) => set("kind", v)}
        />
        <TextField label="Name" value={f.title} onChange={(v) => set("title", v)} placeholder={fallback} maxLength={60} />
        {f.kind === "lager" && <TextField label="Ort" value={f.location} onChange={(v) => set("location", v)} placeholder="Strecke oder Ort" maxLength={80} />}
      </Group>

      <Group title="Dauer" note={`${weeksLabel(f.start, f.end < f.start ? f.start : f.end)} · ${dayRange(f.start, f.end)}`}>
        <DayField label="Von" value={f.start} onChange={(v) => setF((x) => ({ ...x, start: v, end: x.end < v ? addDays(v, 6) : x.end }))} />
        <DayField label="Bis" value={f.end} min={f.start} onChange={(v) => set("end", v)} />
      </Group>

      <Group>
        <TextArea label="Notiz" value={f.notes} onChange={(v) => set("notes", v)} placeholder={f.kind === "lager" ? "Unterkunft, Wasserzeiten, wer dabei ist" : "Ferien, Prüfungen, Erholung"} />
      </Group>

      {old && <DeleteButton label={fallback} onDelete={() => actions.removeCamp(old.id)} undo={() => actions.restore("camps", old.id)} />}
    </Sheet>
  );
}

/** The whole season as a list: the same things the river shows, to read and edit in order. */
export function SeasonSheet({ onClose }: { onClose: () => void }) {
  const now = useToday();
  const doc = useStore((s) => s.doc);
  const { open } = useUI();
  const raceList = races(doc);
  const phaseList = phases(doc);
  const campList = camps(doc);

  return (
    <Sheet title="Saison" onClose={onClose}>
      <Group title="Rennen">
        {raceList.length ? (
          <ul className="rows">
            {raceList.map((r) => {
              const past = (r.endDay ?? r.day) < now;
              return (
                <li key={r.id}>
                  <button type="button" className="srow" data-past={past || undefined} onClick={() => open({ kind: "race", id: r.id })}>
                    <span className="pole" data-prio={r.priority} aria-hidden="true" />
                    <span className="grow">
                      <span className="srow__title">{r.title}</span>
                      <span className="srow__meta">
                        {dayRange(r.day, r.endDay)} · {r.priority}-Rennen{r.location ? ` · ${r.location}` : ""}
                        {past ? ` · ${resultLine(r) ?? "ohne Resultat"}` : ""}
                      </span>
                    </span>
                    <Icon name="chevron-right" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="t-subhead t-2">Noch kein Rennen. Jedes Rennen wird ein Tor auf deiner Linie.</p>
        )}
        <button type="button" className="link" onClick={() => open({ kind: "race" })}>
          <Icon name="plus" />
          Rennen eintragen
        </button>
      </Group>

      <Group title="Phasen">
        {phaseList.length ? (
          <ul className="rows">
            {phaseList.map((p) => (
              <li key={p.id}>
                <button type="button" className="srow" data-past={p.end < now || undefined} data-current={(p.start <= now && now <= p.end) || undefined} onClick={() => open({ kind: "phase", id: p.id })}>
                  <span className="srow__mark" aria-hidden="true" />
                  <span className="grow">
                    <span className="srow__title">{p.title || PHASE_LABEL[p.kind]}</span>
                    <span className="srow__meta">
                      {dayRange(p.start, p.end)} · {weeksLabel(p.start, p.end)}
                      {p.weeklyHours ? ` · ${p.weeklyHours} h pro Woche` : ""}
                    </span>
                  </span>
                  <Icon name="chevron-right" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="t-subhead t-2">Phasen teilen das Jahr ein und geben jeder Woche ein Ziel in Stunden.</p>
        )}
        <button type="button" className="link" onClick={() => open({ kind: "phase" })}>
          <Icon name="plus" />
          Phase anlegen
        </button>
      </Group>

      <Group title="Lager und Pausen">
        {campList.length > 0 && (
          <ul className="rows">
            {campList.map((c) => (
              <li key={c.id}>
                <button type="button" className="srow" data-past={c.end < now || undefined} onClick={() => open({ kind: "camp", id: c.id })}>
                  <span className="srow__icon" aria-hidden="true">
                    <Icon name={c.kind === "lager" ? "tent" : "moon"} />
                  </span>
                  <span className="grow">
                    <span className="srow__title">{c.title}</span>
                    <span className="srow__meta">
                      {dayRange(c.start, c.end)}
                      {c.location ? ` · ${c.location}` : ""}
                      {c.start > now ? ` · ab ${dayMonth(c.start)}` : ""}
                    </span>
                  </span>
                  <Icon name="chevron-right" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="link" onClick={() => open({ kind: "camp" })}>
          <Icon name="plus" />
          Lager oder Pause eintragen
        </button>
      </Group>
    </Sheet>
  );
}
