// Übung: one exercise. The animation large (turnable, with the glow where it should be felt), the name and the facts,
// the variations of its family, how to do it, and at the bottom the two actions: practise it now or add it to a routine.
import { useId, useMemo, useState } from "react";
import type { FormEvent } from "react";
import "../styles/exercise.css";
import { byId, equipmentLabel, family, kindLabel, levelLabel, positionLabel, regionLabel, regionOf } from "../data/index.ts";
import { Figure, hasAnim } from "../figure/index.ts";
import { stageOf } from "../figure/registry.ts";
import { cam, viewOf } from "../figure/render.ts";
import { holdLabel, plural } from "../format.ts";
import { buildPlan, stepSeconds } from "../logic/plan.ts";
import { exercisePath, link, navigate, useRoute } from "../router.ts";
import { deleteRoutine, newId, saveRoutine, setSession, toggleFavorite, toggleHidden, useStore } from "../store.ts";
import type { ExerciseText, Routine, Side } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Tag } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Empty } from "../ui/Empty.tsx";
import { Icon } from "../ui/icons.tsx";
import { LevelDots } from "../ui/LevelDots.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Segmented } from "../ui/Segmented.tsx";
import { Sheet } from "../ui/Sheet.tsx";
import { Stepper } from "../ui/Stepper.tsx";
import { Thumb } from "../ui/Thumb.tsx";
import { toast } from "../ui/Toast.tsx";
import { TermsSheet } from "./Library.tsx";

const SIDES = [
  { value: "L", label: "Links" },
  { value: "R", label: "Rechts" },
] as const;

/** Does the figure look toward the viewer (then its left side is on the viewer's right), away, or to the side? */
function facing(id: string, side: Side): "front" | "back" | "side" {
  const st = stageOf(id, side);
  const sk = st?.tl.keys[st.main]?.sk;
  if (!st || !sk) return "side";
  const c = cam(viewOf(st.anim.camera));
  // only the level part of the direction the pelvis faces counts: a figure on its back faces the ceiling
  const f = sk.pelvisB.fwd;
  const level = Math.hypot(f[0], f[2]);
  if (level < 0.5) return "side";
  const d = (f[0] * c.toCam[0] + f[2] * c.toCam[2]) / level / Math.max(1e-6, Math.hypot(c.toCam[0], c.toCam[2]));
  return d > 0.5 ? "front" : d < -0.5 ? "back" : "side";
}

/** The line under the side switch: which side is shown, that the right side is a mirror image, and where left is on screen. */
function sideNote(id: string, side: Side): string {
  const first = side === "L" ? "Linke Seite, so wie im Text beschrieben." : "Rechte Seite: das gleiche Bild, gespiegelt.";
  const view = facing(id, side);
  if (view === "front") return `${first} Die Figur schaut zu dir, ihre ${side === "L" ? "linke" : "rechte"} Seite ist auf deiner ${side === "L" ? "rechten" : "linken"}.`;
  if (view === "back") return `${first} Du siehst die Figur von hinten, links ist wie bei dir links.`;
  return first;
}

/** the seconds the stepper of "Jetzt üben" walks through */
const SECONDS = [10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120, 150, 180, 240, 300] as const;

export function Exercise() {
  const { id } = useRoute();
  const e = byId(id);
  if (!e) {
    return (
      <Screen back="/uebungen" title="Übung">
        <Empty icon="exercises" title="Diese Übung gibt es nicht" action={<Button {...link("/uebungen", { replace: true, nav: "back" })}>Alle Übungen</Button>}>
          Vielleicht wurde sie umbenannt oder sie ist noch nicht bereit.
        </Empty>
      </Screen>
    );
  }
  return <Detail key={e.id} e={e} />;
}

