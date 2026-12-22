// Jahr: the season as a river seen from above. One week is one step downstream, the water is as wide
// as the hours trained, races are gates, today is where the boat is.
import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, dayMonth, dayRange, daysBetween, hm, hours1, isoWeek, MONTHS_SHORT, relativeDay, toDate, weekStart } from "../lib/dates";
import { camps, looseRaces, phaseAt, phases, races } from "../lib/metrics";
import { labelsEnd, riverGeometry, riverWeeks, spreadLabels, type RiverWeek } from "../lib/river";
import { timeLabel } from "../sheets/RaceSheet";
import { CATEGORIES, CATEGORY_LABEL, PHASE_LABEL } from "../lib/sports";
import { useDayMap, useEntries, useStore, useToday } from "../lib/store";
import type { Camp, Day, Phase, Race } from "../lib/types";
import { glide } from "../ui/glide";
import { typeScale } from "../ui/typeScale";
import { Icon } from "../ui/Icon";
import { Boat, Gate, PhaseCuts, poleLength, RiverArt } from "../ui/River";
import { ToolButton, Toolbar, useUI } from "../ui/Shell";
import { useWidth } from "../ui/useWidth";

type Label = { kind: "race"; id: string; at: number; height: number; race: Race; n: number } | { kind: "phase"; id: string; at: number; height: number; phase: Phase } | { kind: "camp"; id: string; at: number; height: number; camp: Camp };

export function resultLine(race: Race): string | null {
  const r = race.result;
  if (!r) return null;
  // only a run with a time counts: penalties alone are not a result
  const best = (r.runs ?? []).filter((run) => (run.time ?? 0) > 0).map((run) => (run.time ?? 0) + (run.penalties ?? 0));
  const parts: string[] = [];
  if (r.rank) parts.push(`Rang ${r.rank}`);
  if (best.length) parts.push(timeLabel(Math.min(...best)));
  return parts.length ? parts.join(" · ") : null;
}

let placed = false;

