// Mix: build an own session. Minutes, focus regions, kind and "Nur im Stehen" on top, the generated session below as a live preview
// (removable rows, "Neu mischen"), "Starten" at the bottom and "Als Routine speichern" under the list.
// A chosen focus is strict: other regions only fill in when the chosen ones have no exercise left, and are marked "Ausgleich".
// The choices live in this module, so they survive the way to an exercise and back.
import { useEffect, useMemo, useState } from "react";
import "../styles/mix.css";
import { byId, EXERCISES, kindLabel, regionLabel, regionOf, regionShort, usedRegions } from "../data/index.ts";
import { plural } from "../format.ts";
import { mix } from "../logic/mix.ts";
import { buildPlan, planSeconds } from "../logic/plan.ts";
import { themePool } from "../logic/themes.ts";
import { exercisePath, href, navigate, routinePath, useRoute } from "../router.ts";
import { newId, saveRoutine, setMinutes, setSession, useStore } from "../store.ts";
import type { ExerciseText, Kind, Region } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Chip } from "../ui/Chip.tsx";
import { Empty } from "../ui/Empty.tsx";
import { ExerciseRow } from "../ui/ExerciseRow.tsx";
import { useToday } from "../ui/hooks.ts";
import { focusTitle, knownItems, NameSheet, secondsLine } from "../ui/routine-kit.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Segmented } from "../ui/Segmented.tsx";
import { Stepper } from "../ui/Stepper.tsx";
import { toast } from "../ui/Toast.tsx";
import { Toggle } from "../ui/Toggle.tsx";

type Art = "gemischt" | "mobil" | "dehnen" | "kraft";

const ART_OPTIONS: readonly { value: Art; label: string }[] = [
  { value: "gemischt", label: "Gemischt" },
  { value: "mobil", label: "Mobilisieren" },
  { value: "dehnen", label: "Dehnen" },
  { value: "kraft", label: "Kräftigen" },
];

/** the kinds each choice asks the generator for, strictly; undefined = mixed (stretching and mobility, no strength) */
const ART_KINDS: Record<Art, Kind[] | undefined> = {
  gemischt: undefined,
  mobil: ["dynamisch"],
  dehnen: ["statisch"],
  kraft: ["kraft", "aktiv"],
};

const ART_TEXT: Record<Art, string> = {
  gemischt: "Erst bewegen, dann halten. Kraftübungen findest du unter Kräftigen.",
  mobil: "Nur Bewegung durch den ganzen Bewegungsumfang, zum Beispiel vor dem Paddeln.",
  dehnen: "Ruhig halten, nach dem Paddeln oder am Abend.",
  kraft: "Leichte Kraft mit dem eigenen Körper und gezielte Aktivierung.",
};

const ART_SUBTITLE: Record<Art, string> = {
  gemischt: "Gemischt: bewegen und dehnen",
  mobil: "Mobilisieren",
  dehnen: "Ruhig dehnen",
  kraft: "Kräftigen und aktivieren",
};

const MINUTES = [5, 10, 15, 20, 30, 45] as const;

/** the same key as "Nur im Stehen" on Heute: the choice is shared */
const STANDING_KEY = "kehrwasser.standing";

