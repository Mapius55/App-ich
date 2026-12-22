// Form: how the training adds up. The load curve (Fitness, Ermüdung, Form), the weeks in hours, the
// mix of sports, results. All of it is computed on the device from what is in the calendar.
import { useId, useMemo, useState } from "react";
import { addDays, dayMonth, dayMonthLong, dayRange, hm, hours1, isoWeek, MONTHS_SHORT, toDate, weekStart } from "../lib/dates";
import { formWord, loadCurve, races, sumWeek, weekStreak, weekTarget, type LoadPoint, type WeekSum } from "../lib/metrics";
import { CATEGORIES, CATEGORY_LABEL } from "../lib/sports";
import { useDayMap, useEntries, useStore, useToday } from "../lib/store";
import type { Day, Race } from "../lib/types";
import { Segmented } from "../ui/controls";
import { Toolbar, useUI } from "../ui/Shell";
import { useWidth } from "../ui/useWidth";
import { resultLine } from "./Year";

type Range = "6w" | "3m" | "1j";
const RANGE_DAYS: Record<Range, number> = { "6w": 41, "3m": 90, "1j": 363 };
const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: "6w", label: "6 Wochen" },
  { value: "3m", label: "3 Monate" },
  { value: "1j", label: "1 Jahr" },
];

const STEPS = [10, 20, 30, 40, 50, 60, 80, 100, 120, 160, 200, 240, 300, 400, 500, 600, 800, 1000];
const niceMax = (v: number): number => STEPS.find((s) => s >= v) ?? Math.ceil(v / 500) * 500;
const round = (v: number) => Math.round(v);
const signed = (v: number) => (Math.round(v) > 0 ? `+${Math.round(v)}` : `${Math.round(v)}`.replace("-", "−"));

/** index of the point under a pointer, from its x inside the plot */
function useScrub(count: number) {
  const [at, setAt] = useState<number | null>(null);
  const pick = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const t = (e.clientX - box.left) / Math.max(1, box.width);
    setAt(Math.min(count - 1, Math.max(0, Math.round(t * (count - 1)))));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Escape" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    if (e.key === "Escape") return setAt(null);
    if (e.key === "Home") return setAt(0);
    if (e.key === "End") return setAt(count - 1);
    setAt((i) => Math.min(count - 1, Math.max(0, (i ?? count - 1) + (e.key === "ArrowLeft" ? -1 : 1))));
  };
  return { at, setAt, pick, onKey };
}

// ---------- the load curve ----------

