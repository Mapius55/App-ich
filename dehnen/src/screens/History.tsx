// Verlauf: the streak and two other big figures, twelve weeks as a heat map, the balance of the regions
// over the last 14 days (with what was left out), and every session, newest first.
import { useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import "../styles/history.css";
import { byId, regionLabel, usedRegions } from "../data/index.ts";
import { formatDuration, formatMinutes, fullDate, longDate, plural, shortDate, toDate, weekdayShort } from "../format.ts";
import { addDays, heat, regionBalance, streak, totals, weekSummary } from "../logic/stats.ts";
import type { HeatDay } from "../logic/stats.ts";
import { exercisePath, href } from "../router.ts";
import { addHistory, removeHistory, useStore } from "../store.ts";
import type { HistoryEntry, Region } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Tag } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Empty } from "../ui/Empty.tsx";
import { useToday } from "../ui/hooks.ts";
import { Icon } from "../ui/icons.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Sheet } from "../ui/Sheet.tsx";
import { toast } from "../ui/Toast.tsx";

const WEEKS = 12;
const BALANCE_DAYS = 14;
/** sessions shown at first; more on request */
const PAGE = 20;
const MONTHS_SHORT = ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Juli", "Aug", "Sep", "Okt", "Nov", "Dez"] as const;
const ROW_LABELS = ["Mo", "", "Mi", "", "Fr", "", "So"] as const;

const minutesOf = (seconds: number): number => (seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0);

/** 0 = nothing, then four steps of the accent colour */
function level(seconds: number): number {
  const m = seconds / 60;
  if (seconds <= 0) return 0;
  if (m < 10) return 1;
  if (m < 20) return 2;
  if (m < 35) return 3;
  return 4;
}

function clock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function History() {
  const today = useToday();
  const history = useStore((s) => s.history);
  const focus = useStore((s) => s.settings.focus);

  if (history.length === 0) {
    return (
      <Screen title="Verlauf">
        <Empty
          icon="history"
          title="Noch nichts im Verlauf"
          action={
            <Button variant="primary" href={href("/")} icon="today">
              Zu Heute
            </Button>
          }
        >
          Nach deiner ersten Session siehst du hier deine Tage, Wochen und Bereiche.
        </Empty>
      </Screen>
    );
  }

  return (
    <Screen title="Verlauf">
      <Figures history={history} today={today} />
      <HeatMap history={history} today={today} />
      <Balance history={history} today={today} focus={focus} />
      <Sessions history={history} />
    </Screen>
  );
}

// ---------- the three big figures ----------

