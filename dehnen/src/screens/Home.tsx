// Heute: the suggestion for today, quick starts, the week, the favourites.
import { useMemo } from "react";
import "./Home.css";
import { byId, byIds, ROUTINES } from "../data/index.ts";
import { formatMinutes, longDate, plural, toDate, weekdayLong, weekdayShort } from "../format.ts";
import { planSeconds } from "../logic/plan.ts";
import { aboutMinutes } from "../logic/themes.ts";
import { streak, weekSummary } from "../logic/stats.ts";
import { exercisePath, href, routinePath } from "../router.ts";
import { useStore } from "../store.ts";
import { IconButton } from "../ui/Button.tsx";
import { cx } from "../ui/cx.ts";
import { useToday } from "../ui/hooks.ts";
import { Icon } from "../ui/icons.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Thumb } from "../ui/Thumb.tsx";
import { QuickStart, QuickStartBar, useQuickStart } from "./QuickStart.tsx";
import { isStrength, stufeName, strengthPath } from "../ui/routine-kit.tsx";

/** how many built-in routines show as quick starts */
const QUICK = 4;

export function Home() {
  const today = useToday();
  const settings = useStore((s) => s.settings);
  const history = useStore((s) => s.history);
  const favorites = useStore((s) => s.favorites);

  const week = useMemo(() => weekSummary(history, today), [history, today]);
  const run = useMemo(() => streak(history, today), [history, today]);
  const favs = useMemo(() => byIds(favorites), [favorites]);
  // quick starts are stretching and mobility; strength has its own path below
  const quick = ROUTINES.filter((r) => !isStrength(r) && !r.tags.includes("skill")).slice(0, QUICK);
  const path = useMemo(() => strengthPath(ROUTINES), []);
  const doneIds = useMemo(() => new Set(history.map((h) => h.source)), [history]);
  const qs = useQuickStart();

  return (
    <Screen
      title="Kehrwasser"
      eyebrow={longDate(toDate(today))}
      actions={<IconButton icon="settings" label="Einstellungen" href={href("/einstellungen")} />}
      footer={<QuickStartBar qs={qs} />}
    >
      <QuickStart qs={qs} />

      {quick.length > 0 && (
        <Section label="Schnellstart" action={<a href={href("/routinen")}>Alle Routinen</a>}>
          <ul className="kw-home-quick">
            {quick.map((r) => {
              const first = r.items.find((it) => byId(it.exercise));
              return (
                <li key={r.id}>
                  <a className="kw-home-tile" href={href(routinePath(r.id))}>
                    <span className="kw-home-tile__top">
                      {first && <Thumb exercise={first.exercise} size={44} />}
                      <Icon name="play" size={20} className="kw-home-tile__go" />
                    </span>
                    <span className="kw-home-tile__name">{r.name}</span>
                    {r.subtitle && <span className="kw-home-tile__sub">{r.subtitle}</span>}
                    <span className="kw-home-tile__meta kw-num">{aboutMinutes(planSeconds(r.items, settings, byId))}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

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
                      {aboutMinutes(planSeconds(r.items, settings, byId))}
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
              <span className="kw-grow">Gezielt: {plural(path.more.length, "Routine", "Routinen")} für kleine Muskeln</span>
              <Icon name="forward" size={18} />
            </a>
          )}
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