function LoadChart({ points, raceList, now }: { points: LoadPoint[]; raceList: Race[]; now: Day }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const clip = useId();
  const n = points.length;
  const scrub = useScrub(n);
  const shown = points[scrub.at ?? n - 1];

  const PAD_L = 2;
  const PAD_R = 34;
  const TOP = 10;
  const H1 = 150;
  const GAP = 30;
  const H2 = 62;
  const AXIS = 24;
  const height = TOP + H1 + GAP + H2 + AXIS;
  const innerW = Math.max(10, width - PAD_L - PAD_R);
  const x = (i: number) => PAD_L + (n <= 1 ? 0 : (i / (n - 1)) * innerW);
  const top = niceMax(Math.max(20, ...points.map((p) => Math.max(p.fitness, p.fatigue))) * 1.04);
  const y1 = (v: number) => TOP + H1 - (Math.min(v, top) / top) * H1;
  const span = niceMax(Math.max(10, ...points.map((p) => Math.abs(p.form))));
  const zero = TOP + H1 + GAP + H2 / 2;
  const y2 = (v: number) => zero - (Math.max(-span, Math.min(span, v)) / span) * (H2 / 2);

  const path = (get: (p: LoadPoint) => number, y: (v: number) => number) => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(get(p)).toFixed(1)}`).join(" ");
  const fitness = path((p) => p.fitness, y1);
  const fatigue = path((p) => p.fatigue, y1);
  const form = path((p) => p.form, y2);
  const last = x(n - 1).toFixed(1);
  const first = x(0).toFixed(1);

  // month starts (or Mondays in a short range), far enough apart to read
  const ticks: { x: number; label: string }[] = [];
  const short = n <= 60;
  points.forEach((p, i) => {
    const d = toDate(p.day);
    const hit = short ? d.getDay() === 1 : d.getDate() === 1;
    if (!hit) return;
    const px = x(i);
    if (ticks.length && px - ticks[ticks.length - 1].x < (short ? 62 : 38)) return;
    if (px > PAD_L + innerW - 24) return;
    ticks.push({ x: px, label: short ? dayMonth(p.day) : MONTHS_SHORT[d.getMonth()] });
  });

  const index = new Map(points.map((p, i) => [p.day, i]));
  const gates = raceList.map((r) => ({ race: r, i: index.get(r.day) })).filter((g): g is { race: Race; i: number } => g.i !== undefined);
  const raceToday = raceList.find((r) => r.day <= shown.day && (r.endDay ?? r.day) >= shown.day);
  const word = formWord(shown.form);
  const sx = x(scrub.at ?? n - 1);

  return (
    <div className="chart">
      <div className="chart__read" aria-live="off">
        <div className="chart__when">
          <span className="t-footnote t-2">{shown.day === now ? "Heute" : dayMonthLong(shown.day, toDate(shown.day).getFullYear() !== toDate(now).getFullYear())}</span>
          {raceToday && <span className="pill">{raceToday.title}</span>}
        </div>
        <dl className="chart__keys">
          <div>
            <dt>
              <span className="key key--fitness" />
              Fitness
            </dt>
            <dd className="num">{round(shown.fitness)}</dd>
          </div>
          <div>
            <dt>
              <span className="key key--fatigue" />
              Ermüdung
            </dt>
            <dd className="num">{round(shown.fatigue)}</dd>
          </div>
          <div>
            <dt>
              <span className="key key--form" />
              Form
            </dt>
            <dd className="num">{signed(shown.form)}</dd>
          </div>
        </dl>
      </div>

      <div ref={ref} className="chart__plot">
        {width > 0 && (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="slider"
            tabIndex={0}
            onKeyDown={scrub.onKey}
            onBlur={() => scrub.setAt(null)}
            aria-label="Belastungskurve, mit den Pfeiltasten Tag für Tag"
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={n - 1}
            aria-valuenow={scrub.at ?? n - 1}
            aria-valuetext={`${shown.day === now ? "Heute" : dayMonthLong(shown.day)}: Fitness ${round(shown.fitness)}, Ermüdung ${round(shown.fatigue)}, Form ${signed(shown.form)}, ${word.word}`}
          >
            <defs>
              <clipPath id={`${clip}-up`}>
                <rect x={0} y={TOP + H1 + GAP - 2} width={width} height={H2 / 2 + 2} />
              </clipPath>
              <clipPath id={`${clip}-down`}>
                <rect x={0} y={zero} width={width} height={H2 / 2 + 2} />
              </clipPath>
              <linearGradient id={`${clip}-fade`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--accent)" stopOpacity="0.26" />
                <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((t) => (
              <g key={t}>
                <line className="chart__grid" x1={PAD_L} x2={PAD_L + innerW} y1={y1(top * t)} y2={y1(top * t)} />
                <text className="chart__tick" x={width - 2} y={y1(top * t) + 4} textAnchor="end">
                  {round(top * t)}
                </text>
              </g>
            ))}
            <line className="chart__grid chart__grid--zero" x1={PAD_L} x2={PAD_L + innerW} y1={zero} y2={zero} />
            <text className="chart__tick" x={width - 2} y={y2(span) + 8} textAnchor="end">
              +{span}
            </text>
            <text className="chart__tick" x={width - 2} y={y2(-span)} textAnchor="end">
              −{span}
            </text>
            <text className="chart__panel" x={PAD_L} y={TOP + H1 + GAP - 9}>
              Form
            </text>

            {ticks.map((t) => (
              <g key={t.x}>
                <line className="chart__grid chart__grid--x" x1={t.x} x2={t.x} y1={TOP} y2={TOP + H1 + GAP + H2} />
                <text className="chart__tick" x={t.x + 4} y={height - 6}>
                  {t.label}
                </text>
              </g>
            ))}

            {gates.map(({ race, i }) => {
              // the race is named on its line; near the right edge the name stands to the left of it
              const flip = x(i) > PAD_L + innerW - 110;
              const name = race.title.length > 18 ? `${race.title.slice(0, 17)}…` : race.title;
              return (
                <g key={race.id} className="chart__gate" data-prio={race.priority}>
                  <line x1={x(i)} x2={x(i)} y1={TOP} y2={TOP + H1 + GAP + H2} />
                  <rect x={x(i) - 2.5} y={TOP + H1 + 5} width={5} height={13} rx={2.5} />
                  <text className="chart__gatename" x={x(i) + (flip ? -5 : 5)} y={TOP + 9} textAnchor={flip ? "end" : "start"}>
                    {name}
                  </text>
                </g>
              );
            })}

            <path className="chart__area" d={`${fitness} L${last} ${y1(0)} L${first} ${y1(0)} Z`} fill={`url(#${clip}-fade)`} />
            <path className="chart__line chart__line--fatigue" d={fatigue} />
            <path className="chart__line chart__line--fitness" d={fitness} />

            <path className="chart__form chart__form--up" d={`${form} L${last} ${zero} L${first} ${zero} Z`} clipPath={`url(#${clip}-up)`} />
            <path className="chart__form chart__form--down" d={`${form} L${last} ${zero} L${first} ${zero} Z`} clipPath={`url(#${clip}-down)`} />
            <path className="chart__line chart__line--form" d={form} />

            <line className="chart__cross" data-on={scrub.at !== null || undefined} x1={sx} x2={sx} y1={TOP - 4} y2={TOP + H1 + GAP + H2} />
            <circle className="chart__dot chart__dot--fatigue" cx={sx} cy={y1(shown.fatigue)} r={4} />
            <circle className="chart__dot chart__dot--fitness" cx={sx} cy={y1(shown.fitness)} r={5} />
            <circle className="chart__dot chart__dot--form" cx={sx} cy={y2(shown.form)} r={4} />

            <rect
              className="chart__hit"
              x={PAD_L}
              y={0}
              width={innerW}
              height={height - AXIS}
              onPointerDown={scrub.pick}
              onPointerMove={scrub.pick}
              onPointerLeave={() => scrub.setAt(null)}
              onPointerUp={(e) => e.pointerType !== "mouse" && scrub.setAt(null)}
            />
          </svg>
        )}
      </div>
    </div>
  );
}