function Detail({ e }: { e: ExerciseText }) {
  const favorite = useStore((s) => s.favorites.includes(e.id));
  const hidden = useStore((s) => s.hidden.includes(e.id));
  const [side, setSide] = useState<Side>("L");
  const [sheet, setSheet] = useState<"practice" | "routine" | "terms" | null>(null);
  const members = family(e.id);
  const drawn = hasAnim(e.id);
  const shownSide: Side = e.unilateral ? side : "L";

  const toggleSuggest = () => {
    toggleHidden(e.id);
    toast(hidden ? "Kommt wieder in Vorschlägen" : "Aus Vorschlägen genommen", {
      icon: hidden ? "eye" : "eye-off",
      actionLabel: "Rückgängig",
      onAction: () => toggleHidden(e.id),
    });
  };

  return (
    <Screen
      className="kw-ex"
      back="/uebungen"
      header={<p className="kw-label kw-truncate">{regionLabel(regionOf(e))}</p>}
      actions={<IconButton icon={favorite ? "heart-filled" : "heart"} label={favorite ? "Aus den Favoriten nehmen" : "Zu den Favoriten"} pressed={favorite} onClick={() => toggleFavorite(e.id)} />}
      footer={
        <div className="kw-ex-actions">
          <Button variant="primary" size="lg" icon="play" onClick={() => setSheet("practice")}>
            Jetzt üben
          </Button>
          <Button variant="quiet" size="lg" icon="plus" onClick={() => setSheet("routine")}>
            Zu Routine
          </Button>
        </div>
      }
    >
      <div className="kw-ex-top">
        <div className="kw-ex-stage">
          <div className="kw-ex-stage__fig">
            {drawn ? (
              <Figure exercise={e.id} side={shownSide} playing rotatable spots ratio={1} label={`Animation: ${e.name}${e.unilateral ? (shownSide === "L" ? ", linke Seite" : ", rechte Seite") : ""}`} />
            ) : (
              <div className="kw-ex-stage__none">
                <Icon name="exercises" size={40} />
                <span>Die Animation folgt</span>
              </div>
            )}
          </div>
          <div className="kw-ex-stage__bar">
            {e.unilateral ? <Segmented label="Seite" options={SIDES} value={side} onChange={setSide} block={false} /> : <span />}
            {drawn && (
              <span className="kw-ex-hint">
                <Icon name="rotate" size={16} />
                Ziehen zum Drehen
              </span>
            )}
          </div>
          {e.unilateral && drawn && (
            <p className="kw-ex-sidenote" aria-live="polite">
              {sideNote(e.id, shownSide)}
            </p>
          )}
        </div>

        <div className="kw-ex-head">
          <h1 className="kw-ex-name kw-display">{e.name}</h1>
          {e.alias && e.alias !== e.name && <p className="kw-ex-alias">Auch bekannt als «{e.alias}»</p>}
          <ul className="kw-ex-tags" aria-label="Eckdaten">
            <li>
              <Tag>{kindLabel(e.kind)}</Tag>
            </li>
            <li>
              <Tag>{positionLabel(e.position)}</Tag>
            </li>
            <li>
              <Tag>
                <LevelDots level={e.level} decorative />
                {levelLabel(e.level)}
              </Tag>
            </li>
            {e.equipment.length > 0 ? (
              e.equipment.map((q) => (
                <li key={q}>
                  <Tag>{equipmentLabel(q)}</Tag>
                </li>
              ))
            ) : (
              <li>
                <Tag>Ohne Hilfsmittel</Tag>
              </li>
            )}
            {e.regions.map((r) => (
              <li key={r}>
                <Tag tone="solid">{regionLabel(r)}</Tag>
              </li>
            ))}
            {hidden && (
              <li>
                <Tag icon="eye-off">Nicht in Vorschlägen</Tag>
              </li>
            )}
          </ul>
          <button type="button" className="kw-ex-terms" aria-haspopup="dialog" onClick={() => setSheet("terms")}>
            <Icon name="info" size={18} />
            Was heisst {kindLabel(e.kind)}, was heisst {levelLabel(e.level)}?
          </button>
        </div>
      </div>

      {members.length > 1 && (
        <Section label="Varianten" action={<span className="kw-num">{members.length}</span>}>
          <ul className="kw-strip kw-ex-variants">
            {members.map((m) => {
              const current = m.id === e.id;
              return (
                <li key={m.id}>
                  <a className={cx("kw-ex-variant", current && "is-current")} {...link(exercisePath(m.id), { replace: true })} aria-current={current ? "page" : undefined}>
                    <Thumb exercise={m.id} />
                    <span className="kw-ex-variant__name">{m.variant ?? "Grundübung"}</span>
                    <span className="kw-ex-variant__level">
                      <LevelDots level={m.level} decorative />
                      {levelLabel(m.level)}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <p className="kw-ex-intro">{e.intro}</p>

      <Section label="So geht's">
        <ol className="kw-ex-steps">
          {e.steps.map((step, i) => (
            <li key={i}>
              <span className="kw-ex-steps__n kw-display" aria-hidden="true">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        {(e.unilateral || e.tempo !== undefined) && (
          <p className="kw-ex-note">
            {e.unilateral && "Beschrieben für die linke Seite. Rechts machst du alles gespiegelt. "}
            {e.tempo !== undefined && `Ruhiges Tempo: etwa ${e.tempo} Sek pro Wiederholung.`}
          </p>
        )}
      </Section>

      {e.cues.length > 0 && (
        <Section label="Darauf achten">
          <ul className="kw-ex-cues">
            {e.cues.map((cue, i) => (
              <li key={i}>
                <Icon name="check" size={18} />
                <span>{cue}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section label="Häufiger Fehler">
        <p className="kw-ex-text">{e.avoid}</p>
      </Section>

      <Section label="Hier spürst du es" tone="warm">
        <p className="kw-ex-text kw-ex-feel">
          <span className="kw-ex-feel__dot" aria-hidden="true" />
          <span>{e.feel}</span>
        </p>
      </Section>

      <Section label="Im Boot">
        <p className="kw-ex-text">{e.slalom}</p>
      </Section>

      {e.caution && (
        <Section label="Vorsicht" className="kw-ex-caution">
          <p className="kw-ex-text">{e.caution}</p>
        </Section>
      )}

      <button type="button" className="kw-ex-quiet" onClick={toggleSuggest}>
        <Icon name={hidden ? "eye" : "eye-off"} size={20} />
        <span className="kw-grow">
          <span className="kw-ex-quiet__title">{hidden ? "Wieder in Vorschläge nehmen" : "Aus Vorschlägen nehmen"}</span>
          <span className="kw-ex-quiet__text">
            {hidden
              ? "Die Übung kommt im Moment in keinem Vorschlag vor. Tippe hier, dann ist sie wieder dabei."
              : "Die Übung bleibt in der Liste, kommt aber in keinem Vorschlag mehr vor, bis du sie zurückholst. Das geht hier oder in den Einstellungen unter Daten."}
          </span>
        </span>
      </button>

      <PracticeSheet e={e} open={sheet === "practice"} onClose={() => setSheet(null)} />
      <RoutineSheet e={e} open={sheet === "routine"} onClose={() => setSheet(null)} />
      <TermsSheet open={sheet === "terms"} onClose={() => setSheet(null)} />
    </Screen>
  );
}

interface SheetProps {
  e: ExerciseText;
  open: boolean;
  onClose: () => void;
}

/** A session of this one exercise: choose the seconds (per side), then start. */
function PracticeSheet({ e, open, onClose }: SheetProps) {
  const settings = useStore((s) => s.settings);
  // gleichmässig on: the rhythm of the settings; off: what the exercise suggests
  const preset = stepSeconds(e, { exercise: e.id }, settings);
  const [seconds, setSeconds] = useState(preset);

  // the chosen seconds count here, whatever the rhythm of the settings says; pauses and the first side stay as set
  const plan = useMemo(() => buildPlan({ source: "uebung", title: e.name, items: [{ exercise: e.id, seconds }] }, { ...settings, uniform: false }, byId), [e, seconds, settings]);

  const start = () => {
    if (plan.steps.length === 0) return;
    setSession(plan);
    navigate("/session");
  };

  const first = settings.firstSide === "R" ? "rechts" : "links";
  const second = settings.firstSide === "R" ? "links" : "rechts";

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Jetzt üben"
      footer={
        <Button variant="primary" size="lg" block icon="play" onClick={start}>
          Starten
        </Button>
      }
    >
      <div className="kw-ex-practice">
        <div className="kw-spread">
          <p className="kw-label">{e.unilateral ? "Sekunden pro Seite" : "Sekunden"}</p>
          {seconds !== preset && (
            <Button variant="ghost" size="sm" icon="replay" onClick={() => setSeconds(preset)}>
              {holdLabel(preset)}
            </Button>
          )}
        </div>
        <Stepper size="lg" label={e.unilateral ? "Sekunden pro Seite" : "Sekunden"} value={seconds} onChange={setSeconds} values={SECONDS} unit="Sek" />
        <p className="kw-ex-practice__sum kw-num">
          {e.unilateral ? `Zuerst ${first}, dann ${second}, beide Seiten gleich lang.` : "Eine Runde ohne Seitenwechsel."} Mit Einrichten dauert es {holdLabel(plan.seconds)}.
        </p>
      </div>
    </Sheet>
  );
}

/** Appends the exercise to one of the athlete's own routines, or starts a new routine with it. */
function RoutineSheet({ e, open, onClose }: SheetProps) {
  const routines = useStore((s) => s.routines);
  const [name, setName] = useState("");
  const field = useId();

  const add = (r: Routine) => {
    saveRoutine({ ...r, items: [...r.items, { exercise: e.id }] });
    onClose();
    toast(`Zu «${r.name}» hinzugefügt`, { icon: "check", actionLabel: "Rückgängig", onAction: () => saveRoutine(r) });
  };

  const create = (ev: FormEvent) => {
    ev.preventDefault();
    const title = name.trim();
    if (!title) return;
    const id = newId("r");
    saveRoutine({ id, name: title, subtitle: "", description: "", focus: [regionOf(e)], tags: [], items: [{ exercise: e.id }], custom: true });
    setName("");
    onClose();
    toast(`Routine «${title}» angelegt`, { icon: "check", actionLabel: "Rückgängig", onAction: () => deleteRoutine(id) });
  };

  return (
    <Sheet open={open} onClose={onClose} title="Zu Routine">
      <div className="kw-ex-add">
        {routines.length > 0 ? (
          <ul className="kw-ex-routines">
            {routines.map((r) => {
              const inside = r.items.some((it) => it.exercise === e.id);
              return (
                <li key={r.id}>
                  <button type="button" className="kw-ex-routine" disabled={inside} onClick={() => add(r)}>
                    <span className="kw-grow">
                      <span className="kw-ex-routine__name">{r.name}</span>
                      <span className="kw-ex-routine__meta kw-num">{inside ? "Schon enthalten" : plural(r.items.length, "Übung", "Übungen")}</span>
                    </span>
                    <Icon name={inside ? "check" : "plus"} size={20} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="kw-ex-add__text">Du hast noch keine eigene Routine. Gib ihr einen Namen, diese Übung kommt als erste hinein.</p>
        )}
        <form className="kw-ex-new" onSubmit={create}>
          <label className="kw-label" htmlFor={field}>
            Neue Routine
          </label>
          <div className="kw-ex-new__row">
            <input id={field} className="kw-ex-field" type="text" value={name} onChange={(ev) => setName(ev.target.value)} maxLength={40} placeholder="Name" autoComplete="off" enterKeyHint="done" />
            <Button type="submit" variant={routines.length > 0 ? "quiet" : "primary"} disabled={name.trim() === ""}>
              Anlegen
            </Button>
          </div>
        </form>
      </div>
    </Sheet>
  );
}
