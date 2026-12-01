// The quick start on Heute: how much time do you have, which theme, standing only or not, go. Then the player does the rest.
// useQuickStart holds the choice; QuickStart shows it in the scroll area, QuickStartBar is "Los" that stays above the tab bar.
import { useEffect, useMemo, useState } from "react";
import "./QuickStart.css";
import { byId, byIds, EXERCISES } from "../data/index.ts";
import { plural } from "../format.ts";
import { mix, mixSeed } from "../logic/mix.ts";
import type { MixResult } from "../logic/mix.ts";
import { buildPlan, planSeconds } from "../logic/plan.ts";
import { aboutMinutes, DEFAULT_THEME, THEMES, themeById, themePool, type Theme, type ThemeId } from "../logic/themes.ts";
import { navigate } from "../router.ts";
import { reshuffle, setMinutes, setSession, useStore } from "../store.ts";
import type { ExerciseText } from "../types.ts";
import { Button } from "../ui/Button.tsx";
import { cx } from "../ui/cx.ts";
import { useToday } from "../ui/hooks.ts";
import { Thumb } from "../ui/Thumb.tsx";
import { Toggle } from "../ui/Toggle.tsx";
import { FigureStill } from "../figure/index.ts";

const MINUTES = [5, 10, 15, 20, 30, 45] as const;
const THEME_KEY = "kehrwasser.theme";
const STANDING_KEY = "kehrwasser.standing";

function readTheme(): ThemeId {
  try {
    return themeById(localStorage.getItem(THEME_KEY)).id;
  } catch {
    return DEFAULT_THEME;
  }
}

function readStanding(): boolean {
  try {
    return localStorage.getItem(STANDING_KEY) === "1";
  } catch {
    return false;
  }
}

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // only a convenience
  }
}

function nearest(minutes: number): number {
  let best: number = MINUTES[0];
  for (const m of MINUTES) if (Math.abs(m - minutes) < Math.abs(best - minutes)) best = m;
  return best;
}

export interface QuickStartModel {
  today: string;
  minutes: number;
  theme: Theme;
  pickTheme: (id: ThemeId) => void;
  standing: boolean;
  setStanding: (on: boolean) => void;
  result: MixResult;
  exercises: ExerciseText[];
  seconds: number;
  ready: boolean;
  go: () => void;
}

export function useQuickStart(): QuickStartModel {
  const today = useToday();
  const settings = useStore((s) => s.settings);
  const favorites = useStore((s) => s.favorites);
  const hidden = useStore((s) => s.hidden);
  const history = useStore((s) => s.history);
  const stored = useStore((s) => s.minutes);
  const minutes = nearest(stored);
  const shuffle = useStore((s) => s.shuffle);
  const [themeId, setThemeId] = useState<ThemeId>(readTheme);
  const [standing, setStandingState] = useState<boolean>(readStanding);
  const theme = themeById(themeId);

  // Heute offers six lengths; a stored length in between (from the mixer) snaps to the one shown, so every screen agrees
  useEffect(() => {
    if (stored !== minutes) setMinutes(minutes);
  }, [stored, minutes]);

  const pickTheme = (id: ThemeId) => {
    setThemeId(id);
    remember(THEME_KEY, id);
  };
  const setStanding = (on: boolean) => {
    setStandingState(on);
    remember(STANDING_KEY, on ? "1" : "0");
  };

  const seed = `${mixSeed(today, shuffle.day === today ? shuffle.n : 0)}|${theme.id}`;
  const pool = useMemo(() => themePool(EXERCISES, standing), [standing]);
  const result = useMemo(
    () => mix({ minutes, settings, exercises: pool, hidden, favorites, seed, history, today, kinds: theme.kinds, focus: theme.focus, focusShare: theme.focusShare }),
    [minutes, settings, pool, hidden, favorites, seed, history, today, theme],
  );
  const exercises = useMemo(() => byIds(result.items.map((it) => it.exercise)), [result]);
  const seconds = planSeconds(result.items, settings, byId);
  const ready = exercises.length >= 2;

  const go = () => {
    const name = theme.id === "huefte" ? "Seitliche Hüfte" : `${theme.label}: ${result.title}`;
    const title = standing ? `${name}, im Stehen` : name;
    const plan = buildPlan({ source: `theme:${theme.id}`, title, items: result.items }, settings, byId);
    if (plan.steps.length === 0) return;
    setSession(plan);
    navigate("/session");
  };

  return { today, minutes, theme, pickTheme, standing, setStanding, result, exercises, seconds, ready, go };
}

export function QuickStart({ qs }: { qs: QuickStartModel }) {
  const { today, minutes, theme, pickTheme, standing, setStanding, result, exercises, seconds, ready } = qs;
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
              <FigureStill exercise={t.face} ratio={1} />
            </span>
            <span className="kw-qs__theme-label">{t.label}</span>
            <span className="kw-qs__theme-line">{t.line}</span>
          </button>
        ))}
      </div>

      <Toggle className="kw-qs__standing" checked={standing} onChange={setStanding} label="Nur im Stehen" description="Nichts am Boden, gut zum Einwärmen am Ufer" />

      <div className="kw-qs__plan" aria-live="polite">
        {ready ? (
          <>
            <p className="kw-qs__meta">
              <span className="kw-num">{aboutMinutes(seconds)}</span> · {plural(exercises.length, "Übung", "Übungen")} · {result.title}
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
          <p className="kw-qs__meta">
            {standing ? "Im Stehen passen für dieses Thema gerade zu wenige Übungen. Wähle ein anderes Thema oder prüfe die Hilfsmittel in den Einstellungen." : "Für dieses Thema passen gerade zu wenige Übungen. Prüfe Hilfsmittel und Stufe in den Einstellungen."}
          </p>
        )}
      </div>

      <div className="kw-qs__actions">
        <Button variant="ghost" size="sm" icon="shuffle" onClick={() => reshuffle(today)} disabled={!ready}>
          Andere Übungen
        </Button>
      </div>
      <p className="kw-qs__note">Animation und Timer führen dich durch alles. Kein Ton: deine Musik läuft weiter.</p>
    </section>
  );
}

/** "Los" with the real length, above the tab bar, so a session starts without scrolling */
export function QuickStartBar({ qs }: { qs: QuickStartModel }) {
  return (
    <Button variant="primary" size="lg" block icon="play" onClick={qs.go} disabled={!qs.ready}>
      {qs.ready ? (
        <>
          Los <span className="kw-qs__go-len kw-num">· {aboutMinutes(qs.seconds)}</span>
        </>
      ) : (
        "Los"
      )}
    </Button>
  );
}
