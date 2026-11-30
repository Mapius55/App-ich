// Der Player: the screen he looks at from one or two metres away, phone on the floor, music running.
// Full screen, no tab bar. Everything runs from timestamps (logic/timer.ts through player/usePlayer.ts),
// so nothing drifts and a reload carries on. Cues are visual and, where the device can, a vibration. Never a sound.
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import "../styles/player.css";
import { byId, kindLabel, regionShort } from "../data/index.ts";
import { Figure, hasAnim } from "../figure/index.ts";
import { dayKey, formatClock, formatMinutes } from "../format.ts";
import { streak } from "../logic/stats.ts";
import { summary } from "../logic/timer.ts";
import type { PlayerState, PlayerView } from "../logic/timer.ts";
import { useFlash } from "../player/flash.tsx";
import { buzz } from "../player/haptics.ts";
import { forSide } from "../player/mirror.ts";
import { cueFor, following, poleFraction, targetOf } from "../player/steps.ts";
import type { Target } from "../player/steps.ts";
import { usePlayer } from "../player/usePlayer.ts";
import type { Cause } from "../player/usePlayer.ts";
import { useWakeLock } from "../player/useWakeLock.ts";
import { back, navigate } from "../router.ts";
import { addHistory, getState, newId, setSession, useStore } from "../store.ts";
import type { ExerciseText, HistoryEntry, Region, SessionPlan, SessionStep, Side } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Tag } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Empty } from "../ui/Empty.tsx";
import { Icon } from "../ui/icons.tsx";
import { Sheet } from "../ui/Sheet.tsx";
import { Thumb } from "../ui/Thumb.tsx";
import { toast } from "../ui/Toast.tsx";

/** a new cue line about every 8 seconds */
const CUE_SECONDS = 8;
/** the last seconds of an exercise pulse */
const FINAL_SECONDS = 3;
/** leaving asks first once more than this was done */
const ASK_AFTER_SECONDS = 60;
/** a session left early is saved from this much on */
const SAVE_AFTER_SECONDS = 30;
/** the wake lock is let go after a pause this long */
const LONG_PAUSE_MS = 120_000;
const PLUS_SECONDS = 15;

const SIDE_WORD: Record<Side, string> = { L: "Links", R: "Rechts" };

interface Result {
  completed: boolean;
  title: string;
  seconds: number;
  exercises: number;
  regions: Region[];
  streak: number;
}

export function Player() {
  const stored = useStore((s) => s.session);
  // the session keeps its own copy: clearing the store at the end must not take the screen away
  const [plan] = useState<SessionPlan | null>(stored);
  if (!plan || plan.steps.length === 0) return <NoPlan />;
  return <Run plan={plan} />;
}

function NoPlan() {
  return (
    <div className="kw-player-empty">
      <Empty
        icon="timer"
        title="Keine Einheit bereit"
        action={
          <Button variant="primary" icon="today" onClick={() => navigate("/", { replace: true, nav: "back" })}>
            Zu Heute
          </Button>
        }
      >
        Wähle unter Heute oder bei den Routinen eine Einheit und starte sie dort.
      </Empty>
    </div>
  );
}

function stepKicker(step: SessionStep, e: ExerciseText | undefined): string {
  if (step.type === "exercise") return `Übung ${step.index} von ${step.of}${e ? ` · ${kindLabel(e.kind)}` : ""}`;
  if (step.type === "ready") return "Bereit machen";
  return step.reason === "switch" ? "Seite wechseln" : "Nächste Übung";
}

/** what the screen reader hears at a change of step: short */
function describe(step: SessionStep): string {
  const t = targetOf(step);
  const name = byId(t.exercise)?.name ?? t.exercise;
  const side = t.side ? `, ${SIDE_WORD[t.side]}` : "";
  if (step.type === "exercise") return `${name}${side}, ${step.seconds} Sekunden`;
  if (step.type === "transition" && step.reason === "switch") return `Seite wechseln${side}`;
  return `${stepKicker(step, undefined)}: ${name}${side}`;
}

