// The quick start on Heute: how much time do you have, which theme, go. Then the player does the rest.
import { useMemo, useState } from "react";
import "./QuickStart.css";
import { byId, byIds, EXERCISES } from "../data/index.ts";
import { formatMinutes, plural } from "../format.ts";
import { mix, mixSeed } from "../logic/mix.ts";
import { buildPlan, planSeconds } from "../logic/plan.ts";
import { DEFAULT_THEME, THEMES, themeById, type ThemeId } from "../logic/themes.ts";
import { navigate } from "../router.ts";
import { reshuffle, setMinutes, setSession, useStore } from "../store.ts";
import { Button } from "../ui/Button.tsx";
import { cx } from "../ui/cx.ts";
import { useToday } from "../ui/hooks.ts";
import { Thumb } from "../ui/Thumb.tsx";
import { FigureStill } from "../figure/index.ts";

const MINUTES = [5, 10, 15, 20, 30, 45] as const;
const THEME_KEY = "kehrwasser.theme";

function readTheme(): ThemeId {
  try {
    return themeById(localStorage.getItem(THEME_KEY)).id;
  } catch {
    return DEFAULT_THEME;
  }
}

function nearest(minutes: number): number {
  let best: number = MINUTES[0];
  for (const m of MINUTES) if (Math.abs(m - minutes) < Math.abs(best - minutes)) best = m;
  return best;
}

export function QuickStart() {
  const today = useToday();
  const settings = useStore((s) => s.settings);
  const favorites = useStore((s) => s.favorites);
  const hidden = useStore((s) => s.hidden);
  const history = useStore((s) => s.history);
  const minutes = nearest(useStore((s) => s.minutes));
  const shuffle = useStore((s) => s.shuffle);
  const [themeId, setThemeId] = useState<ThemeId>(readTheme);
  const theme = themeById(themeId);

  const pickTheme = (id: ThemeId) => {
    setThemeId(id);
    try {
      localStorage.setItem(THEME_KEY, id);
    } catch {
      // only a convenience
    }
  };

  const seed = `${mixSeed(today, shuffle.day === today ? shuffle.n : 0)}|${theme.id}`;
  const result = useMemo(
    () => mix({ minutes, settings, exercises: EXERCISES, hidden, favorites, seed, history, today, kinds: theme.kinds, focus: theme.focus, focusShare: theme.focusShare }),
    [minutes, settings, hidden, favorites, seed, history, today, theme],
  );
  const exercises = useMemo(() => byIds(result.items.map((it) => it.exercise)), [result]);
  const seconds = planSeconds(result.items, settings, byId);
  const ready = exercises.length >= 2;

  const go = () => {
    const title = theme.id === "huefte" ? "Seitliche Hüfte" : `${theme.label}: ${result.title}`;
    const plan = buildPlan({ source: `theme:${theme.id}`, title, items: result.items }, settings, byId);
    if (plan.steps.length === 0) return;
    setSession(plan);
    navigate("/session");
  };

  return (
    <section className="kw-qs" aria-labelledby="kw-qs-title">
      <h2 id="kw-qs-title" className="kw-qs__ask kw-display">Wie viel Zeit hast du?</h2>
      <div className="kw-qs__minutes" role="radiogroup" aria-label="Zeit in Minuten">
        {MINUTES.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={m === minutes} className={cx("kw-qs__min", m === minutes && "is-on")} onClick={() => setMinutes(m)}>
            <span className="kw-qs__min-n kw-num">{m}</span>
            <span className="kw-qs__min-u">Min</span>
          </button>
        ))}
      </div>

      <h2 className="kw-qs__ask kw-display">Was möchtest du?</h2>
      <div className="kw-qs__themes" role="radiogroup" aria-label="Thema">
        {THEMES.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={t.id === theme.id} className={cx("kw-qs__theme", t.id === theme.id && "is-on")} onClick={() => pickTheme(t.id)}>
            <span className="kw-qs__face" aria-hidden="true">
              <FigureStill exercise={t.face} ratio={1.25} />
            </span>
            <span className="kw-qs__theme-label">{t.label}</span>
            <span className="kw-qs__theme-line">{t.line}</span>
          </button>
        ))}
      </div>

      <div className="kw-qs__plan" aria-live="polite">
        {ready ? (
          <>
            <p className="kw-qs__meta">
              <span className="kw-num">{formatMinutes(seconds)}</span> · {plural(exercises.length, "Übung", "Übungen")} · {result.title}
            </p>
            <ul className="kw-qs__thumbs kw-strip" aria-label="Übungen dieser Session">
              {exercises.map((e) => (
                <li key={e.id}>
                  <Thumb exercise={e.id} size={52} />
                  <span className="kw-sr">{e.name}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="kw-qs__meta">Für dieses Thema passen gerade zu wenige Übungen. Prüfe Hilfsmittel und Stufe in den Einstellungen.</p>
        )}
      </div>

      <div className="kw-qs__actions">
        <Button variant="primary" size="lg" block icon="play" onClick={go} disabled={!ready}>
          Los
        </Button>
        <Button variant="ghost" size="sm" icon="shuffle" onClick={() => reshuffle(today)} disabled={!ready}>
          Andere Übungen
        </Button>
      </div>
      <p className="kw-qs__note">Animation und Timer führen dich durch alles. Kein Ton: deine Musik läuft weiter.</p>
    </section>
  );
}
