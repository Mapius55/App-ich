// One routine, built-in or own: name, facts, regions, the exercises in order and "Starten" at the bottom.
// Own routines have an edit mode (rename, reorder, remove, seconds per item, add exercises, delete);
// built-in ones can be copied into an own routine. #/routine/<id>?edit=1 opens straight in edit mode.
import { useId, useMemo, useRef, useState } from "react";
import "../styles/routines.css";
import { byId, EXERCISES, kindLabel, regionShort, routineById, search } from "../data/index.ts";
import { plural } from "../format.ts";
import { buildPlan, planSeconds, stepSeconds } from "../logic/plan.ts";
import { exercisePath, href, navigate, routinePath, useRoute } from "../router.ts";
import { deleteRoutine, newId, saveRoutine, setSession, useStore } from "../store.ts";
import type { ExerciseText, Kind, Routine, RoutineItem, Settings } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Tag } from "../ui/Chip.tsx";
import { Empty } from "../ui/Empty.tsx";
import { ExerciseRow } from "../ui/ExerciseRow.tsx";
import { Icon } from "../ui/icons.tsx";
import { knownItems, NAME_MAX, NameCount, routineRegions, secondsLine, uniformNote } from "../ui/routine-kit.tsx";
import type { KnownItem } from "../ui/routine-kit.tsx";
import { RhythmSheet } from "../ui/rhythm.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Sheet } from "../ui/Sheet.tsx";
import { Stepper } from "../ui/Stepper.tsx";
import { Thumb } from "../ui/Thumb.tsx";
import { toast } from "../ui/Toast.tsx";

/** the seconds an item of an own routine can be given (per side) */
const SECONDS = [10, 15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180] as const;

export function RoutineDetail() {
  const { id, query } = useRoute();
  const custom = useStore((s) => s.routines);
  // an own routine is edited as stored (with items the app cannot show right now), a built-in one as playable
  const own = custom.find((r) => r.id === id);
  const routine = own ?? routineById(id, custom);
  if (!routine) {
    return (
      <Screen back="/routinen" title="Routine">
        <Empty icon="routines" title="Diese Routine gibt es nicht" action={<Button href={href("/routinen")}>Alle Routinen</Button>}>
          Vielleicht wurde sie gelöscht. Unter Routinen findest du alle anderen.
        </Empty>
      </Screen>
    );
  }
  return <Detail key={routine.id} routine={routine} own={own !== undefined} startEditing={own !== undefined && query.edit === "1"} />;
}

