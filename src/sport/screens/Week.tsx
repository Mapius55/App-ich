// Woche: seven days, what was planned and what was done.
import { addDays, dayMonth, dayRange, hm, hours1, isoWeek, weekDays, weekStart, weekdayLong } from "../lib/dates";
import { phaseAt, phases, sumWeek, weekTarget } from "../lib/metrics";
import { CATEGORIES, CATEGORY_LABEL, PHASE_LABEL } from "../lib/sports";
import { useDayMap, useStore, useToday } from "../lib/store";
import { EntryRow } from "../ui/EntryRow";
import { glide } from "../ui/glide";
import { Icon } from "../ui/Icon";
import { ToolButton, Toolbar, useUI } from "../ui/Shell";
import { WeekBars } from "./Today";

export function Week() {
  const now = useToday();
  const map = useDayMap(now);
  const doc = useStore((s) => s.doc);
  const { week, setWeek, open } = useUI();
  const monday = week;
  const thisWeek = weekStart(now);
  const sum = sumWeek(monday, map, now);
  const target = weekTarget(doc, monday);
  const phase = phaseAt(phases(doc), addDays(monday, 3));
  const { week: kw } = isoWeek(monday);
  const rel = monday === thisWeek ? "Diese Woche" : monday === addDays(thisWeek, 7) ? "Nächste Woche" : monday === addDays(thisWeek, -7) ? "Letzte Woche" : `Woche ${kw}`;
  const total = sum.doneMin + sum.openMin;
  const goal = target ?? (total || null);
  const pct = goal ? Math.min(100, Math.round((sum.doneMin / goal) * 100)) : 0;

  // the day comes into view and takes the keyboard, so the next Tab goes on from there
  const scrollTo = (day: string) => {
    const el = document.getElementById(`tag-${day}`);
    el?.scrollIntoView({ behavior: glide(), block: "start" });
    el?.focus({ preventScroll: true });
  };

  return (
    <main className="screen" tabIndex={-1} data-screen="woche">
      <Toolbar
        title={rel}
        left={
          <div className="gpair glass" role="group" aria-label="Woche wechseln">
            <ToolButton icon="chevron-left" label="Vorherige Woche" bare onClick={() => setWeek(addDays(monday, -7))} />
            <ToolButton icon="chevron-right" label="Nächste Woche" bare onClick={() => setWeek(addDays(monday, 7))} />
          </div>
        }
      >
        {monday !== thisWeek && (
          <button
            type="button"
            className="gbtn gbtn--label glass"
            onClick={() => {
              // the button goes away with the week it leaves: the keyboard moves to the page
              document.querySelector<HTMLElement>("main.screen")?.focus({ preventScroll: true });
              setWeek(thisWeek);
            }}
          >
            Heute
          </button>
        )}
      </Toolbar>
      <header className="screen__head">
        <div>
          <p className="t-subhead t-2">
            KW {kw} · {dayRange(monday, addDays(monday, 6))}
            {phase ? ` · ${phase.title || PHASE_LABEL[phase.kind]}` : ""}
          </p>
          <h1 className="t-large">{rel}</h1>
        </div>
      </header>

      <div className="week">
        <section className="tile week__sum" aria-label="Zusammenfassung der Woche">
          <div className="weektile">
            <div className="stat">
              <span className="stat__value">
                {hm(sum.doneMin)}
                {" "}
                <small>{goal ? `von ${hours1(goal)} h` : "h"}</small>
              </span>
              <span className="stat__label">{target ? `Wochenziel${phase ? ` ${phase.title || PHASE_LABEL[phase.kind]}` : ""}` : sum.openMin > 0 ? `${hm(sum.openMin)} h noch geplant` : "trainiert"}</span>
            </div>
            <WeekBars monday={monday} now={now} map={map} onPick={scrollTo} />
          </div>
          {goal ? (
            <div className="week__progress" role="img" aria-label={`${pct} Prozent des Wochenziels`}>
              {CATEGORIES.filter((c) => sum.done[c] > 0).map((c) => (
                <span key={c} data-cat={c} style={{ width: `${(sum.done[c] / Math.max(goal, sum.doneMin)) * 100}%` }} />
              ))}
            </div>
          ) : null}
          <div className="legend">
            {CATEGORIES.filter((c) => sum.done[c] > 0).map((c) => (
              <span key={c} className="legend__item" data-cat={c}>
                <span className="swatch" />
                {CATEGORY_LABEL[c]} <span className="num">{hm(sum.done[c])}</span>
              </span>
            ))}
            {sum.sessions > 0 && (
              <span className="legend__item">
                {sum.sessions} {sum.sessions === 1 ? "Training" : "Trainings"}
                {sum.load > 0 ? ` · Belastung ${Math.round(sum.load)}` : ""}
              </span>
            )}
            {sum.sessions === 0 && sum.openMin === 0 && <span className="legend__item">Noch nichts eingetragen</span>}
          </div>
        </section>

        <div className="week__days">
          {weekDays(monday).map((day) => {
            const list = map.get(day) ?? [];
            const mins = list.reduce((n, e) => n + (e.status === "ausgefallen" ? 0 : (e.doneMin ?? e.plannedMin ?? 0)), 0);
            return (
              <section key={day} id={`tag-${day}`} tabIndex={-1} className="week__day" data-today={day === now || undefined} data-past={day < now || undefined}>
                <div className="section-head">
                  <h2 className="t-headline">
                    {weekdayLong(day)} <span className="t-2 week__date">{dayMonth(day)}</span>
                    {day === now && <span className="pill pill--accent">Heute</span>}
                  </h2>
                  <span className="row">
                    {mins > 0 && <span className="t-subhead t-2 num">{hm(mins)} h</span>}
                    <button type="button" className="week__add" aria-label={`Training am ${weekdayLong(day)} eintragen`} onClick={() => open({ kind: "session", day })}>
                      <Icon name="plus" />
                    </button>
                  </span>
                </div>
                {list.length > 0 ? (
                  <div className="tile tile--flush">
                    <ul className="rows rows--inset">
                      {list.map((e) => (
                        <EntryRow key={e.key} entry={e} />
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="week__free t-subhead t-3">{day < now ? "Kein Training" : "Frei"}</p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