function readStanding(): boolean {
  try {
    return localStorage.getItem(STANDING_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberStanding(on: boolean): void {
  try {
    localStorage.setItem(STANDING_KEY, on ? "1" : "0");
  } catch {
    // only a convenience
  }
}

/** the chip closest to a stored length (Heute shows the same) */
function nearest(minutes: number): number {
  let best: number = MINUTES[0];
  for (const m of MINUTES) if (Math.abs(m - minutes) < Math.abs(best - minutes)) best = m;
  return best;
}

interface Draft {
  /** null = the focus from the settings */
  regions: Region[] | null;
  art: Art;
  /** only exercises done standing */
  standing: boolean;
  /** "Neu mischen" counter */
  n: number;
  /** exercise ids taken out of the current preview */
  removed: string[];
}

let kept: Draft | null = null;

/** #/mix?art=kraft opens the mixer on that kind (Heute links in this way). */
function artOf(query: Record<string, string>): Art | null {
  const a = query.art;
  return ART_OPTIONS.some((o) => o.value === a) ? (a as Art) : null;
}

export function Mix() {
  const route = useRoute();
  const today = useToday();
  const settings = useStore((s) => s.settings);
  const minutes = useStore((s) => s.minutes);
  const hidden = useStore((s) => s.hidden);
  const favorites = useStore((s) => s.favorites);
  const history = useStore((s) => s.history);
  const [draft, setDraftState] = useState<Draft>(() => {
    const base: Draft = kept ?? { regions: null, art: "gemischt", standing: readStanding(), n: 0, removed: [] };
    const art = artOf(route.query);
    kept = art && art !== base.art ? { ...base, art, removed: [] } : base;
    return kept;
  });
  // the kind from the address is taken over once, then the address is cleaned
  useEffect(() => {
    if (Object.keys(route.query).length > 0) navigate("/mix", { replace: true, nav: "none", keepScroll: true });
  }, [route.query]);
  // start on the same length as Heute: a length between the chips snaps to the nearest one
  useEffect(() => {
    const n = nearest(minutes);
    if (n !== minutes) setMinutes(n);
    // only when the mixer opens; the stepper may choose any length afterwards
  }, []);
  const [saving, setSaving] = useState(false);

  const setDraft = (patch: Partial<Draft>) => {
    // every new choice gives a fresh preview: nothing stays taken out unseen
    const next: Draft = { ...draft, removed: [], ...patch };
    kept = next;
    setDraftState(next);
  };

  const offered = useMemo(() => usedRegions(), []);
  const regions = (draft.regions ?? settings.focus).filter((r) => offered.includes(r));
  const kinds = ART_KINDS[draft.art];
  const pool = useMemo(() => themePool(EXERCISES, draft.standing), [draft.standing]);

  const result = useMemo(
    () =>
      mix({
        minutes,
        settings,
        exercises: pool,
        hidden,
        favorites,
        focus: regions,
        // a chosen focus is strict: other regions only when the chosen ones have nothing left
        focusShare: 1,
        kinds,
        seed: `${today}#mix-${draft.n}`,
        history,
        today,
      }),
    // regions is derived; its content is the dependency
    [minutes, settings, pool, hidden, favorites, regions.join(","), kinds, draft.n, history, today],
  );

  const items = useMemo(() => result.items.filter((it) => !draft.removed.includes(it.exercise)), [result, draft.removed]);
  const known = useMemo(() => knownItems(items), [items]);
  const seconds = planSeconds(items, settings, byId);

  // what the session really covers of the chosen focus, and what fills in
  const covered = regions.filter((r) => known.some((k) => regionOf(k.e) === r));
  const missing = regions.filter((r) => !covered.includes(r));
  const isFiller = (e: ExerciseText): boolean => regions.length > 0 && !regions.includes(regionOf(e));
  const fillers = known.filter((k) => isFiller(k.e)).length;
  const title = covered.length > 0 ? focusTitle(covered.map(regionShort)) : result.title;
  const sessionTitle = draft.standing ? `${title}, im Stehen` : title;

  const toggleRegion = (r: Region, on: boolean) => {
    const next = on ? [...regions, r] : regions.filter((x) => x !== r);
    setDraft({ regions: offered.filter((x) => next.includes(x)) });
  };

  const setStanding = (standing: boolean) => {
    rememberStanding(standing);
    setDraft({ standing });
  };

  const start = () => {
    const plan = buildPlan({ source: "mix", title: sessionTitle, items }, settings, byId);
    if (plan.steps.length === 0) return;
    setSession(plan);
    navigate("/session");
  };

  const save = (name: string) => {
    const id = newId("eigene");
    saveRoutine({
      id,
      name,
      subtitle: draft.standing ? `${ART_SUBTITLE[draft.art]}, im Stehen` : ART_SUBTITLE[draft.art],
      description: "",
      focus: regions.length > 0 ? regions : result.regions.slice(0, 3),
      tags: [],
      items: items.map((it) => ({ exercise: it.exercise })),
      custom: true,
    });
    setSaving(false);
    toast(`«${name}» gespeichert`, { icon: "check", actionLabel: "Ansehen", onAction: () => navigate(routinePath(id), { nav: "forward" }) });
  };

  return (
    <Screen
      className="kw-mix"
      back="/routinen"
      title="Eigene Session"
      footer={
        <Button variant="primary" size="lg" block icon="play" onClick={start} disabled={known.length === 0}>
          Starten
        </Button>
      }
    >
      <Section label="Dauer">
        <div className="kw-mix-duration">
          <Stepper label="Dauer in Minuten" value={minutes} onChange={setMinutes} min={3} max={90} step={1} unit="Min" size="lg" />
          <div className="kw-mix-minutes" role="group" aria-label="Dauer in Minuten wählen">
            {MINUTES.map((m) => (
              <Chip key={m} selected={minutes === m} onChange={() => setMinutes(m)} className="kw-mix-minute">
                {m}
              </Chip>
            ))}
          </div>
        </div>
      </Section>

      <Section label="Schwerpunkt" action={regions.length > 0 && <span className="kw-num">{regions.length}</span>}>
        <div className="kw-mix-regions" role="group" aria-label="Schwerpunkt">
          <Chip selected={regions.length === 0} onChange={() => setDraft({ regions: [] })}>
            Ganzer Körper
          </Chip>
          {offered.map((r) => (
            <Chip key={r} selected={regions.includes(r)} onChange={(on) => toggleRegion(r, on)}>
              {regionLabel(r)}
            </Chip>
          ))}
        </div>
      </Section>

      <Section label="Art">
        <Segmented label="Art der Session" options={ART_OPTIONS} value={draft.art} onChange={(art) => setDraft({ art })} size="sm" />
        <p className="kw-mix-arttext">{ART_TEXT[draft.art]}</p>
        <Toggle className="kw-mix-standing" checked={draft.standing} onChange={setStanding} label="Nur im Stehen" description="Nichts am Boden, gut zum Einwärmen am Ufer" />
      </Section>

      <Section
        label="Deine Session"
        tone="accent"
        action={
          <Button variant="ghost" size="sm" icon="shuffle" onClick={() => setDraft({ n: draft.n + 1 })}>
            Neu mischen
          </Button>
        }
      >
        <div className="kw-mix-preview kw-surface">
          <div className="kw-mix-preview__head" aria-live="polite" aria-atomic="true">
            <h2 className="kw-mix-preview__title kw-display">{known.length > 0 ? title : "Noch leer"}</h2>
            <p className="kw-mix-preview__meta kw-num">
              {known.length > 0 ? (
                <>
                  <span className="kw-mix-preview__min">{Math.max(1, Math.round(seconds / 60))}</span> Min · {plural(known.length, "Übung", "Übungen")}
                  {fillers > 0 && ` · ${fillers} zum Ausgleich`}
                </>
              ) : (
                "Keine passende Übung"
              )}
            </p>
            {known.length > 0 && missing.length > 0 && (
              <p className="kw-mix-preview__missing">
                Für {focusTitle(missing.map(regionShort))} gibt es mit dieser Auswahl keine Übung{fillers > 0 ? ", darum kommen andere Bereiche zum Ausgleich dazu." : "."}
              </p>
            )}
          </div>
          {known.length > 0 ? (
            <ol className="kw-list kw-mix-list">
              {known.map(({ item, e }) => (
                <li key={e.id}>
                  <ExerciseRow
                    exercise={e}
                    href={href(exercisePath(e.id))}
                    meta={
                      isFiller(e) ? (
                        <>
                          <span className="kw-mix-filler">Ausgleich</span> · {kindLabel(e.kind)} · {secondsLine(e, item, settings)}
                        </>
                      ) : (
                        `${kindLabel(e.kind)} · ${secondsLine(e, item, settings)}`
                      )
                    }
                    trailing={<IconButton icon="close" label={`${e.name} entfernen`} onClick={() => setDraftState((d) => (kept = { ...d, removed: [...d.removed, e.id] }))} />}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <Empty compact icon="filter" title="Nichts gefunden" action={<Button size="sm" onClick={() => setDraft({ n: draft.n + 1 })}>Neu mischen</Button>}>
              Wähl mehr Bereiche, eine andere Art{draft.standing ? " oder schalte Nur im Stehen aus" : ""}. Hilfsmittel und Stufe bestimmst du in den Einstellungen.
            </Empty>
          )}
        </div>
        {draft.removed.length > 0 && (
          <p className="kw-mix-removed kw-num">
            {plural(draft.removed.length, "Übung", "Übungen")} entfernt.{" "}
            <button type="button" className="kw-mix-removed__undo" onClick={() => setDraftState((d) => (kept = { ...d, removed: [] }))}>
              Wieder aufnehmen
            </button>
          </p>
        )}
        {known.length > 0 && (
          <Button variant="quiet" block icon="plus" onClick={() => setSaving(true)}>
            Als Routine speichern
          </Button>
        )}
      </Section>

      <NameSheet open={saving} onClose={() => setSaving(false)} title="Als Routine speichern" text="Sie erscheint unter Eigene Routinen, dort kannst du sie jederzeit anpassen." initial={sessionTitle} submitLabel="Speichern" onSubmit={save} />
    </Screen>
  );
}
