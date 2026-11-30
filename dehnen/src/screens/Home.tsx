// Heute: the suggestion for today, quick starts, the week, the favourites.
import { useMemo } from "react";
import "./Home.css";
import { byId, byIds, EXERCISES, regionShort, ROUTINES } from "../data/index.ts";
import { formatMinutes, longDate, plural, toDate, weekdayLong, weekdayShort } from "../format.ts";
import { mix, mixSeed } from "../logic/mix.ts";
import { buildPlan, planSeconds } from "../logic/plan.ts";
import { streak, weekSummary } from "../logic/stats.ts";
import { exercisePath, href, navigate, routinePath } from "../router.ts";
import { reshuffle, setMinutes, setSession, useStore } from "../store.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Tag } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Empty } from "../ui/Empty.tsx";
import { useToday } from "../ui/hooks.ts";
import { Icon } from "../ui/icons.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Segmented } from "../ui/Segmented.tsx";
import { Thumb } from "../ui/Thumb.tsx";
import { isStrength, stufeName, strengthPath } from "../ui/routine-kit.tsx";

/** the lengths offered on Heute */
const MINUTES = [5, 10, 15, 20, 30] as const;
const MINUTE_OPTIONS = MINUTES.map((m) => ({ value: m, label: String(m), ariaLabel: `${m} Minuten` }));
/** how many built-in routines show as quick starts */
const QUICK = 4;

/** The offered length closest to the stored one (the stored value can come from the mixer, e.g. 12). */
function nearest(minutes: number): number {
  let best: number = MINUTES[0];
  for (const m of MINUTES) if (Math.abs(m - minutes) < Math.abs(best - minutes)) best = m;
  return best;
}