function Detail({ routine, own, startEditing }: { routine: Routine; own: boolean; startEditing: boolean }) {
  const settings = useStore((s) => s.settings);
  const [editing, setEditing] = useState(startEditing);
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rhythm, setRhythm] = useState(false);

  const known = useMemo(() => knownItems(routine.items), [routine.items]);
  const seconds = planSeconds(routine.items, settings, byId);
  const kinds = useMemo(() => [...new Set<Kind>(known.map((k) => k.e.kind))], [known]);
  const regions = routineRegions(routine, settings);
  const note = uniformNote(kinds, settings);

  const finishEditing = () => {
    setEditing(false);
    // drop ?edit=1, so a reload does not open the edit mode again (same path: no remount)
    navigate(routinePath(routine.id), { replace: true, keepScroll: true, nav: "none" });
  };

  const start = () => {
    const plan = buildPlan({ source: routine.id, title: routine.name, items: routine.items }, settings, byId);
    if (plan.steps.length === 0) return;
    setSession(plan);
    navigate("/session");
  };

  const copy = () => {
    const id = newId("eigene");
    saveRoutine({ ...routine, id, items: routine.items.map((it) => ({ ...it })), custom: true });
    toast("Kopiert. Jetzt kannst du sie anpassen.", { icon: "check" });
    navigate(`${routinePath(id)}?edit=1`, { nav: "forward" });
  };

  const remove = () => {
    setConfirming(false);
    deleteRoutine(routine.id);
    navigate("/routinen", { replace: true, nav: "back" });
    toast(`«${routine.name}» gelöscht`, { icon: "trash", actionLabel: "Rückgängig", onAction: () => saveRoutine(routine) });
  };

  const minutes = Math.round(seconds / 60);
  const footer = editing ? (
    <Button variant="primary" size="lg" block icon="check" onClick={finishEditing}>
      Fertig
    </Button>
  ) : (
    <Button variant="primary" size="lg" block icon="play" onClick={start} disabled={known.length === 0}>
      Starten
    </Button>
  );

  return (
    <Screen
      className="kw-rt"
      back="/routinen"
      header={<p className="kw-label kw-truncate">{editing ? "Routine bearbeiten" : own ? "Eigene Routine" : "Routine"}</p>}
      actions={
        own ? (
          !editing && <IconButton icon="edit" label="Routine bearbeiten" onClick={() => setEditing(true)} />
        ) : (
          <IconButton icon="copy" label="Als eigene Routine kopieren" onClick={copy} />
        )
      }
      footer={footer}
    >
      {editing ? (
        <EditView routine={routine} known={known} settings={settings} onPick={() => setPicking(true)} onDelete={() => setConfirming(true)} onRhythm={() => setRhythm(true)} />
      ) : (
        <>
          <div className="kw-rt-head">
            <h1 className="kw-rt-name kw-display">{routine.name}</h1>
            {routine.subtitle && <p className="kw-rt-subtitle">{routine.subtitle}</p>}
            <dl className="kw-rt-facts">
              <div className="kw-rt-fact">
                <dt className="kw-label">{seconds > 0 && seconds < 60 ? "Sekunden" : "Minuten"}</dt>
                <dd className="kw-rt-fact__num kw-display kw-num">{seconds > 0 && seconds < 60 ? seconds : minutes}</dd>
              </div>
              <div className="kw-rt-fact">
                <dt className="kw-label">Übungen</dt>
                <dd className="kw-rt-fact__num kw-display kw-num">{known.length}</dd>
              </div>
            </dl>
            {routine.description && <p className="kw-rt-desc">{routine.description}</p>}
            {regions.length > 0 && (
              <ul className="kw-rt-chips" aria-label="Bereiche">
                {regions.map((r) => (
                  <li key={r}>
                    <Tag tone="solid">{regionShort(r)}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Section label="Übungen" action={<span className="kw-num">{known.length}</span>}>
            <p className="kw-rt-note">
              <Icon name="timer" size={18} />
              <span className="kw-grow">{note ?? "Jede Übung mit ihrer eigenen Dauer"}</span>
              <button type="button" className="kw-rt-note__link" aria-haspopup="dialog" onClick={() => setRhythm(true)}>
                Ändern
              </button>
            </p>
            {known.length > 0 ? (
              <ol className="kw-list kw-rt-items">
                {known.map(({ item, e, at }, i) => (
                  <li key={`${at}-${e.id}`}>
                    <ExerciseRow
                      exercise={e}
                      href={href(exercisePath(e.id))}
                      leading={<span className="kw-rt-index kw-num">{i + 1}</span>}
                      meta={
                        <>
                          {kindLabel(e.kind)} · <span className="kw-rt-secs">{secondsLine(e, item, settings)}</span>
                        </>
                      }
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <Empty
                compact
                icon="exercises"
                title="Noch keine Übungen"
                action={
                  own && (
                    <Button
                      size="sm"
                      icon="plus"
                      onClick={() => {
                        setEditing(true);
                        setPicking(true);
                      }}
                    >
                      Übung hinzufügen
                    </Button>
                  )
                }
              >
                {own ? "Wähl die Übungen aus, in der Reihenfolge, in der du sie machen willst." : "Diese Routine ist gerade leer."}
              </Empty>
            )}
          </Section>

          {!own && (
            <Button variant="quiet" block icon="copy" onClick={copy}>
              Als eigene Routine kopieren
            </Button>
          )}
        </>
      )}

      {own && <PickSheet open={picking} onClose={() => setPicking(false)} routine={routine} />}

      <RhythmSheet
        open={rhythm}
        onClose={() => setRhythm(false)}
        settings={settings}
        kinds={kinds}
        offNote={
          own
            ? "Jede Übung läuft mit den Sekunden, die du beim Bearbeiten dieser Routine einstellst."
            : "Jede Übung läuft mit ihrer vorgeschlagenen Dauer. Eigene Sekunden pro Übung stellst du in einer Kopie dieser Routine ein."
        }
      />

      <Sheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Routine löschen?"
        footer={
          <div className="kw-rt-confirm">
            <Button variant="quiet" size="lg" onClick={() => setConfirming(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" size="lg" icon="trash" onClick={remove}>
              Löschen
            </Button>
          </div>
        }
      >
        <p className="kw-rt-sheettext">«{routine.name}» verschwindet aus deinen Routinen. Dein Verlauf bleibt.</p>
      </Sheet>
    </Screen>
  );
}

// ---------- edit mode ----------

function EditView({ routine, known, settings, onPick, onDelete, onRhythm }: { routine: Routine; known: KnownItem[]; settings: Settings; onPick: () => void; onDelete: () => void; onRhythm: () => void }) {
  const nameId = useId();
  const countId = useId();
  const subId = useId();
  const [name, setName] = useState(routine.name);
  const [subtitle, setSubtitle] = useState(routine.subtitle);

  const save = (patch: Partial<Routine>) => saveRoutine({ ...routine, ...patch });
  const setItems = (items: RoutineItem[]) => save({ items });

  const move = (i: number, dir: -1 | 1) => {
    const a = known[i];
    const b = known[i + dir];
    if (!a || !b) return;
    const items = [...routine.items];
    items[a.at] = b.item;
    items[b.at] = a.item;
    setItems(items);
  };

  const remove = (k: KnownItem) => {
    const before = routine;
    setItems(routine.items.filter((_, at) => at !== k.at));
    toast(`«${k.e.name}» entfernt`, { actionLabel: "Rückgängig", onAction: () => saveRoutine(before) });
  };

  const setSeconds = (k: KnownItem, seconds: number) => {
    setItems(routine.items.map((it, at) => (at === k.at ? { ...it, seconds } : it)));
  };

  return (
    <>
      <div className="kw-rt-form">
        <div className="kw-rt-formrow">
          <label className="kw-label" htmlFor={nameId}>
            Name
          </label>
          <input
            id={nameId}
            className="kw-rt-field kw-rt-field--name"
            type="text"
            value={name}
            maxLength={NAME_MAX}
            aria-describedby={countId}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(ev) => {
              setName(ev.target.value);
              const clean = ev.target.value.trim();
              if (clean) save({ name: clean });
            }}
            onBlur={() => {
              if (!name.trim()) setName(routine.name);
            }}
          />
          <NameCount name={name} id={countId} />
        </div>
        <div className="kw-rt-formrow">
          <label className="kw-label" htmlFor={subId}>
            Kurze Beschreibung
          </label>
          <input
            id={subId}
            className="kw-rt-field"
            type="text"
            value={subtitle}
            maxLength={60}
            autoComplete="off"
            enterKeyHint="done"
            placeholder="Wofür oder wann"
            onChange={(ev) => {
              setSubtitle(ev.target.value);
              save({ subtitle: ev.target.value.trim() });
            }}
          />
        </div>
      </div>

      <Section label="Übungen" action={<span className="kw-num">{known.length}</span>}>
        {settings.uniform ? (
          <p className="kw-rt-note">
            <Icon name="info" size={18} />
            <span className="kw-grow">Gleichmässig ist an, darum dauert jede Übung so lang wie angezeigt. Eigene Sekunden pro Übung gehen, wenn du Gleichmässig ausschaltest.</span>
            <button type="button" className="kw-rt-note__link" aria-haspopup="dialog" onClick={onRhythm}>
              Ändern
            </button>
          </p>
        ) : (
          <p className="kw-rt-note">
            <Icon name="timer" size={18} />
            <span className="kw-grow">Sekunden je Übung, bei beidseitigen je Seite. Eine Dehnung hält mindestens {settings.minHold} Sek.</span>
          </p>
        )}

        {known.length > 0 && (
          <ol className="kw-list kw-rt-editlist">
            {known.map((k, i) => (
              <EditRow
                key={`${k.at}-${k.e.id}`}
                k={k}
                first={i === 0}
                last={i === known.length - 1}
                settings={settings}
                onUp={() => move(i, -1)}
                onDown={() => move(i, 1)}
                onRemove={() => remove(k)}
                onSeconds={(s) => setSeconds(k, s)}
              />
            ))}
          </ol>
        )}

        <Button variant="quiet" size="lg" block icon="plus" onClick={onPick}>
          Übung hinzufügen
        </Button>
      </Section>

      <Button variant="ghost" block icon="trash" className="kw-rt-delete" onClick={onDelete}>
        Routine löschen
      </Button>
    </>
  );
}

interface EditRowProps {
  k: KnownItem;
  first: boolean;
  last: boolean;
  settings: Settings;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
  onSeconds: (seconds: number) => void;
}

function EditRow({ k, first, last, settings, onUp, onDown, onRemove, onSeconds }: EditRowProps) {
  const { e, item } = k;
  // what really plays: with "Gleichmässig" on the seconds per kind, otherwise this item's own (a stretch never below the shortest hold)
  const value = stepSeconds(e, item, settings);
  const values = e.kind === "statisch" ? SECONDS.filter((v) => v >= settings.minHold) : SECONDS;
  return (
    <li className="kw-rt-edit">
      <div className="kw-rt-edit__move">
        <IconButton icon="up" label={`${e.name} nach oben`} disabled={first} onClick={onUp} />
        <IconButton icon="down" label={`${e.name} nach unten`} disabled={last} onClick={onDown} />
      </div>
      <Thumb exercise={e.id} size={52} />
      <div className="kw-rt-edit__text">
        <span className="kw-rt-edit__name">{e.name}</span>
        {settings.uniform ? (
          <span className="kw-rt-edit__fixed kw-num">{secondsLine(e, item, settings)}</span>
        ) : (
          <Stepper
            className="kw-rt-edit__secs"
            label={`Sekunden für ${e.name}${e.unilateral ? ", je Seite" : ""}`}
            value={value}
            onChange={onSeconds}
            values={values}
            format={(v) => (e.unilateral ? `2 × ${v} Sek` : `${v} Sek`)}
          />
        )}
      </div>
      <IconButton icon="close" label={`${e.name} entfernen`} onClick={onRemove} />
    </li>
  );
}

// ---------- adding exercises ----------

function PickSheet({ open, onClose, routine }: { open: boolean; onClose: () => void; routine: Routine }) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Übung hinzufügen"
      className="kw-rt-picksheet"
      footer={
        <Button variant="primary" size="lg" block icon="check" onClick={onClose}>
          Fertig
        </Button>
      }
    >
      {open && <PickList routine={routine} />}
    </Sheet>
  );
}

function PickList({ routine }: { routine: Routine }) {
  const [q, setQ] = useState("");
  const [added, setAdded] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => search(q, EXERCISES), [q]);
  const count = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of routine.items) m.set(it.exercise, (m.get(it.exercise) ?? 0) + 1);
    return m;
  }, [routine.items]);

  const add = (e: ExerciseText) => {
    saveRoutine({ ...routine, items: [...routine.items, { exercise: e.id }] });
    setAdded((n) => n + 1);
  };

  return (
    <div className="kw-rt-pick">
      <form
        className="kw-rt-search"
        role="search"
        onSubmit={(ev) => {
          ev.preventDefault();
          input.current?.blur();
        }}
      >
        <Icon name="search" size={20} className="kw-rt-search__icon" />
        <input
          ref={input}
          className="kw-rt-search__input"
          type="search"
          value={q}
          onChange={(ev) => setQ(ev.target.value)}
          placeholder="Name, Bereich oder Position"
          aria-label="Übungen suchen"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </form>
      <p className="kw-rt-pick__count kw-num" aria-live="polite">
        {added > 0 ? `${plural(added, "Übung", "Übungen")} hinzugefügt, jetzt ${plural(routine.items.length, "Übung", "Übungen")} in der Routine` : plural(list.length, "Übung", "Übungen")}
      </p>
      {list.length > 0 ? (
        <ul className="kw-list">
          {list.map((e) => {
            const n = count.get(e.id) ?? 0;
            return (
              <li key={e.id}>
                <ExerciseRow
                  exercise={e}
                  name={
                    <>
                      {e.name}
                      {n > 0 && <span className="kw-sr">{n === 1 ? ", schon in der Routine" : `, ${n} Mal in der Routine`}</span>}
                    </>
                  }
                  onClick={() => add(e)}
                  meta={`${kindLabel(e.kind)} · ${regionShort(e.regions[0]!)}`}
                  trailing={
                    <span className={n > 0 ? "kw-rt-pick__mark is-in" : "kw-rt-pick__mark"} aria-hidden="true">
                      <Icon name={n > 0 ? "check" : "plus"} size={18} />
                      {n > 1 && (
                        <span className="kw-num" aria-hidden="true">
                          {n}
                        </span>
                      )}
                    </span>
                  }
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty compact icon="search" title="Nichts gefunden">
          Versuch es mit einem anderen Wort.
        </Empty>
      )}
    </div>
  );
}