function Run({ plan }: { plan: SessionPlan }) {
  const settings = useStore((s) => s.settings);
  const prefs = useRef(settings);
  prefs.current = settings;
  const [veil, flash] = useFlash();
  const [announce, setAnnounce] = useState("");
  const [sheet, setSheet] = useState<"howto" | "leave" | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const resumeAfter = useRef(false);
  const count = useRef<HTMLDivElement>(null);
  const finished = useRef(false);

  const onChange = useCallback(
    (before: PlayerState, after: PlayerState, cause: Cause) => {
      const p = prefs.current;
      if (after.done) {
        if (!before.done) {
          if (p.flash) flash(true);
          if (p.haptics) buzz("end");
        }
        return;
      }
      if (after.index !== before.index) {
        const step = after.plan.steps[after.index];
        if (p.flash) flash();
        // a tap is felt already; the clock is what he cannot see
        if (p.haptics && cause === "clock") buzz(cueFor(before.plan.steps[before.index], step));
        setAnnounce(describe(step));
      } else if ((after.pausedAt === null) !== (before.pausedAt === null)) {
        setAnnounce(after.pausedAt === null ? "Weiter" : "Pause");
      }
    },
    [flash],
  );

  // the countdown bar follows the clock outside React, about 20 times a second
  const onFrame = useCallback((v: PlayerView) => {
    count.current?.style.setProperty("--kw-left", String(1 - v.fraction));
  }, []);

  const player = usePlayer(plan, { onChange, onFrame });
  const s = player.state;
  const v = player.view;

  // ---------- the end, and saving it once ----------

  const finish = useCallback((st: PlayerState) => {
    if (finished.current) return;
    finished.current = true;
    const now = Date.now();
    const sum = summary(st, now, byId);
    const date = new Date(now);
    const day = dayKey(date);
    if (sum.seconds >= (st.done ? 1 : SAVE_AFTER_SECONDS)) {
      const entry: HistoryEntry = { id: newId("h"), at: date.toISOString(), day, ...sum };
      addHistory(entry);
    }
    setSession(null);
    const regions = (Object.entries(sum.regions) as [Region, number][]).sort((a, b) => b[1] - a[1]).map(([r]) => r);
    setResult({ completed: st.done, title: st.plan.title, seconds: sum.seconds, exercises: sum.exercises.length, regions, streak: streak(getState().history, day) });
  }, []);

  useEffect(() => {
    if (s?.done) finish(s);
  }, [s, finish]);

  // ---------- the screen stays awake while it runs, not through a long pause ----------

  const pausedAt = s?.pausedAt ?? null;
  const [restedSince, setRestedSince] = useState<number | null>(null);
  useEffect(() => {
    if (pausedAt === null) return;
    const t = window.setTimeout(() => setRestedSince(pausedAt), Math.max(0, LONG_PAUSE_MS - (Date.now() - pausedAt)));
    return () => window.clearTimeout(t);
  }, [pausedAt]);
  const longPause = pausedAt !== null && restedSince === pausedAt;
  useWakeLock(settings.keepAwake && s !== null && !s.done && result === null && !longPause);

  // ---------- sheets pause the session meanwhile ----------

  const openSheet = (kind: "howto" | "leave") => {
    const st = player.state;
    resumeAfter.current = !!st && !st.done && st.pausedAt === null;
    player.pause();
    setSheet(kind);
  };
  const closeSheet = () => {
    setSheet(null);
    if (resumeAfter.current) player.resume();
    resumeAfter.current = false;
  };

  const doneSeconds = (): number => (player.state ? summary(player.state, Date.now(), byId).seconds : 0);

  const discard = () => {
    resumeAfter.current = false;
    setSheet(null);
    player.discard();
    setSession(null);
    back("/");
  };

  const requestClose = () => {
    const st = player.state;
    if (!st || st.done) return;
    if (doneSeconds() > ASK_AFTER_SECONDS) openSheet("leave");
    else discard();
  };

  const saveAndEnd = () => {
    resumeAfter.current = false;
    setSheet(null);
    const st = player.stop();
    if (st) finish(st);
  };

  const plus = () => {
    if (player.extend(PLUS_SECONDS)) toast(`Beide Seiten ${PLUS_SECONDS} s länger`, { duration: 2200, icon: "sides" });
  };

  // ---------- keyboard: space, arrows, escape ----------

  const keys = useRef({ toggle: player.toggle, next: player.next, prev: player.prev, close: requestClose, blocked: false });
  keys.current = { toggle: player.toggle, next: player.next, prev: player.prev, close: requestClose, blocked: sheet !== null || result !== null };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current;
      if (k.blocked || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const target = e.target instanceof Element ? e.target : null;
      if (e.key === " " || e.code === "Space") {
        if (target?.closest("button, a, input, textarea, select")) return;
        e.preventDefault();
        k.toggle();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        k.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        k.prev();
      } else if (e.key === "Escape") {
        k.close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---------- render ----------

  if (result) {
    return (
      <>
        <End result={result} />
        {veil}
      </>
    );
  }
  if (!s || !v || !v.step) return <div className="kw-player">{veil}</div>;

  const step = v.step;
  const target = targetOf(step);
  const e = byId(target.exercise);
  const name = e?.name ?? target.exercise;
  const isExercise = step.type === "exercise";
  const inStep = v.fraction * step.seconds;
  const final = isExercise && !v.paused && v.remaining > 0 && v.remaining <= FINAL_SECONDS;

  let line = "";
  if (e) {
    if (isExercise) {
      const cues = e.cues.length > 0 ? e.cues : [e.feel];
      line = cues[Math.floor(inStep / CUE_SECONDS) % cues.length] ?? "";
    } else {
      line = e.steps[0] ?? e.intro;
    }
    line = forSide(line, target.side);
  }
  const cueKey = isExercise ? `${s.index}:${Math.floor(inStep / CUE_SECONDS)}` : `${s.index}`;

  const poles = Array.from({ length: v.exerciseCount }, (_, i) => poleFraction(s.plan, s.index, inStep, i + 1));
  const after = following(s.plan, s.index);
  const afterName = after ? (byId(after.exercise)?.name ?? after.exercise) : null;
  const left = Math.max(0, v.total - v.elapsed);

  return (
    <div className={cx("kw-player", !isExercise && "kw-player--between", v.paused && "kw-player--paused")}>
      <header className="kw-player-top">
        <IconButton icon="close" label="Einheit beenden" onClick={requestClose} />
        <ol className="kw-player-gates" aria-label={`Übung ${v.exerciseIndex} von ${v.exerciseCount}`}>
          {poles.map((f, i) => {
            const now = i + 1 === v.exerciseIndex && f < 1;
            return (
              <li key={i} className={cx("kw-player-gate", f >= 1 && "is-done", now && "is-now")} aria-hidden="true">
                <span className="kw-player-gate__pole">
                  <span className="kw-player-gate__fill" style={{ transform: `scaleY(${f})` }} />
                </span>
              </li>
            );
          })}
        </ol>
        <span className="kw-player-left kw-num" aria-label={`Noch ${formatClock(left)} Minuten`}>
          {formatClock(left)}
        </span>
      </header>

      <button type="button" className="kw-player-stage" onClick={player.toggle} tabIndex={-1} aria-hidden="true">
        <span key={`${target.exercise}|${target.side}`} className="kw-player-figure">
          {hasAnim(target.exercise) ? (
            <Figure exercise={target.exercise} side={target.side} playing={!v.paused} label={name} />
          ) : (
            <span className="kw-player-nofig">
              <Icon name="exercises" size={56} strokeWidth={1.25} />
            </span>
          )}
        </span>
        {v.paused && (
          <span className="kw-player-pausemark">
            <Icon name="pause" size={20} />
            Pause
          </span>
        )}
      </button>

      <div className="kw-player-text">
        <p className={cx("kw-label", !isExercise && "kw-label--accent")}>{stepKicker(step, e)}</p>
        <h1 className={cx("kw-player-name", name.length > 24 && "kw-player-name--long")} title={name}>
          {name}
        </h1>
        <div className="kw-player-sides">{target.side && <SidePills side={target.side} />}</div>
        <p key={cueKey} className="kw-player-cue">
          {line}
        </p>
      </div>

      <div ref={count} className={cx("kw-player-count", final && "is-final")} style={{ "--kw-left": String(1 - v.fraction) } as CSSProperties}>
        <span key={final ? `f${v.remaining}` : "n"} className="kw-player-num" role="timer" aria-live="off" aria-label={`${v.remaining} Sekunden`}>
          {v.remaining}
        </span>
        <span className="kw-player-bar" aria-hidden="true">
          <span />
        </span>
      </div>

      <div className="kw-player-controls">
        <IconButton icon="info" label="Anleitung" onClick={() => openSheet("howto")} disabled={!e} />
        <IconButton icon="prev" label="Zurück" size="lg" onClick={player.prev} />
        <button type="button" className="kw-player-play" onClick={player.toggle} aria-label={v.paused ? "Weiter" : "Pause"}>
          <Icon name={v.paused ? "play" : "pause"} size={34} strokeWidth={2} />
        </button>
        <IconButton icon="next" label="Überspringen" size="lg" onClick={player.next} />
        <button type="button" className="kw-player-plus kw-num" onClick={plus} aria-label={`${PLUS_SECONDS} Sekunden länger`}>
          +{PLUS_SECONDS} s
        </button>
      </div>

      <p className="kw-player-after">
        <span className="kw-label">Danach</span>
        {after && afterName ? (
          <>
            <Thumb exercise={after.exercise} side={after.side} size={32} className="kw-player-after__thumb" />
            <span className="kw-truncate">
              {after.exercise === target.exercise ? "Andere Seite" : afterName}
              {after.side && <span className="kw-faint"> · {SIDE_WORD[after.side]}</span>}
            </span>
          </>
        ) : (
          <span>Geschafft</span>
        )}
      </p>

      <p className="kw-sr" aria-live="polite" aria-atomic="true">
        {announce}
      </p>

      {e && <HowTo open={sheet === "howto"} onClose={closeSheet} e={e} target={target} />}

      <Sheet
        open={sheet === "leave"}
        onClose={closeSheet}
        title="Einheit beenden"
        footer={
          <div className="kw-player-leave">
            <Button variant="primary" size="lg" block icon="check" onClick={saveAndEnd}>
              Beenden und speichern
            </Button>
            <Button variant="quiet" block icon="play" onClick={closeSheet}>
              Weiter üben
            </Button>
            <Button variant="danger" block icon="trash" onClick={discard}>
              Verwerfen
            </Button>
          </div>
        }
      >
        <p className="kw-text kw-dim">
          Du hast {formatMinutes(sheet === "leave" ? doneSeconds() : 0)} geübt. Gespeichert zählt die Einheit im Verlauf mit, verworfen bleibt nichts zurück.
        </p>
      </Sheet>

      {veil}
    </div>
  );
}

/** Links and Rechts side by side, always both and always the same size: only the current one is lit. */
function SidePills({ side }: { side: Side }) {
  return (
    <span className="kw-player-sidepair" role="img" aria-label={`Seite: ${SIDE_WORD[side]}`}>
      {(["L", "R"] as const).map((x) => (
        <span key={x} className={cx("kw-player-side", x === side && "is-on")}>
          {SIDE_WORD[x]}
        </span>
      ))}
    </span>
  );
}

function HowTo({ open, onClose, e, target }: { open: boolean; onClose: () => void; e: ExerciseText; target: Target }) {
  const side = target.side;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={e.name}
      footer={
        <Button variant="primary" size="lg" block icon="play" onClick={onClose}>
          Weiter üben
        </Button>
      }
    >
      <div className="kw-player-howto">
        {side && <p className="kw-label kw-label--accent">Jetzt {SIDE_WORD[side].toLowerCase()}</p>}
        <p className="kw-text kw-dim">{forSide(e.intro, side)}</p>
        <ol className="kw-player-howto__steps">
          {e.steps.map((x, i) => (
            <li key={i}>
              <span className="kw-player-howto__n kw-num" aria-hidden="true">
                {i + 1}
              </span>
              <span>{forSide(x, side)}</span>
            </li>
          ))}
        </ol>
        <div className="kw-player-howto__block">
          <p className="kw-label kw-label--warm">Hier spürst du es</p>
          <p className="kw-text">{forSide(e.feel, side)}</p>
        </div>
        <div className="kw-player-howto__block">
          <p className="kw-label">Vermeide</p>
          <p className="kw-text kw-dim">{forSide(e.avoid, side)}</p>
        </div>
        {e.caution && (
          <p className="kw-player-howto__caution kw-text kw-text--sm">
            <Icon name="alert" size={18} />
            <span>{forSide(e.caution, side)}</span>
          </p>
        )}
      </div>
    </Sheet>
  );
}

function End({ result }: { result: Result }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  const minutes = result.seconds >= 60;
  const big = minutes ? Math.round(result.seconds / 60) : result.seconds;
  return (
    <div className="kw-player-end">
      <div className="kw-player-end__inner">
        <span className="kw-player-end__gates" aria-hidden="true">
          {Array.from({ length: Math.max(3, Math.min(12, result.exercises)) }, (_, i) => (
            <span key={i} />
          ))}
        </span>
        <p className="kw-label kw-label--accent">{result.completed ? "Einheit beendet" : "Vorzeitig beendet"}</p>
        <h1 ref={head} tabIndex={-1} className="kw-player-end__title">
          {result.completed ? "Geschafft" : "Gespeichert"}
        </h1>
        <p className="kw-player-end__sub kw-dim">{result.title}</p>

        <dl className="kw-player-end__stats">
          <div>
            <dt className="kw-label">{minutes ? "Minuten" : "Sekunden"}</dt>
            <dd className="kw-player-end__stat">{big}</dd>
          </div>
          <div>
            <dt className="kw-label">{result.exercises === 1 ? "Übung" : "Übungen"}</dt>
            <dd className="kw-player-end__stat">{result.exercises}</dd>
          </div>
          <div>
            <dt className="kw-label">{result.streak === 1 ? "Tag in Folge" : "Tage in Folge"}</dt>
            <dd className="kw-player-end__stat kw-warm">{result.streak}</dd>
          </div>
        </dl>

        {result.regions.length > 0 && (
          <div className="kw-player-end__regions">
            <p className="kw-label">{result.regions.length === 1 ? "Bereich" : "Bereiche"}</p>
            <ul>
              {result.regions.map((r) => (
                <li key={r}>
                  <Tag tone="accent">{regionShort(r)}</Tag>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Button variant="primary" size="lg" block icon="check" onClick={() => navigate("/", { replace: true, nav: "fade" })}>
          Fertig
        </Button>
      </div>
    </div>
  );
}
