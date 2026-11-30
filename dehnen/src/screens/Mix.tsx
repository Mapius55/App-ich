// Mix: build an own session. Minutes, focus regions and kind on top, the generated session below as a live preview
// (removable rows, "Neu mischen"), "Starten" at the bottom and "Als Routine speichern" under the list.
// The choices live in this module, so they survive the way to an exercise and back.
import { useEffect, useMemo, useState } from "react";
import "../styles/mix.css";
import { byId, EXERCISES, kindLabel, regionShort, usedRegions } from "../data/index.ts";
import { plural } from "../format.ts";
import { mix } from "../logic/mix.ts";
import { buildPlan, planSeconds } from "../logic/plan.ts";
import { exercisePath, href, navigate, routinePath, useRoute } from "../router.ts";
import { newId, saveRoutine, setMinutes, setSession, useStore } from "../store.ts";
import type { Kind, Region } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Chip } from "../ui/Chip.tsx";
import { Empty } from "../ui/Empty.tsx";
import { ExerciseRow } from "../ui/ExerciseRow.tsx";
import { useToday } from "../ui/hooks.ts";
import { knownItems, NameSheet, secondsLine } from "../ui/routine-kit.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Segmented } from "../ui/Segmented.tsx";
import { Stepper } from "../ui/Stepper.tsx";
import { toast } from "../ui/Toast.tsx";

type Art = "gemischt" | "mobil" | "dehnen" | "kraft";

const ART_OPTIONS: readonly { value: Art; label: string }[] = [
  { value: "gemischt", label: "Gemischt" },
  { value: "mobil", label: "Mobilisieren" },
  { value: "dehnen", label: "Dehnen" },
  { value: "kraft", label: "Kräftigen" },
];

/** the kinds each choice asks the generator for; undefined = mixed (stretching and mobility, no strength) */
const ART_KINDS: Record<Art, Kind[] | undefined> = {
  gemischt: undefined,
  mobil: ["dynamisch", "aktiv"],
  dehnen: ["statisch"],
  kraft: ["kraft", "aktiv"],
};

const ART_TEXT: Record<Art, string> = {
  gemischt: "Erst bewegen, dann halten. Ohne Kraftübungen.",
  mobil: "Nur Bewegung und Aktivierung, zum Beispiel vor dem Paddeln.",
  dehnen: "Ruhig halten, nach dem Paddeln oder am Abend.",
  kraft: "Leichte Kraft mit dem eigenen Körper und gezielte Aktivierung.",
};

const ART_SUBTITLE: Record<Art, string> = {
  gemischt: "Gemischt: bewegen und dehnen",
  mobil: "Mobilisieren und aktivieren",
  dehnen: "Ruhig dehnen",
  kraft: "Kräftigen und aktivieren",
};

const MINUTES = [5, 10, 15, 20, 30, 45] as const;

/** share of the time for the chosen regions: a choice here should be felt */
const FOCUS_SHARE = 0.7;

interface Draft {
  /** null = the focus from the settings */
  regions: Region[] | null;
  art: Art;
  /** "Neu mischen" counter */
  n: number;
  /** exercise ids taken out of the current preview */
  removed: string[];
}

let kept: Draft = { regions: null, art: "gemischt", n: 0, removed: [] };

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
    const art = artOf(route.query);
    if (art && art !== kept.art) kept = { ...kept, art, removed: [] };
    return kept;
  });
  // the kind from the address is taken over once, then the address is cleaned
  useEffect(() => {
    if (Object.keys(route.query).length > 0) navigate("/mix", { replace: true, nav: "none", keepScroll: true });
  }, [route.query]);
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

  const result = useMemo(
    () =>
      mix({
        minutes,
        settings,
        exercises: EXERCISES,
        hidden,
        favorites,
        focus: regions,
        focusShare: FOCUS_SHARE,
        kinds,
        seed: `${today}#mix-${draft.n}`,
        history,
        today,
      }),
    // regions is derived; its content is the dependency
    [minutes, settings, hidden, favorites, regions.join(","), kinds, draft.n, history, today],
  );

  const items = useMemo(() => result.items.filter((it) => !draft.removed.includes(it.exercise)), [result, draft.removed]);
  const known = useMemo(() => knownItems(items), [items]);
  const seconds = planSeconds(items, settings, byId);

  const toggleRegion = (r: Region, on: boolean) => {
    const next = on ? [...regions, r] : regions.filter((x) => x !== r);
    setDraft({ regions: offered.filter((x) => next.includes(x)) });
  };

  const start = () => {
    const plan = buildPlan({ source: "mix", title: result.title, items }, settings, byId);
    if (plan.steps.length === 0) return;
    setSession(plan);
    navigate("/session");
  };

  const save = (name: string) => {
    const id = newId("eigene");
    saveRoutine({
      id,
      name,
      subtitle: ART_SUBTITLE[draft.art],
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
              {regionShort(r)}
            </Chip>
          ))}
        </div>
      </Section>

      <Section label="Art">
        <Segmented label="Art der Session" options={ART_OPTIONS} value={draft.art} onChange={(art) => setDraft({ art })} size="sm" />
        <p className="kw-mix-arttext">{ART_TEXT[draft.art]}</p>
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
            <h2 className="kw-mix-preview__title kw-display">{known.length > 0 ? result.title : "Noch leer"}</h2>
            <p className="kw-mix-preview__meta kw-num">
              {known.length > 0 ? (
                <>
                  <span className="kw-mix-preview__min">{Math.max(1, Math.round(seconds / 60))}</span> Min · {plural(known.length, "Übung", "Übungen")}
                </>
              ) : (
                "Keine passende Übung"
              )}
            </p>
          </div>
          {known.length > 0 ? (
            <ol className="kw-list kw-mix-list">
              {known.map(({ item, e }) => (
                <li key={e.id}>
                  <ExerciseRow
                    exercise={e}
                    href={href(exercisePath(e.id))}
                    meta={`${kindLabel(e.kind)} · ${secondsLine(e, item, settings)}`}
                    trailing={<IconButton icon="close" label={`${e.name} entfernen`} onClick={() => setDraftState((d) => (kept = { ...d, removed: [...d.removed, e.id] }))} />}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <Empty compact icon="filter" title="Nichts gefunden" action={<Button size="sm" onClick={() => setDraft({ n: draft.n + 1 })}>Neu mischen</Button>}>
              Wähl mehr Bereiche oder eine andere Art. Material und Stufe bestimmst du in den Einstellungen.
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

      <NameSheet open={saving} onClose={() => setSaving(false)} title="Als Routine speichern" text="Sie erscheint unter Eigene Routinen, dort kannst du sie jederzeit anpassen." initial={result.title} submitLabel="Speichern" onSubmit={save} />
    </Screen>
  );
}