function Figures({ history, today }: { history: HistoryEntry[]; today: string }) {
  const run = useMemo(() => streak(history, today), [history, today]);
  const week = useMemo(() => weekSummary(history, today), [history, today]);
  const all = useMemo(() => totals(history), [history]);
  const figures = [
    { value: run, label: run === 1 ? "Tag in Folge" : "Tage in Folge", accent: run > 0 },
    // counted like the week on Heute: a short session is at least one minute
    { value: minutesOf(week.seconds), label: minutesOf(week.seconds) === 1 ? "Minute diese Woche" : "Minuten diese Woche", accent: false },
    { value: all.sessions, label: "Sessions gesamt", accent: false },
  ];
  return (
    <div className="kw-hist-figs">
      <dl className="kw-hist-stats">
        {figures.map((f) => (
          <div key={f.label} className="kw-hist-stat">
            <dt className="kw-label">{f.label}</dt>
            <dd className={cx("kw-display kw-stat kw-hist-stat__value", f.accent && "kw-hist-stat__value--accent")}>{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="kw-hist-figs__line kw-num">
        Längste Serie {plural(all.longestStreak, "Tag", "Tage")} · insgesamt {formatDuration(all.seconds)}
      </p>
    </div>
  );
}

// ---------- twelve weeks ----------

function HeatMap({ history, today }: { history: HistoryEntry[]; today: string }) {
  const columns = useMemo(() => heat(history, today, WEEKS), [history, today]);
  const [selected, setSelected] = useState<string | null>(null);
  const [cursor, setCursor] = useState(today);
  const grid = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const flat = useMemo(() => columns.flat(), [columns]);
  const months = useMemo(() => {
    const out: (string | null)[] = columns.map((col, i) => {
      const m = toDate(col[0].day).getMonth();
      const prev = i > 0 ? toDate(columns[i - 1][0].day).getMonth() : -1;
      return m !== prev ? MONTHS_SHORT[m] : null;
    });
    // the first label would collide with a change of month in the next column
    if (out.length > 1 && out[0] && out[1]) out[0] = null;
    return out;
  }, [columns]);

  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
    const by = step[e.key];
    if (by === undefined) return;
    e.preventDefault();
    const i = flat.findIndex((d) => d.day === cursor);
    const next = flat[Math.min(flat.length - 1, Math.max(0, i + by))];
    if (!next || next.day > today) return;
    setCursor(next.day);
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${next.day}"]`)?.focus();
  };

  const pick = (d: HeatDay) => {
    setCursor(d.day);
    setSelected((s) => (s === d.day ? null : d.day));
  };

  const dayEntries = selected ? history.filter((h) => h.day === selected) : [];

  // the cells are small: step a day back or on from the chosen one with big buttons
  const first = flat[0]?.day ?? today;
  const stepDay = (by: -1 | 1) => {
    if (!selected) return;
    const next = addDays(selected, by);
    if (next < first || next > today) return;
    setSelected(next);
    setCursor(next);
  };

  return (
    <Section label="Die letzten 12 Wochen">
      <div className="kw-hist-heat">
        <div className="kw-hist-heat__months" aria-hidden="true">
          <span />
          {months.map((m, i) => (
            <span key={i}>{m}</span>
          ))}
        </div>
        <div ref={grid} className="kw-hist-heat__grid" role="group" aria-label="Minuten pro Tag, eine Spalte pro Woche" onKeyDown={move}>
          {ROW_LABELS.map((l, i) => (
            <span key={`r${i}`} className="kw-hist-heat__row" aria-hidden="true">
              {l}
            </span>
          ))}
          {flat.map((d) => {
            const future = d.day > today;
            const mins = minutesOf(d.seconds);
            return (
              <button
                key={d.day}
                type="button"
                data-day={d.day}
                className={cx("kw-hist-cell", `is-l${level(d.seconds)}`, d.day === today && "is-today", d.day === selected && "is-selected", future && "is-future")}
                disabled={future}
                tabIndex={d.day === cursor ? 0 : -1}
                aria-pressed={d.day === selected}
                aria-controls={panelId}
                aria-label={`${longDate(toDate(d.day))}${d.day === today ? ", heute" : ""}: ${mins > 0 ? plural(mins, "Minute", "Minuten") : "nichts"}`}
                onClick={() => pick(d)}
              >
                <span className="kw-hist-cell__dot" />
              </button>
            );
          })}
        </div>
        <div className="kw-hist-heat__legend" aria-hidden="true">
          <span>weniger</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={cx("kw-hist-cell kw-hist-cell--legend", `is-l${l}`)}>
              <span className="kw-hist-cell__dot" />
            </span>
          ))}
          <span>mehr</span>
        </div>
      </div>

      <div id={panelId} className="kw-hist-day" aria-live="polite">
        {selected === null ? (
          <p className="kw-hist-day__hint">Tippe auf einen Tag, um seine Sessions zu sehen. Danach blätterst du mit den Pfeilen Tag für Tag.</p>
        ) : (
          <div key={selected} className="kw-hist-day__inner">
            <div className="kw-hist-day__head">
              <IconButton icon="back" label="Tag davor" disabled={selected <= first} onClick={() => stepDay(-1)} />
              <p className="kw-label kw-grow">{selected === today ? `Heute, ${fullDate(toDate(selected))}` : longDate(toDate(selected))}</p>
              <IconButton icon="forward" label="Tag danach" disabled={selected >= today} onClick={() => stepDay(1)} />
            </div>
            {dayEntries.length === 0 ? (
              <p className="kw-hist-day__none">An diesem Tag nichts.</p>
            ) : (
              <ul className="kw-hist-day__list">
                {dayEntries.map((h) => (
                  <li key={h.id}>
                    <span className="kw-hist-day__time kw-num">{clock(h.at)}</span>
                    <span className="kw-grow kw-truncate">{h.title}</span>
                    <span className="kw-num kw-dim">{formatMinutes(h.seconds)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Section>
  );
}

// ---------- balance of the regions ----------

function Balance({ history, today, focus }: { history: HistoryEntry[]; today: string; focus: Region[] }) {
  const rows = useMemo(() => {
    const offered = new Set<Region>(usedRegions());
    const all = regionBalance(history, today, BALANCE_DAYS).filter((r) => r.seconds > 0 || offered.has(r.region) || focus.includes(r.region));
    return all.sort((a, b) => b.seconds - a.seconds);
  }, [history, today, focus]);
  const max = rows.reduce((m, r) => Math.max(m, r.seconds), 0);
  const zero = rows.filter((r) => r.seconds === 0);

  return (
    <Section
      label="Balance der letzten 14 Tage"
      action={
        focus.length > 0 && (
          <span className="kw-hist-key">
            <span className="kw-hist-focus" aria-hidden="true" />
            Schwerpunkt
          </span>
        )
      }
    >
      {max > 0 ? (
        <ul className="kw-hist-bal">
          {rows
            .filter((r) => r.seconds > 0)
            .map((r) => (
              <li key={r.region} className="kw-hist-bal__row">
                <span className="kw-hist-bal__name">
                  {regionLabel(r.region)}
                  {focus.includes(r.region) && <FocusDot />}
                </span>
                <span className="kw-hist-bal__value kw-num">{formatMinutes(r.seconds)}</span>
                <span className="kw-hist-bal__bar" aria-hidden="true">
                  <span style={{ transform: `scaleX(${Math.max(0.02, r.seconds / max)})` }} />
                </span>
              </li>
            ))}
        </ul>
      ) : (
        <p className="kw-hist-note">In den letzten 14 Tagen keine Session.</p>
      )}
      {zero.length > 0 && (
        <div className="kw-hist-zero">
          <p className="kw-hist-zero__label">noch nichts</p>
          <ul className="kw-hist-zero__list" aria-label="Noch nichts in den letzten 14 Tagen">
            {zero.map((r) => (
              <li key={r.region}>
                {regionLabel(r.region)}
                {focus.includes(r.region) && <FocusDot />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

function FocusDot() {
  return (
    <>
      <span className="kw-hist-focus" aria-hidden="true" />
      <span className="kw-sr">, dein Schwerpunkt</span>
    </>
  );
}

// ---------- every session ----------

function Sessions({ history }: { history: HistoryEntry[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [removing, setRemoving] = useState<HistoryEntry | null>(null);
  const shown = history.slice(0, limit);

  const remove = () => {
    const entry = removing;
    if (!entry) return;
    setRemoving(null);
    setOpen(null);
    removeHistory(entry.id);
    toast("Session gelöscht", { actionLabel: "Rückgängig", onAction: () => addHistory(entry), icon: "trash" });
  };

  return (
    <Section label="Sessions" action={<span className="kw-num">{history.length}</span>}>
      <ul className="kw-list kw-hist-list">
        {shown.map((h) => (
          <SessionItem key={h.id} entry={h} open={open === h.id} onToggle={() => setOpen((o) => (o === h.id ? null : h.id))} onDelete={() => setRemoving(h)} />
        ))}
      </ul>
      {history.length > limit && (
        <Button variant="quiet" block icon="down" onClick={() => setLimit((l) => l + PAGE)}>
          Ältere zeigen
        </Button>
      )}

      <Sheet
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="Session löschen?"
        footer={
          <div className="kw-hist-confirm">
            <Button variant="quiet" size="lg" onClick={() => setRemoving(null)}>
              Abbrechen
            </Button>
            <Button variant="danger" size="lg" icon="trash" onClick={remove}>
              Löschen
            </Button>
          </div>
        }
      >
        {removing && (
          <p className="kw-hist-sheettext">
            «{removing.title}» vom {fullDate(toDate(removing.day))} verschwindet aus deinem Verlauf. Serie und Wochen zählen dann ohne sie.
          </p>
        )}
      </Sheet>
    </Section>
  );
}

function SessionItem({ entry, open, onToggle, onDelete }: { entry: HistoryEntry; open: boolean; onToggle: () => void; onDelete: () => void }) {
  const bodyId = useId();
  const d = toDate(entry.day);
  const count = entry.exercises.length;
  return (
    <li className={cx("kw-hist-entry", open && "is-open")}>
      <button type="button" className="kw-hist-entry__head" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        <span className="kw-hist-entry__date kw-num" aria-hidden="true">
          <span>{weekdayShort(entry.day)}</span>
          <span>{shortDate(d)}</span>
        </span>
        <span className="kw-hist-entry__text">
          <span className="kw-hist-entry__title">{entry.title}</span>
          <span className="kw-hist-entry__meta kw-num">
            <span className="kw-sr">{longDate(d)}, </span>
            {formatMinutes(entry.seconds)}
            {count > 0 && ` · ${plural(count, "Übung", "Übungen")}`}
            {!entry.completed && (
              <Tag className="kw-hist-entry__tag" tone="default">
                abgebrochen
              </Tag>
            )}
          </span>
        </span>
        <Icon name="down" size={18} className="kw-hist-entry__chev" />
      </button>
      {open && (
        <div id={bodyId} className="kw-hist-entry__body">
          {count > 0 ? (
            <ol className="kw-hist-entry__ex">
              {entry.exercises.map((x, i) => {
                const e = byId(x.id);
                return (
                  <li key={`${x.id}-${i}`}>
                    {e ? (
                      <a href={href(exercisePath(e.id))} className="kw-grow kw-truncate">
                        {e.name}
                      </a>
                    ) : (
                      <span className="kw-grow kw-truncate kw-faint">Übung nicht mehr vorhanden</span>
                    )}
                    <span className="kw-num kw-dim">{formatMinutes(x.seconds)}</span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="kw-hist-note">Keine Übungen gezählt.</p>
          )}
          <div className="kw-hist-entry__foot">
            <span className="kw-faint kw-num">{entry.completed ? "Beendet" : "Abgebrochen"} um {clock(entry.at)}</span>
            <Button variant="ghost" size="sm" icon="trash" className="kw-hist-entry__del" onClick={onDelete}>
              Löschen
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