// ---------- hours per week ----------

interface WeekBar extends WeekSum {
  target: number | null;
}

function WeeksChart({ weeks, now }: { weeks: WeekBar[]; now: Day }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const clip = useId();
  const { go, setWeek } = useUI();
  const n = weeks.length;
  // a tap or the keyboard chooses a week and it stays chosen; the pointer only looks
  const [picked, setPicked] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const at = hover ?? picked ?? n - 1;
  const shown = weeks[Math.min(at, n - 1)];
  const thisWeek = weekStart(now);

  const PAD_R = 34;
  const TOP = 10;
  const H = 132;
  const AXIS = 24;
  const height = TOP + H + AXIS;
  const innerW = Math.max(10, width - PAD_R);
  const slot = innerW / n;
  const barW = Math.max(6, Math.min(24, slot * 0.6));
  const topMin = Math.max(120, ...weeks.map((w) => Math.max(w.doneMin + w.openMin, w.target ?? 0)));
  const topH = [2, 4, 6, 8, 10, 12, 16, 20, 24, 30, 40].find((h) => h * 60 >= topMin) ?? Math.ceil(topMin / 600) * 10;
  const y = (min: number) => TOP + H - (Math.min(min, topH * 60) / (topH * 60)) * H;

  const label = (w: WeekBar) => `KW ${isoWeek(w.monday).week} · ${dayRange(w.monday, addDays(w.monday, 6))}`;
  const total = (w: WeekBar) => `${hm(w.doneMin)} h${w.target ? ` von ${hours1(w.target)} h` : ""}`;

  return (
    <div className="chart">
      <div className="chart__read">
        <div className="chart__when">
          <span className="t-footnote t-2">{shown.monday === thisWeek ? `Diese Woche · ${dayRange(shown.monday, addDays(shown.monday, 6))}` : label(shown)}</span>
          <button
            type="button"
            className="link"
            onClick={() => {
              setWeek(shown.monday);
              go("woche");
            }}
          >
            Woche öffnen
          </button>
        </div>
        <div className="chart__total">
          <span className="num">{hm(shown.doneMin)}</span>
          <span className="t-footnote t-2">
            {shown.target ? `von ${hours1(shown.target)} h Ziel` : "Stunden"}
            {shown.sessions ? ` · ${shown.sessions} ${shown.sessions === 1 ? "Training" : "Trainings"}` : ""}
          </span>
        </div>
      </div>

      <div ref={ref} className="chart__plot">
        {width > 0 && (
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Stunden pro Woche, nach Sportart gestapelt">
            {[0, 0.5, 1].map((t) => (
              <g key={t}>
                <line className={`chart__grid${t === 0 ? " chart__grid--zero" : ""}`} x1={0} x2={innerW} y1={y(topH * 60 * t)} y2={y(topH * 60 * t)} />
                <text className="chart__tick" x={width - 2} y={y(topH * 60 * t) + 4} textAnchor="end">
                  {topH * t} h
                </text>
              </g>
            ))}
            {weeks.map((w, i) => {
              const cx = slot * i + slot / 2;
              const x0 = cx - barW / 2;
              let acc = 0;
              const segs = CATEGORIES.filter((c) => w.done[c] > 0).map((c) => {
                const from = acc;
                acc += w.done[c];
                return { c, y0: y(from), y1: y(acc) };
              });
              const openTop = w.openMin > 0 ? y(acc + w.openMin) : null;
              const stackTop = Math.min(openTop ?? y(acc), y(acc));
              const on = at === i && (hover !== null || picked !== null);
              return (
                <g key={w.monday} className="chart__week" data-on={on || undefined} data-now={w.monday === thisWeek || undefined}>
                  <clipPath id={`${clip}-${i}`}>
                    <rect x={x0} y={stackTop} width={barW} height={TOP + H - stackTop + 8} rx={Math.min(4, barW / 2)} />
                  </clipPath>
                  <g clipPath={`url(#${clip}-${i})`}>
                    {openTop !== null && <rect className="chart__open" x={x0} y={openTop} width={barW} height={Math.max(0, y(acc) - openTop - (acc > 0 ? 2 : 0))} />}
                    {segs.map((s, k) => (
                      <rect
                        key={s.c}
                        className="chart__seg"
                        data-cat={s.c}
                        x={x0}
                        y={s.y1 + (k < segs.length - 1 || openTop !== null ? 2 : 0)}
                        width={barW}
                        height={Math.max(0.5, s.y0 - s.y1 - (k < segs.length - 1 || openTop !== null ? 2 : 0))}
                      />
                    ))}
                  </g>
                  {w.target !== null && <line className="chart__target" x1={x0 - 4} x2={x0 + barW + 4} y1={y(w.target)} y2={y(w.target)} />}
                  <text className="chart__tick chart__tick--x" x={cx} y={height - 6} textAnchor="middle">
                    {n > 14 && i % 2 === 1 ? "" : `${i === 0 ? "KW " : ""}${isoWeek(w.monday).week}`}
                  </text>
                  <rect
                    className="chart__hit"
                    x={slot * i}
                    y={0}
                    width={slot}
                    height={height}
                    tabIndex={i === (picked ?? n - 1) ? 0 : -1}
                    role="button"
                    aria-label={`${label(w)}: ${total(w)}`}
                    aria-pressed={picked === i}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                    onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
                    onClick={() => {
                      setPicked(i);
                      setHover(null);
                    }}
                    onFocus={() => setPicked(i)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setWeek(w.monday);
                        go("woche");
                        return;
                      }
                      const to = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
                      if (to < 0 || to >= n) return;
                      e.preventDefault();
                      (e.currentTarget.ownerSVGElement?.querySelectorAll<SVGRectElement>(".chart__hit")[to] as SVGRectElement | undefined)?.focus();
                    }}
                  />
                </g>
              );
            })}
          </svg>
        )}
      </div>

      <div className="legend">
        {CATEGORIES.map((c) => (
          <span key={c} className="legend__item" data-cat={c}>
            <span className="swatch" />
            {CATEGORY_LABEL[c]}
            {shown.done[c] > 0 && <span className="num">{hm(shown.done[c])}</span>}
          </span>
        ))}
        <span className="legend__item">
          <span className="swatch swatch--line" />
          Ziel
        </span>
      </div>

      <div className="vh">
        <table>
          <caption>Stunden pro Woche</caption>
          <thead>
            <tr>
              <th scope="col">Woche</th>
              {CATEGORIES.map((c) => (
                <th key={c} scope="col">
                  {CATEGORY_LABEL[c]}
                </th>
              ))}
              <th scope="col">Total</th>
              <th scope="col">Ziel</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.monday}>
                <th scope="row">{label(w)}</th>
                {CATEGORIES.map((c) => (
                  <td key={c}>{hm(w.done[c])}</td>
                ))}
                <td>{hm(w.doneMin)}</td>
                <td>{w.target ? hm(w.target) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- the screen ----------

export function Form() {
  const now = useToday();
  const doc = useStore((s) => s.doc);
  const recovery = useStore((s) => s.ext.recovery);
  const account = useStore((s) => s.account);
  const cloudAvailable = useStore((s) => s.cloudAvailable);
  const entries = useEntries(now);
  const map = useDayMap(now);
  const { open, wide } = useUI();
  const [range, setRange] = useState<Range>("3m");

  const raceList = races(doc);
  const points = useMemo(() => loadCurve(entries, addDays(now, -RANGE_DAYS[range]), now), [entries, now, range]);
  const current = points[points.length - 1];
  const weekAgo = points[Math.max(0, points.length - 8)];
  const word = formWord(current.form);
  const trend = current.fitness - weekAgo.fitness;

  const weeks = useMemo<WeekBar[]>(() => {
    const count = wide ? 16 : 12;
    const first = addDays(weekStart(now), -(count - 1) * 7);
    return Array.from({ length: count }, (_, i) => {
      const monday = addDays(first, i * 7);
      return { ...sumWeek(monday, map, now), target: weekTarget(doc, monday) };
    });
  }, [map, doc, now, wide]);

  const month = useMemo(() => {
    const from = addDays(now, -27);
    const mix = { wasser: 0, kraft: 0, ausdauer: 0, anderes: 0 };
    let sessions = 0;
    let minutes = 0;
    let load = 0;
    for (const e of entries) {
      if (e.day < from || e.day > now || e.status !== "erledigt") continue;
      mix[e.category] += e.doneMin ?? 0;
      minutes += e.doneMin ?? 0;
      load += e.load ?? 0;
      sessions += 1;
    }
    return { mix, sessions, minutes, load };
  }, [entries, now]);

  const year = useMemo(() => {
    const y = toDate(now).getFullYear();
    let minutes = 0;
    let km = 0;
    for (const e of entries) {
      if (e.status !== "erledigt" || toDate(e.day).getFullYear() !== y) continue;
      minutes += e.doneMin ?? 0;
      if (e.category === "wasser") km += e.distanceKm ?? 0;
    }
    return { y, minutes, km };
  }, [entries, now]);

  const streak = weekStreak(map, now).weeks;
  const hasData = entries.some((e) => e.status === "erledigt");
  const past = raceList
    .filter((r) => (r.endDay ?? r.day) < now)
    .slice(-4)
    .reverse();
  const days = recovery.filter((r) => r.recovery !== null && r.day > addDays(now, -14) && r.day <= now);
  const avgRecovery = days.length ? Math.round(days.reduce((n, r) => n + (r.recovery ?? 0), 0) / days.length) : null;

  return (
    <main className="screen" tabIndex={-1} data-screen="form">
      <Toolbar title="Form" />
      <header className="screen__head">
        <div>
          <p className="t-subhead t-2">Was dein Training ergibt</p>
          <h1 className="t-large">Form</h1>
        </div>
      </header>

      {!hasData ? (
        <div className="tile">
          <div className="empty">
            <p className="t-headline">Noch nichts zu zeigen</p>
            <p className="t-subhead">Sobald Trainings erledigt sind, wachsen hier Fitness, Ermüdung und Form.</p>
            <div className="btnrow btnrow--center">
              <button type="button" className="btn btn--prominent" onClick={() => open({ kind: "session", day: now })}>
                Training eintragen
              </button>
              {cloudAvailable && !account && (
                <button type="button" className="btn" onClick={() => open({ kind: "profile", login: true })}>
                  Anmelden
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="formgrid">
          <section className="tile formgrid__wide" aria-label="Belastungskurve">
            <div className="formhead">
              <div>
                <h2 className="eyebrow">Jetzt</h2>
                <p className="formhead__word" data-tone={word.tone}>
                  {word.word}
                </p>
                <p className="t-subhead t-2">{word.hint}</p>
              </div>
              <Segmented label="Zeitraum" value={range} options={RANGE_OPTIONS} onChange={setRange} />
            </div>
            <LoadChart points={points} raceList={raceList} now={now} />
            <details className="explain">
              <summary>Wie das gerechnet wird</summary>
              <p>
                Jedes Training bekommt eine Belastung: Minuten mal Anstrengung (RPE). Fitness ist der Schnitt der letzten 42 Tage, Ermüdung der letzten 7 Tage. Form ist Fitness minus Ermüdung von gestern: über null bist du frisch, darunter im
                Aufbau. Fitness {trend >= 0.5 ? `ist in einer Woche um ${round(trend)} gestiegen` : trend <= -0.5 ? `ist in einer Woche um ${round(-trend)} gesunken` : "hält sich seit einer Woche"}.
              </p>
            </details>
          </section>

          <section className="tile formgrid__wide" aria-label="Stunden pro Woche">
            <div className="tile__head">
              <h2 className="eyebrow">Stunden pro Woche</h2>
            </div>
            <WeeksChart weeks={weeks} now={now} />
          </section>

          <section className="tile" aria-label="Die letzten vier Wochen">
            <div className="tile__head">
              <h2 className="eyebrow">Letzte 4 Wochen</h2>
              <span className="t-footnote t-2">
                {month.sessions} {month.sessions === 1 ? "Training" : "Trainings"}
              </span>
            </div>
            <div
              className="mix"
              role="img"
              aria-label={CATEGORIES.filter((c) => month.mix[c] > 0)
                .map((c) => `${CATEGORY_LABEL[c]} ${Math.round((month.mix[c] / Math.max(1, month.minutes)) * 100)} Prozent`)
                .join(", ")}
            >
              {CATEGORIES.filter((c) => month.mix[c] > 0).map((c) => (
                <span key={c} data-cat={c} style={{ flexGrow: month.mix[c] }} />
              ))}
            </div>
            <ul className="mixlist">
              {CATEGORIES.filter((c) => month.mix[c] > 0).map((c) => (
                <li key={c} data-cat={c}>
                  <span className="swatch" />
                  <span className="grow">{CATEGORY_LABEL[c]}</span>
                  <span className="num">{hm(month.mix[c])} h</span>
                  <span className="num t-2 mixlist__pct">{Math.round((month.mix[c] / Math.max(1, month.minutes)) * 100)} %</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="tile" aria-label="Konstanz">
            <div className="tile__head">
              <h2 className="eyebrow">Konstanz</h2>
            </div>
            <div className="stats stats--grid">
              <div className="stat">
                <span className="stat__value">
                  {streak}
                  {" "}
                  <small>{streak === 1 ? "Woche" : "Wochen"}</small>
                </span>
                <span className="stat__label">in Folge mit 3 oder mehr Trainings</span>
              </div>
              <div className="stat">
                <span className="stat__value">
                  {hm(month.minutes / 4)}
                  {" "}
                  <small>h</small>
                </span>
                <span className="stat__label">pro Woche im Schnitt</span>
              </div>
              <div className="stat">
                <span className="stat__value">
                  {Math.round(year.minutes / 60)}
                  {" "}
                  <small>h</small>
                </span>
                <span className="stat__label">trainiert im Jahr {year.y}</span>
              </div>
              {year.km >= 1 && (
                <div className="stat">
                  <span className="stat__value">
                    {Math.round(year.km)}
                    {" "}
                    <small>km</small>
                  </span>
                  <span className="stat__label">auf dem Wasser</span>
                </div>
              )}
            </div>
          </section>

          {days.length >= 3 && avgRecovery !== null && (
            <section className="tile" aria-label="Erholung der letzten 14 Tage">
              <div className="tile__head">
                <h2 className="eyebrow">Erholung · 14 Tage</h2>
                <span className="t-footnote t-2">Daten von WHOOP</span>
              </div>
              <div className="stat">
                <span className="stat__value">
                  {avgRecovery}
                  {" "}
                  <small>% im Schnitt</small>
                </span>
              </div>
              <div className="spark" role="img" aria-label={`Erholung pro Tag, zuletzt ${days[days.length - 1].recovery} Prozent`}>
                {Array.from({ length: 14 }, (_, i) => {
                  const day = addDays(now, i - 13);
                  const r = days.find((d) => d.day === day);
                  return <span key={day} data-now={day === now || undefined} data-empty={!r || undefined} style={{ height: `${r?.recovery ?? 4}%` }} title={r ? `${dayMonth(day)}: ${r.recovery} %` : undefined} />;
                })}
              </div>
            </section>
          )}

          <section className="tile" aria-label="Resultate">
            <div className="tile__head">
              <h2 className="eyebrow">Resultate</h2>
              <button type="button" className="link" onClick={() => open({ kind: "season" })}>
                Saison
              </button>
            </div>
            {past.length ? (
              <ul className="rows">
                {past.map((r) => {
                  const line = resultLine(r);
                  return (
                    <li key={r.id}>
                      <button type="button" className="resultrow" onClick={() => open({ kind: "race", id: r.id })}>
                        <span className="pole" data-prio={r.priority} aria-hidden="true" />
                        <span className="grow">
                          <span className="t-headline">{r.title}</span>
                          <span className="t-footnote t-2">
                            {dayMonth(r.day)} · {r.priority}-Rennen · {line ?? "Resultat eintragen"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="t-subhead t-2">Nach dem ersten Rennen stehen hier Rang und Laufzeit.</p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
