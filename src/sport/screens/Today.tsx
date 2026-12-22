// Heute: what is on today, where the season stands, how the week is going.
import { useMemo } from "react";
import { addDays, dayLong, dayRange, daysBetween, hm, hours1, MONTHS_SHORT, relativeDay, toDate, weekDays, weekStart, weekdayShort } from "../lib/dates";
import { nextRaces, phaseAt, phases, races, sumWeek, weekTarget } from "../lib/metrics";
import { riverGeometry, riverWeeks } from "../lib/river";
import { CATEGORIES, CATEGORY_LABEL, PHASE_LABEL } from "../lib/sports";
import { actions, useDayMap, useStore, useToday } from "../lib/store";
import type { Day, Entry } from "../lib/types";
import { EntryRow } from "../ui/EntryRow";
import { Icon } from "../ui/Icon";
import { Boat, Gate, PhaseCuts, RiverArt } from "../ui/River";
import { Toolbar, useUI } from "../ui/Shell";
import { useWidth } from "../ui/useWidth";

/** The current stretch of the season: the last weeks in colour, the bed ahead up to the next gate, flowing left to right. */
function Stretch({ now }: { now: Day }) {
  const doc = useStore((s) => s.doc);
  const map = useDayMap(now);
  const { go, open, wide } = useUI();
  const [ref, measured] = useWidth<HTMLButtonElement>();
  // drawn at the size it is shown, so the boat, the poles and the month names keep their size on a wide window
  const W = measured || 358;
  const H = wide ? 172 : 132;
  const BACK = wide ? 8 : 5;
  const list = races(doc);
  const upcoming = nextRaces(list, now);
  const next = upcoming[0] ?? null;
  // far enough ahead to show the next gate, if it is within reach
  const untilNext = next ? Math.ceil(daysBetween(weekStart(now), next.day) / 7) + 2 : 0;
  const AHEAD = Math.min(wide ? 16 : 14, Math.max(7, untilNext));
  const { geo, from, to } = useMemo(() => {
    const from = addDays(weekStart(now), -BACK * 7);
    const to = addDays(weekStart(now), AHEAD * 7 + 6);
    const weeks = riverWeeks(doc, map, from, to, now);
    const geo = riverGeometry(weeks, { step: W / weeks.length, pxPerHour: wide ? 4.6 : 3.4, minWidth: 5, maxWidth: wide ? 92 : 64, meander: wide ? 12 : 9, orient: "right", axis: (H - 22) / 2 + 7 });
    return { geo, from, to };
  }, [doc, map, now, AHEAD, W, H, wide]);

  const inView = list.filter((r) => r.day >= from && r.day <= to);
  const phaseList = phases(doc);
  const phase = phaseAt(phaseList, now);
  const cuts = phaseList.filter((p) => p.start > from && p.start <= to).map((p) => geo.along(p.start));
  const months: { x: number; label: string }[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) if (toDate(d).getDate() === 1) months.push({ x: geo.along(d), label: MONTHS_SHORT[toDate(d).getMonth()] });
  const todayX = geo.along(now);

  let caption = "Noch keine Phase geplant";
  if (phase) {
    const week = Math.floor(daysBetween(phase.start, now) / 7) + 1;
    const total = Math.round((daysBetween(phase.start, phase.end) + 1) / 7);
    caption = `${phase.title || PHASE_LABEL[phase.kind]} · Woche ${week} von ${total}`;
  }

  return (
    <section className="tile tile--flush stretch" aria-label="Dein Abschnitt der Saison">
      <button ref={ref} type="button" className="stretch__art" style={{ minHeight: H + 6 }} onClick={() => go("jahr")} aria-label={`${next ? `Nächstes Rennen: ${next.title}, ${next.day <= now ? "läuft" : relativeDay(next.day, now)}` : "Kein Rennen geplant"}. Zur Jahresansicht`}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
          {months.map((m) => (
            <g key={m.x}>
              <line className="river__tick" x1={m.x} y1={8} x2={m.x} y2={H - 22} />
              {m.x + 30 <= W && (
                <text className="river__month" x={m.x + 5} y={H - 8}>
                  {m.label}
                </text>
              )}
            </g>
          ))}
          <RiverArt geo={geo} until={geo.along(now)} />
          <PhaseCuts geo={geo} at={cuts} />
          {inView.map((r) => (
            <Gate key={r.id} geo={geo} along={geo.along(r.day)} priority={r.priority} done={(r.endDay ?? r.day) < now} plate={r.id === next?.id && r.day > now ? String(daysBetween(now, r.day)) : undefined} />
          ))}
          <line className="river__today" x1={todayX} y1={6} x2={todayX} y2={H - 22} />
          <Boat geo={geo} along={todayX} />
        </svg>
      </button>
      <div className="stretch__foot">
        <div className="grow">
          <div className="t-footnote t-2">{caption}</div>
          {next ? (
            <button type="button" className="stretch__next" onClick={() => open({ kind: "race", id: next.id })}>
              <span className="pole" data-prio={next.priority} aria-hidden="true" />
              <span className="grow">
                <span className="t-headline stretch__title">{next.title}</span>
                <span className="t-footnote t-2 stretch__when">
                  {dayRange(next.day, next.endDay)}
                  <span className="rlabel__prio" data-prio={next.priority}>
                    {next.priority}
                    <span className="vh">-Rennen</span>
                  </span>
                </span>
              </span>
            </button>
          ) : (
            <button type="button" className="link" onClick={() => open({ kind: "race" })}>
              Erstes Rennen eintragen
            </button>
          )}
        </div>
        {next &&
          (next.day <= now ? (
            <div className="stretch__count stretch__count--now">
              <span className="t-headline">{next.day === now && !next.endDay ? "Heute" : "Läuft"}</span>
            </div>
          ) : (
            <div className="stretch__count">
              <span className="num">{daysBetween(now, next.day)}</span>{" "}
              <span className="t-caption t-2">{daysBetween(now, next.day) === 1 ? "Tag" : "Tage"}</span>
            </div>
          ))}
      </div>
    </section>
  );
}