export function Year() {
  const now = useToday();
  const doc = useStore((s) => s.doc);
  const map = useDayMap(now);
  const entries = useEntries(now);
  const { open, go, setWeek, wide } = useUI();
  const [ref, width] = useWidth<HTMLDivElement>();

  const raceList = races(doc);
  const phaseList = phases(doc);
  const campList = camps(doc);

  const { from, to } = useMemo(() => {
    const firsts = [addDays(now, -12 * 7), entries[0]?.day, phaseList[0]?.start, raceList[0]?.day].filter((d): d is Day => !!d).sort();
    const lasts = [addDays(now, 26 * 7), phaseList.at(-1)?.end, raceList.at(-1) && addDays(raceList.at(-1)!.day, 21), entries.at(-1)?.day].filter((d): d is Day => !!d).sort();
    const from = firsts[0] < addDays(now, -60 * 7) ? addDays(now, -60 * 7) : firsts[0];
    const last = lasts[lasts.length - 1];
    return { from: weekStart(from), to: last > addDays(now, 90 * 7) ? addDays(now, 90 * 7) : last };
  }, [now, entries, phaseList, raceList]);

  // layout across: dates | (phases, on a wide window) | river | labels
  const narrow = width > 0 && width < 330;
  const STEP = wide ? 44 : 40;
  const phaseCol = wide ? 150 : 0;
  const dateW = wide ? 46 : narrow ? 28 : 36;
  const GUTTER = dateW + 18 + phaseCol;
  const riverZone = narrow ? 84 : Math.round(Math.min(300, Math.max(96, width * 0.35)));
  const meander = wide ? 16 : narrow ? 7 : 9;
  const axis = GUTTER + riverZone / 2;
  const labelX = GUTTER + riverZone + (wide ? 30 : narrow ? 14 : 24);
  const labelW = Math.max(60, width - labelX);
  // the line of the phases runs along the river's left side
  const tickX = dateW;
  const phaseX = GUTTER - 14;
  const maxWidth = riverZone - 2 * meander;
  const pxPerHour = maxWidth / 18;

  const { geo, weekList } = useMemo(() => {
    const weekList = riverWeeks(doc, map, from, to, now);
    return { weekList, geo: riverGeometry(weekList, { step: STEP, pxPerHour, minWidth: 5, maxWidth, meander, orient: "down", axis }) };
  }, [doc, map, from, to, now, maxWidth, pxPerHour, meander, axis, STEP]);

  // the week under the finger or the pointer: a small lens says what it holds
  const [pick, setPick] = useState<number | null>(null);
  const hovered = useRef<number | null>(null);
  useEffect(() => {
    if (pick === null) return;
    const clear = () => setPick(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && clear();
    window.addEventListener("scroll", clear, { passive: true, once: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", clear);
      window.removeEventListener("keydown", onKey);
    };
  }, [pick]);
  const openWeek = (i: number) => {
    setWeek(addDays(from, i * 7));
    go("woche");
  };

  const height = geo.length;
  const todayY = geo.along(now);
  const inRange = (d: Day) => d >= from && d <= to;

  const months = useMemo(() => {
    const out: { y: number; label: string; year: number | null }[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const date = toDate(d);
      if (date.getDate() === 1) out.push({ y: geo.along(d) - STEP / 14, label: MONTHS_SHORT[date.getMonth()], year: date.getMonth() === 0 ? date.getFullYear() : null });
    }
    return out;
  }, [from, to, geo, STEP]);

  // larger type needs taller labels, or their second lines print over each other
  const type = typeScale();
  const labels = useMemo(() => {
    const perYear = new Map<number, number>();
    const items: Label[] = [];
    for (const race of raceList) {
      const year = toDate(race.day).getFullYear();
      const n = (perYear.get(year) ?? 0) + 1;
      perYear.set(year, n);
      // a long name takes a second line
      const perLine = Math.max(6, Math.floor((labelW - 46) / (8.6 * type)));
      if (inRange(race.day)) items.push({ kind: "race", id: race.id, at: geo.along(race.day), height: Math.round((race.title.length > perLine ? 80 : 62) * type), race, n });
    }
    // beside a sidebar the phases have their own column; on a phone they share the one to the right
    if (!wide) for (const phase of phaseList) if (inRange(phase.start)) items.push({ kind: "phase", id: phase.id, at: geo.along(phase.start) - STEP / 14 + 18, height: Math.round(44 * type), phase });
    for (const camp of campList) if (inRange(camp.start)) items.push({ kind: "camp", id: camp.id, at: geo.along(camp.start) + 14, height: Math.round(44 * type), camp });
    return spreadLabels(items, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raceList, phaseList, campList, geo, from, to, labelW, wide, type]);
  const phaseLabels = useMemo(
    () => (wide ? spreadLabels(phaseList.filter((p) => inRange(p.start)).map((phase) => ({ id: phase.id, at: geo.along(phase.start) - STEP / 14 + 20, height: Math.round(44 * type), phase })), 4) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wide, phaseList, geo, from, to, type],
  );
  const cuts = phaseList.filter((p) => p.start > from && p.start <= to).map((p) => geo.along(p.start) - STEP / 14);
  // crowded labels are pushed downstream, in the worst case past the river's end: the view grows with them
  const full = Math.max(height, labelsEnd(labels) + 8, labelsEnd(phaseLabels) + 8);

  // open at today: the boat sits a third down the screen
  const jumpToToday = (smooth: boolean) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top + todayY - window.innerHeight * 0.36), behavior: smooth ? glide() : "auto" });
  };
  // only the first visit opens at today: after that the view comes back where it was left
  useEffect(() => {
    if (placed || !width) return;
    placed = true;
    jumpToToday(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const empty = raceList.length === 0 && phaseList.length === 0;
  // competitions that stand in the training plan but have no gate yet
  const suggest = useMemo(() => looseRaces(entries, raceList, now), [entries, raceList, now]);
  const weeks = Math.round(height / STEP);

  return (
    <main className="screen" tabIndex={-1} data-screen="jahr">
      <Toolbar title="Jahr">
        <ToolButton icon="locate" label="Zu heute springen" onClick={() => jumpToToday(true)} />
        {!wide && <ToolButton icon="list" label="Saison als Liste" onClick={() => open({ kind: "season" })} />}
      </Toolbar>
      <header className="screen__head">
        <div>
          <p className="t-subhead t-2">Breite = Stunden pro Woche</p>
          <h1 className="t-large">Jahr</h1>
        </div>
      </header>

      <div className="legend year__legend">
        {CATEGORIES.map((c) => (
          <span key={c} className="legend__item" data-cat={c}>
            <span className="swatch" />
            {CATEGORY_LABEL[c]}
          </span>
        ))}
        <span className="legend__item">
          <span className="swatch swatch--plan" />
          Plan
        </span>
        <span className="legend__item">
          <span className="pole pole--key" data-prio="A" />
          A-Rennen
        </span>
        <span className="legend__item">
          <span className="pole pole--key pole--short" data-prio="B" />B und C
        </span>
        {width > 0 && (
          <span className="legend__item">
            <span className="widthkey" style={{ width: Math.round(10 * pxPerHour) }} />
            10 h pro Woche
          </span>
        )}
      </div>

      {suggest.length > 0 && (
        <div className="banner banner--plain year__suggest" role="note">
          <span className="grow">
            <strong>{suggest[0].title}</strong> · {dayMonth(suggest[0].day)}
            <span className="banner__sub">
              Steht im Trainingsplan, noch nicht auf der Linie
              {suggest.length > 1 ? ` (und ${suggest.length - 1} ${suggest.length === 2 ? "weiteres Rennen" : "weitere Rennen"})` : ""}
            </span>
          </span>
          <button type="button" className="btn" onClick={() => open({ kind: "race", day: suggest[0].day, title: suggest[0].title })}>
            Tor setzen
          </button>
        </div>
      )}

      {empty && (
        <div className="tile year__empty">
          <p className="t-headline">Zeichne deine Saison</p>
          <p className="t-subhead t-2">Phasen geben dem Fluss seine Breite, Rennen setzen die Tore.</p>
          <div className="row" style={{ marginTop: 12, flexWrap: "wrap" }}>
            <button type="button" className="btn btn--prominent" onClick={() => open({ kind: "phase" })}>
              Phase eintragen
            </button>
            <button type="button" className="btn" onClick={() => open({ kind: "race" })}>
              Rennen eintragen
            </button>
          </div>
        </div>
      )}

      <div ref={ref} className="river" style={{ height: full }}>
        {width > 0 && (
          <>
            <svg className="river__svg" width={width} height={full} viewBox={`0 0 ${width} ${full}`} aria-hidden="true">
              {months.map((m) => (
                <line key={m.y} className="river__tick" x1={tickX} y1={m.y} x2={GUTTER + riverZone + 4} y2={m.y} />
              ))}
              {phaseList
                .filter((p) => p.end >= from && p.start <= to)
                .map((p) => {
                  const y1 = Math.max(0, geo.along(p.start) - STEP / 14) + 3;
                  const y2 = Math.min(height, geo.along(p.end) + STEP / 14) - 3;
                  const current = p.start <= now && now <= p.end;
                  return <line key={p.id} className="river__phase" data-current={current || undefined} x1={phaseX} y1={y1} x2={phaseX} y2={y2} />;
                })}
              {campList
                .filter((c) => c.end >= from && c.start <= to)
                .map((c) => {
                  const a1 = Math.max(0, geo.along(c.start) - STEP / 14);
                  const a2 = Math.min(height, geo.along(c.end) + STEP / 14);
                  const x = GUTTER + riverZone + 12;
                  return <line key={c.id} className="river__camp" data-kind={c.kind} x1={x} y1={a1 + 3} x2={x} y2={a2 - 3} />;
                })}
              <RiverArt geo={geo} until={inRange(now) ? todayY : undefined} />
              <PhaseCuts geo={geo} at={cuts} />
              {Array.from({ length: weeks }, (_, i) => (
                <rect
                  key={i}
                  className="river__week"
                  data-picked={pick === i || undefined}
                  x={GUTTER - 8}
                  y={i * STEP}
                  width={riverZone + 16}
                  height={STEP}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse") return;
                    hovered.current = i;
                    setPick(i);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== "mouse") return;
                    hovered.current = null;
                    setPick((p) => (p === i ? null : p));
                  }}
                  // with a mouse the lens is already there, so a click opens the week; a finger first calls the lens
                  onClick={() => (hovered.current === i || pick === i ? openWeek(i) : setPick(i))}
                />
              ))}
              {labels.map((l) => {
                // a hairline from where the label had to move to back to its day on the river
                const mid = l.top + l.height / 2;
                if (l.kind !== "race") return Math.abs(mid - l.at) > 14 ? <path key={l.id} className="river__lead" d={`M ${labelX - 12} ${l.at} L ${labelX - 4} ${mid}`} /> : null;
                const c = geo.centerAt(l.at);
                const x0 = c + Math.max(geo.halfWidthAt(l.at), 5) + 4 + poleLength(l.race.priority) + 3;
                return <path key={l.id} className="river__lead" d={`M ${x0} ${l.at} L ${Math.max(x0, labelX - 14)} ${l.at} L ${labelX - 4} ${mid}`} />;
              })}
              {raceList
                .filter((r) => inRange(r.day))
                .map((r) => (
                  <Gate key={r.id} geo={geo} along={geo.along(r.day)} priority={r.priority} done={(r.endDay ?? r.day) < now} />
                ))}
              {inRange(now) && (
                <>
                  {/* on the wide layout the line starts right of the phase column, so it never runs through a phase's name */}
                  <line className="river__today" x1={wide ? phaseX + 6 : tickX} y1={todayY} x2={GUTTER + riverZone + 4} y2={todayY} />
                  <Boat geo={geo} along={todayY} />
                </>
              )}
            </svg>

            {months.map((m) => (
              <div key={m.y} className="river__month-label" style={{ top: m.y + 4, width: tickX - 2 }}>
                {m.year && <strong className="num">{m.year}</strong>}
                <span>{m.label}</span>
              </div>
            ))}
            {inRange(now) && (
              <div className="river__today-label" style={{ top: todayY - 11 }}>
                Heute
              </div>
            )}

            {pick !== null && weekList[pick] && <WeekLens week={weekList[pick]} phase={phaseAt(phaseList, addDays(weekList[pick].monday, 3))} top={pick * STEP + STEP / 2} center={axis} width={width} onOpen={() => openWeek(pick)} />}

            {phaseLabels.length > 0 && (
              <ol className="river__labels river__labels--phases" style={{ left: dateW + 6, width: phaseX - dateW - 16 }}>
                {phaseLabels.map((l) => (
                  <li key={l.id} style={{ top: l.top, height: l.height }}>
                    <button type="button" className="rlabel rlabel--phase" data-current={(l.phase.start <= now && now <= l.phase.end) || undefined} aria-current={(l.phase.start <= now && now <= l.phase.end) || undefined} onClick={() => open({ kind: "phase", id: l.id })}>
                      <span className="rlabel__title">{l.phase.title || PHASE_LABEL[l.phase.kind]}</span>
                      <span className="rlabel__meta">
                        {l.phase.weeklyHours ? `${l.phase.weeklyHours} h` : PHASE_LABEL[l.phase.kind]} · bis {dayMonth(l.phase.end)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}

            <ol className="river__labels" style={{ left: labelX, width: labelW }}>
              {labels.map((l) => (
                <li key={l.id} style={{ top: l.top, height: l.height }}>
                  {l.kind === "race" && <RaceLabel race={l.race} n={l.n} now={now} onOpen={() => open({ kind: "race", id: l.id })} />}
                  {l.kind === "phase" && (
                    <button type="button" className="rlabel rlabel--phase" data-current={(l.phase.start <= now && now <= l.phase.end) || undefined} aria-current={(l.phase.start <= now && now <= l.phase.end) || undefined} onClick={() => open({ kind: "phase", id: l.id })}>
                      <span className="rlabel__title">{l.phase.title || PHASE_LABEL[l.phase.kind]}</span>
                      <span className="rlabel__meta">
                        {l.phase.weeklyHours ? `${l.phase.weeklyHours} h` : PHASE_LABEL[l.phase.kind]} · bis {dayMonth(l.phase.end)}
                      </span>
                    </button>
                  )}
                  {l.kind === "camp" && (
                    <button type="button" className="rlabel rlabel--camp" data-kind={l.camp.kind} onClick={() => open({ kind: "camp", id: l.id })}>
                      <span className="rlabel__title">
                        <Icon name={l.camp.kind === "lager" ? "tent" : "moon"} />
                        <span>{l.camp.title}</span>
                      </span>
                      <span className="rlabel__meta">{dayRange(l.camp.start, l.camp.end)}</span>
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </main>
  );
}

/** What one week of the river holds, in a small pane of glass over it. */
function WeekLens({ week, phase, top, center, width, onOpen }: { week: RiverWeek; phase: Phase | null; top: number; center: number; width: number; onOpen: () => void }) {
  const W = 216;
  const left = Math.min(Math.max(8, center - W / 2), Math.max(8, width - W - 8));
  const done = hm(week.doneMin);
  const plan = hours1(week.planMin);
  const what = week.when === "future" ? (week.planMin ? `${plan} h geplant` : "nichts geplant") : week.planMin ? `${done} von ${plan} h` : `${done} h`;
  return (
    <button type="button" className="lens glass glass--thick" style={{ top: top - 26, left, width: W }} tabIndex={-1} onClick={onOpen}>
      <span className="grow">
        <span className="lens__title">
          KW {isoWeek(week.monday).week} · {dayRange(week.monday, addDays(week.monday, 6))}
        </span>
        <span className="lens__meta">
          {what}
          {phase ? ` · ${phase.title || PHASE_LABEL[phase.kind]}` : ""}
        </span>
      </span>
      <Icon name="chevron-right" />
    </button>
  );
}

function RaceLabel({ race, n, now, onOpen }: { race: Race; n: number; now: Day; onOpen: () => void }) {
  const past = (race.endDay ?? race.day) < now;
  const result = resultLine(race);
  const days = daysBetween(now, race.day);
  return (
    <button type="button" className="rlabel rlabel--race" data-prio={race.priority} data-past={past || undefined} onClick={onOpen}>
      <span className="plate" aria-hidden="true">
        {n}
      </span>
      <span className="rlabel__text">
        <span className="rlabel__title" lang="de">
          {race.title}
        </span>
        <span className="rlabel__meta">
          {dayRange(race.day, race.endDay)}
          <span className="rlabel__prio" data-prio={race.priority}>
            {race.priority}
            <span className="vh">-Rennen</span>
          </span>
        </span>
        <span className="rlabel__when">{past ? (result ?? "Resultat eintragen") : days <= 0 ? "läuft" : relativeDay(race.day, now)}</span>
      </span>
    </button>
  );
}