export function Home() {
  const today = useToday();
  const settings = useStore((s) => s.settings);
  const favorites = useStore((s) => s.favorites);
  const hidden = useStore((s) => s.hidden);
  const history = useStore((s) => s.history);
  const stored = useStore((s) => s.minutes);
  const shuffle = useStore((s) => s.shuffle);

  const minutes = nearest(stored);
  // the same day and the same number of "Neu mischen" always give the same suggestion
  const seed = mixSeed(today, shuffle.day === today ? shuffle.n : 0);

  const suggestion = useMemo(() => mix({ minutes, settings, exercises: EXERCISES, hidden, favorites, seed, history, today }), [minutes, settings, hidden, favorites, seed, history, today]);
  const exercises = useMemo(() => byIds(suggestion.items.map((it) => it.exercise)), [suggestion]);
  const seconds = planSeconds(suggestion.items, settings, byId);
  const ready = exercises.length >= 3;

  const week = useMemo(() => weekSummary(history, today), [history, today]);
  const run = useMemo(() => streak(history, today), [history, today]);
  const favs = useMemo(() => byIds(favorites), [favorites]);
  // quick starts are stretching and mobility; strength has its own path below
  const quick = ROUTINES.filter((r) => !isStrength(r)).slice(0, QUICK);
  const path = useMemo(() => strengthPath(ROUTINES), []);
  const doneIds = useMemo(() => new Set(history.map((h) => h.source)), [history]);

  const start = () => {
    const plan = buildPlan({ source: "mix", title: suggestion.title, items: suggestion.items }, settings, byId);
    if (plan.steps.length === 0) return;
    setSession(plan);
    navigate("/session");
  };

  return (
    <Screen title="Kehrwasser" eyebrow={longDate(toDate(today))} actions={<IconButton icon="settings" label="Einstellungen" href={href("/einstellungen")} />}>
      <Section
        label="Heute für dich"
        tone="accent"
        action={
          ready && (
            <Button variant="ghost" size="sm" icon="shuffle" onClick={() => reshuffle(today)}>
              Neu mischen
            </Button>
          )
        }
      >
        <div className="kw-home-hero kw-surface">
          {ready ? (
            <div key={`${seed}|${minutes}`} className="kw-home-hero__pick">
              <div className="kw-home-hero__text" aria-live="polite" aria-atomic="true">
                <h3 className="kw-home-hero__title kw-display">{suggestion.title}</h3>
                <p className="kw-home-hero__meta kw-num">
                  {formatMinutes(seconds)} · {plural(exercises.length, "Übung", "Übungen")}
                </p>
              </div>
              <ul className="kw-home-hero__regions" aria-label="Bereiche">
                {suggestion.regions.slice(0, 4).map((r) => (
                  <li key={r}>
                    <Tag>{regionShort(r)}</Tag>
                  </li>
                ))}
              </ul>
              <ul className="kw-home-hero__thumbs kw-strip" aria-label="Übungen dieser Session">
                {exercises.map((e) => (
                  <li key={e.id}>
                    <Thumb exercise={e.id} size={60} />
                    <span className="kw-sr">{e.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Empty compact icon="exercises" title="Noch kein Vorschlag" action={<Button size="sm" href={href("/einstellungen")}>Einstellungen prüfen</Button>}>
              Für eine Session braucht es mindestens drei passende Übungen. Mit mehr Material oder einer höheren Stufe kommen mehr dazu.
            </Empty>
          )}
          <div className="kw-home-minutes">
            <span className="kw-label" aria-hidden="true">
              Minuten
            </span>
            <Segmented label="Dauer in Minuten" options={MINUTE_OPTIONS} value={minutes} onChange={setMinutes} />
          </div>
          <Button variant="primary" size="lg" block icon="play" onClick={start} disabled={!ready}>
            Starten
          </Button>
        </div>
        <a className="kw-home-more" href={href("/mix")}>
          <Icon name="filter" size={20} />
          <span className="kw-grow">Selbst zusammenstellen</span>
          <Icon name="forward" size={18} />
        </a>
      </Section>

      {path.steps.length > 0 && (
        <Section label="Kräftigen und Aktivieren" action={<a href={href("/routinen")}>Alle Stufen</a>}>
          <p className="kw-home-lead">Leichte Kraft mit dem eigenen Körper, für Rumpf, Gesäss und Schultern. Fang bei Stufe 1 an.</p>
          <ol className="kw-home-path" aria-label="Stufen">
            {path.steps.map((r, i) => {
              const done = doneIds.has(r.id);
              return (
                <li key={r.id} className={cx("kw-home-stage", done && "is-done")}>
                  <a className="kw-home-stage__link" href={href(routinePath(r.id))}>
                    <span className="kw-home-stage__pole" aria-hidden="true" />
                    <span className="kw-label">Stufe {i + 1}</span>
                    <span className="kw-home-stage__name kw-display">{stufeName(r)}</span>
                    <span className="kw-home-stage__meta kw-num">
                      {formatMinutes(planSeconds(r.items, settings, byId))}
                      {done && <span className="kw-sr">, schon gemacht</span>}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
          <a className="kw-home-more" href={href("/mix", { art: "kraft" })}>
            <Icon name="shuffle" size={20} />
            <span className="kw-grow">Kräftigen selbst mischen</span>
            <Icon name="forward" size={18} />
          </a>
          {path.more.length > 0 && (
            <a className="kw-home-more" href={href("/routinen")}>
              <Icon name="routines" size={20} />
              <span className="kw-grow">Gezielt aktivieren: {plural(path.more.length, "Routine", "Routinen")} für einzelne Muskeln</span>
              <Icon name="forward" size={18} />
            </a>
          )}
        </Section>
      )}

      {quick.length > 0 && (
        <Section label="Schnellstart" action={<a href={href("/routinen")}>Alle Routinen</a>}>
          <ul className="kw-home-quick">
            {quick.map((r) => {
              const region = r.focus[0];
              return (
                <li key={r.id}>
                  <a className="kw-home-tile" href={href(routinePath(r.id))}>
                    <span className="kw-home-tile__name">{r.name}</span>
                    <span className="kw-home-tile__meta kw-num">
                      {formatMinutes(planSeconds(r.items, settings, byId))}
                      {region ? ` · ${regionShort(region)}` : ""}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section label="Diese Woche" action={run > 0 && <span className="kw-home-streak kw-num">{plural(run, "Tag", "Tage")} in Folge</span>}>
        <ol className="kw-week">
          {week.days.map((d) => {
            const mins = d.seconds > 0 ? Math.max(1, Math.round(d.seconds / 60)) : 0;
            return (
              <li key={d.day} className={cx("kw-week__day", mins > 0 && "is-done", d.isToday && "is-today", d.isFuture && "is-future")}>
                <span className="kw-week__name" aria-hidden="true">
                  {weekdayShort(d.day)}
                </span>
                <span className="kw-week__mark kw-num" aria-hidden="true">
                  {mins > 0 ? mins : ""}
                </span>
                <span className="kw-sr">
                  {weekdayLong(d.day)}
                  {d.isToday ? ", heute" : ""}: {mins > 0 ? plural(mins, "Minute", "Minuten") : d.isFuture ? "noch offen" : "nichts"}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="kw-home-weekline kw-num">
          {week.sessions > 0
            ? `${formatMinutes(week.seconds)} in ${plural(week.sessions, "Session", "Sessions")}`
            : history.length > 0
              ? "Diese Woche noch keine Session."
              : "Noch keine Session gemacht. Fünf Minuten reichen für den Anfang."}
        </p>
      </Section>

      {favs.length > 0 && (
        <Section label="Favoriten" action={<span className="kw-num">{favs.length}</span>}>
          <ul className="kw-home-favs kw-strip">
            {favs.map((e) => (
              <li key={e.id}>
                <a className="kw-home-fav" href={href(exercisePath(e.id))}>
                  <Thumb exercise={e.id} />
                  <span className="kw-home-fav__name">{e.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Screen>
  );
}