/** Seven days as bars: done hours stacked by category, what is still planned as a pale cap. */
export function WeekBars({ monday, now, map, onPick, picked }: { monday: Day; now: Day; map: Map<Day, Entry[]>; onPick?: (day: Day) => void; picked?: Day }) {
  const days = weekDays(monday).map((day) => {
    const list = map.get(day) ?? [];
    const done = { wasser: 0, kraft: 0, ausdauer: 0, anderes: 0 };
    let open = 0;
    for (const e of list) {
      if (e.status === "erledigt") done[e.category] += e.doneMin ?? 0;
      else if (e.status === "geplant" && day >= now) open += e.plannedMin ?? 0;
    }
    return { day, done, open, total: CATEGORIES.reduce((n, c) => n + done[c], 0) };
  });
  const max = Math.max(150, ...days.map((d) => d.total + d.open));
  return (
    <div className="weekbars" role={onPick ? "group" : "list"} aria-label="Tage der Woche">
      {days.map((d) => {
        const label = `${weekdayShort(d.day)}: ${d.total ? `${hm(d.total)} Stunden trainiert` : "nichts trainiert"}${d.open ? `, ${hm(d.open)} geplant` : ""}`;
        const inner = (
          <>
            <span className="weekbars__col" aria-hidden="true">
              {d.open > 0 && <span className="weekbars__open" style={{ height: `${(d.open / max) * 100}%` }} />}
              {CATEGORIES.map((c) => (d.done[c] > 0 ? <span key={c} data-cat={c} className="weekbars__seg" style={{ height: `${(d.done[c] / max) * 100}%` }} /> : null))}
            </span>
            <span className="weekbars__day">{weekdayShort(d.day)}</span>
          </>
        );
        const props = { className: "weekbars__item", "data-today": d.day === now || undefined, "data-picked": d.day === picked || undefined, "aria-label": label };
        return onPick ? (
          <button key={d.day} type="button" {...props} onClick={() => onPick(d.day)}>
            {inner}
          </button>
        ) : (
          <div key={d.day} role="listitem" {...props}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

function WeekTile({ now }: { now: Day }) {
  const doc = useStore((s) => s.doc);
  const map = useDayMap(now);
  const { go, setWeek } = useUI();
  const monday = weekStart(now);
  const sum = sumWeek(monday, map, now);
  const target = weekTarget(doc, monday);
  const goal = target ?? (sum.doneMin + sum.openMin || null);
  return (
    <button
      type="button"
      className="tile"
      onClick={() => {
        setWeek(monday);
        go("woche");
      }}
      aria-label={`Diese Woche: ${hm(sum.doneMin)} Stunden${goal ? ` von ${hours1(goal)}` : ""} trainiert, ${sum.sessions} ${sum.sessions === 1 ? "Training" : "Trainings"}. Woche öffnen`}
    >
      <div className="tile__head">
        <h2 className="eyebrow">Diese Woche</h2>
        <span className="t-footnote t-2">
          {sum.sessions} {sum.sessions === 1 ? "Training" : "Trainings"}
        </span>
      </div>
      <div className="weektile">
        <div className="stat">
          <span className="stat__value">
            {hm(sum.doneMin)}
            {" "}
            <small>{goal ? `von ${hours1(goal)} h` : "h"}</small>
          </span>
          <span className="stat__label">{sum.openMin > 0 ? `${hm(sum.openMin)} h noch geplant` : target ? (phaseAt(phases(doc), addDays(monday, 3)) ? "Wochenziel der Phase" : "Deine übliche Woche") : "trainiert"}</span>
        </div>
        <WeekBars monday={monday} now={now} map={map} />
      </div>
    </button>
  );
}

function RecoveryTile({ now }: { now: Day }) {
  const recovery = useStore((s) => s.ext.recovery);
  const latest = [...recovery].reverse().find((r) => r.recovery !== null && r.day >= addDays(now, -1) && r.day <= now);
  if (!latest || latest.recovery === null) return null;
  const tone = latest.recovery >= 67 ? "good" : latest.recovery >= 34 ? "warn" : "bad";
  const word = tone === "good" ? "Bereit" : tone === "warn" ? "Mittel" : "Erholung nötig";
  return (
    <section className="tile" aria-label="Erholung">
      <div className="tile__head">
        <h2 className="eyebrow">Erholung {latest.day === now ? "heute" : "gestern"}</h2>
        <span className="t-footnote t-2">Daten von WHOOP</span>
      </div>
      <div className="stats">
        <div className="stat">
          <span className="stat__value" data-tone={tone}>
            {latest.recovery}
            {" "}
            <small>%</small>
          </span>
          <span className="stat__label">{word}</span>
        </div>
        {latest.sleepMin !== null && (
          <div className="stat">
            <span className="stat__value">{hm(latest.sleepMin)}</span>
            <span className="stat__label">Schlaf</span>
          </div>
        )}
        {latest.hrvMs !== null && (
          <div className="stat">
            <span className="stat__value">
              {Math.round(latest.hrvMs)}
              {" "}
              <small>ms</small>
            </span>
            <span className="stat__label">HRV</span>
          </div>
        )}
      </div>
    </section>
  );
}

function DayList({ title, day, entries, emptyTitle, emptyText }: { title: string; day: Day; entries: Entry[]; emptyTitle?: string; emptyText?: string }) {
  const { open } = useUI();
  const planned = entries.reduce((n, e) => n + (e.status === "ausgefallen" ? 0 : (e.doneMin ?? e.plannedMin ?? 0)), 0);
  if (!entries.length && !emptyTitle) return null;
  return (
    <section>
      <div className="section-head">
        <h2 className="t-title3">{title}</h2>
        {entries.length > 0 && <span className="t-subhead t-2 num">{hm(planned)} h</span>}
      </div>
      <div className="tile tile--flush">
        {entries.length ? (
          <ul className="rows rows--inset">
            {entries.map((e) => (
              <EntryRow key={e.key} entry={e} />
            ))}
          </ul>
        ) : (
          <div className="empty">
            <p className="t-headline">{emptyTitle}</p>
            <p className="t-subhead">{emptyText}</p>
            <button type="button" className="link" onClick={() => open({ kind: "session", day })}>
              <Icon name="plus" />
              Training eintragen
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function Today() {
  const now = useToday();
  const map = useDayMap(now);
  const demo = useStore((s) => s.demo);
  const name = useStore((s) => s.doc.profile.name);
  const tomorrow = addDays(now, 1);
  const todays = map.get(now) ?? [];
  const yesterdayOpen = (map.get(addDays(now, -1)) ?? []).filter((e) => e.status === "offen");
  const usage = CATEGORIES.filter((c) => todays.some((e) => e.category === c)).map((c) => CATEGORY_LABEL[c]);

  return (
    <main className="screen" tabIndex={-1} data-screen="heute">
      <Toolbar title="Heute" />
      <header className="screen__head">
        <div>
          <p className="t-subhead t-2">{dayLong(now)}</p>
          <h1 className="t-large">{name ? `Hoi ${name}` : "Heute"}</h1>
        </div>
      </header>

      <div className="today">
        <div className="today__hero">
          <Stretch now={now} />
        </div>
        <div className="today__main stack stack--lg">
          {demo && (
            <div className="banner" role="note">
              <span className="grow">Das ist eine erfundene Saison zum Ausprobieren.</span>
              <button type="button" className="btn" onClick={() => actions.endDemo()}>
                Entfernen
              </button>
            </div>
          )}
          <DayList title={usage.length ? `Heute: ${usage.join(" und ")}` : "Heute"} day={now} entries={todays} emptyTitle="Heute steht nichts an" emptyText="Ein freier Tag gehört zum Plan." />
          {yesterdayOpen.length > 0 && <DayList title="Gestern noch offen" day={addDays(now, -1)} entries={yesterdayOpen} />}
          <DayList title="Morgen" day={tomorrow} entries={map.get(tomorrow) ?? []} />
        </div>
        <div className="today__side stack">
          <WeekTile now={now} />
          <RecoveryTile now={now} />
        </div>
      </div>
    </main>
  );
}
