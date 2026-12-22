// Plan a training or log one that is done.
import { useRef, useState } from "react";
import { addDays } from "../lib/dates";
import { CATEGORIES, CATEGORY_LABEL, FEELING_LABEL, MOMENTS, MOMENT_LABEL, RPE_LABEL, SPORTS, sportByKey } from "../lib/sports";
import { actions, getState, useToday } from "../lib/store";
import type { Category, Day, Moment, SessionStatus } from "../lib/types";
import { DayField, Field, Group, MinutesStepper, radioKeys, radioTab, Scale, Segmented, TextArea, TextField } from "../ui/controls";
import { Icon } from "../ui/Icon";
import { Sheet, useCloseSheet } from "../ui/Sheet";
import { useDraft } from "../ui/useDraft";
import { useUI } from "../ui/Shell";

const LAST_SPORT = "linie.lastSport";
const parseKm = (v: string): number | undefined => {
  const n = Number(v.replace(",", ".").trim());
  return v.trim() && Number.isFinite(n) && n > 0 && n < 1000 ? Math.round(n * 10) / 10 : undefined;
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
          actions.removeSession(id);
          toast("Training gelöscht", () => actions.restore("sessions", id));
          close();
        }}
      >
        <Icon name="trash" />
        Training löschen
      </button>
    </div>
  );
}

export function SessionSheet({ id, day, onClose }: { id?: string; day?: Day; onClose: () => void }) {
  const now = useToday();
  const [old] = useState(() => (id ? getState().doc.sessions.find((s) => s.id === id && !s.deleted) : undefined));
  const draftKey = `session:${id ?? "neu"}`;
  const [f, setF, dirty] = useDraft(draftKey, () => {
      const startDay = old?.day ?? day ?? now;
      let sport = old?.sport ?? "slalom-ww";
      if (!old) {
        try {
          sport = localStorage.getItem(LAST_SPORT) ?? sport;
        } catch {
          // keep the default
        }
      }
      return {
        day: startDay,
        sport: sportByKey(sport).key,
        title: old?.title ?? "",
        moment: (old?.moment ?? null) as Moment | null,
        time: old?.time ?? "",
        status: (old?.status ?? (startDay < now ? "erledigt" : "geplant")) as SessionStatus,
        minutes: old ? ((old.status === "erledigt" ? old.doneMin : undefined) ?? old.plannedMin ?? 0) : 75,
        rpe: (old?.rpe ?? null) as number | null,
        feeling: (old?.feeling ?? null) as number | null,
        km: old?.distanceKm ? String(old.distanceKm) : "",
        notes: old?.notes ?? "",
      };
  });
  const [category, setCategory] = useState<Category>(() => sportByKey(f.sport).category);
  const statusSet = useRef(false);
  const set = <K extends keyof typeof f>(key: K, value: (typeof f)[K]) => setF((x) => ({ ...x, [key]: value }));
  const done = f.status === "erledigt";

  const save = () => {
    const minutes = f.minutes || undefined;
    actions.saveSession({
      id: old?.id,
      day: f.day,
      sport: f.sport,
      title: f.title.trim() || undefined,
      moment: f.moment ?? undefined,
      time: /^\d{2}:\d{2}$/.test(f.time) ? f.time : undefined,
      status: f.status,
      // a training logged afterwards keeps what was planned; a new one plans what was done
      plannedMin: done ? (old?.plannedMin ?? minutes) : minutes,
      doneMin: done ? minutes : undefined,
      rpe: done ? (f.rpe ?? undefined) : undefined,
      feeling: done ? (f.feeling ?? undefined) : undefined,
      distanceKm: parseKm(f.km),
      notes: f.notes.trim() || undefined,
    });
    try {
      localStorage.setItem(LAST_SPORT, f.sport);
    } catch {
      // not kept
    }
  };

  const inCategory = SPORTS.filter((s) => s.category === category);
  return (
    <Sheet title="Training" onClose={onClose} cancelLabel="Abbrechen" dirty={dirty} action={{ label: "Sichern", onAct: save }}>
      <Group title="Sportart">
        <Segmented label="Bereich" value={category} options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))} onChange={setCategory} />
        <div className="chips" role="radiogroup" aria-label="Sportart" onKeyDown={radioKeys}>
          {inCategory.map((s, i) => (
            <button key={s.key} type="button" role="radio" aria-checked={f.sport === s.key} tabIndex={radioTab(f.sport === s.key, i === 0, inCategory.some((x) => x.key === f.sport))} className="chip" onClick={() => set("sport", s.key)}>
              {s.label}
            </button>
          ))}
        </div>
        <TextField label="Titel" value={f.title} onChange={(v) => set("title", v)} placeholder={sportByKey(f.sport).label} maxLength={80} />
      </Group>

      <Group title="Wann">
        <DayField
          label="Tag"
          value={f.day}
          // a new training follows its day until the status is chosen by hand: past days were done, coming ones are planned
          onChange={(v) => setF((x) => ({ ...x, day: v, status: old || statusSet.current ? x.status : v < now ? "erledigt" : "geplant" }))}
        />
        <div className="chips" role="group" aria-label="Tageszeit">
          {MOMENTS.map((m) => (
            <button key={m} type="button" aria-pressed={f.moment === m} className="chip" onClick={() => set("moment", f.moment === m ? null : m)}>
              {MOMENT_LABEL[m]}
            </button>
          ))}
        </div>
        <Field label="Uhrzeit" htmlFor="training-uhrzeit">
          <input id="training-uhrzeit" className="input" type="time" value={f.time} onChange={(e) => set("time", e.target.value)} />
        </Field>
      </Group>

      <Group title="Stand">
        <Segmented<SessionStatus>
          label="Stand"
          value={f.status}
          options={[
            { value: "geplant", label: "Geplant" },
            { value: "erledigt", label: "Erledigt" },
            { value: "ausgefallen", label: "Ausgefallen" },
          ]}
          onChange={(v) => {
            statusSet.current = true;
            set("status", v);
          }}
        />
        <MinutesStepper label={done ? "Dauer" : "Geplante Dauer"} value={f.minutes} onChange={(v) => set("minutes", v)} />
        <div className="chips" role="group" aria-label="Dauer schnell wählen">
          {[45, 60, 75, 90, 120].map((m) => (
            <button key={m} type="button" aria-pressed={f.minutes === m} className="chip" onClick={() => set("minutes", m)}>
              {m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`}
            </button>
          ))}
        </div>
      </Group>

      {done && (
        <Group title="Wie war es?">
          <Scale label="Anstrengung" max={10} words={RPE_LABEL} value={f.rpe} onChange={(v) => set("rpe", v)} />
          <Scale label="Gefühl" max={5} words={FEELING_LABEL} value={f.feeling} onChange={(v) => set("feeling", v)} />
          <TextField label="Distanz in km" value={f.km} onChange={(v) => set("km", v)} inputMode="decimal" placeholder="optional" maxLength={6} />
        </Group>
      )}

      <Group>
        <TextArea label="Notiz" value={f.notes} onChange={(v) => set("notes", v)} placeholder="Inhalt, Linie, Wasserstand, Material" />
      </Group>

      {old && <DeleteButton id={old.id} />}
      {!old && f.day > addDays(now, 1) && <p className="form-note">Erscheint in der Woche und macht den Fluss im Jahr breiter.</p>}
    </Sheet>
  );
}
