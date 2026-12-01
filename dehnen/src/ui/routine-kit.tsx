// Routine kit: the small pieces Routinen, one routine and the mixer share.
// A routine row with three stills, the seconds line of one item, the "gleichmässig" note and a name sheet.
// Styles live in styles/routines.css (class prefix kw-rt-).
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import "../styles/routines.css";
import { byId, regionOf } from "../data/index.ts";
import { hasAnim } from "../figure/index.ts";
import { formatMinutes, holdLabel, plural } from "../format.ts";
import { planSeconds, stepSeconds } from "../logic/plan.ts";
import { href, routinePath } from "../router.ts";
import type { ExerciseText, Kind, Region, Routine, RoutineItem, Settings } from "../types.ts";
import { Button } from "./Button.tsx";
import { cx } from "./cx.ts";
import { Sheet } from "./Sheet.tsx";
import { Thumb } from "./Thumb.tsx";

export interface KnownItem {
  item: RoutineItem;
  e: ExerciseText;
  /** position in routine.items (unknown ids are skipped, so this can differ from the list index) */
  at: number;
}

/** The items of a routine whose exercise the app can show, with their exercise. */
export function knownItems(items: readonly RoutineItem[]): KnownItem[] {
  const out: KnownItem[] = [];
  items.forEach((item, at) => {
    const e = byId(item.exercise);
    if (e) out.push({ item, e, at });
  });
  return out;
}

/** "2 × 45 Sek" for an exercise done on both sides, "45 Sek" otherwise; follows "gleichmässig". */
export function secondsLine(e: ExerciseText, item: RoutineItem, settings: Settings): string {
  const s = holdLabel(stepSeconds(e, item, settings));
  return e.unilateral ? `2 × ${s}` : s;
}

/** "Seitliche Hüfte, Hüftbeuger und Flanke"; more than three: "Seitliche Hüfte, Hüftbeuger und 2 weitere" */
export function focusTitle(names: readonly string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0]!;
  if (names.length > 3) return `${names[0]}, ${names[1]} und ${names.length - 2} weitere`;
  return `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`;
}

/** "12 Min · 9 Übungen" */
export function routineMeta(items: readonly RoutineItem[], settings: Settings): string {
  const n = knownItems(items).length;
  if (n === 0) return "Noch leer";
  return `${formatMinutes(planSeconds([...items], settings, byId))} · ${plural(n, "Übung", "Übungen")}`;
}

/** The regions to show for a routine: its focus, or (for an own routine without one) the main regions by time. */
export function routineRegions(r: Routine, settings: Settings, max = 4): Region[] {
  if (r.focus.length > 0) return r.focus.slice(0, max);
  const time = new Map<Region, number>();
  for (const { item, e } of knownItems(r.items)) {
    const region = regionOf(e);
    time.set(region, (time.get(region) ?? 0) + stepSeconds(e, item, settings) * (e.unilateral ? 2 : 1));
  }
  return [...time].sort((a, b) => b[1] - a[1]).slice(0, Math.min(max, 3)).map(([region]) => region);
}

/** Share (0 to 1) of the known exercises of a routine that are of the given kinds. */
export function kindShare(items: readonly RoutineItem[], kinds: readonly Kind[]): number {
  const known = knownItems(items);
  if (known.length === 0) return 0;
  return known.filter((k) => kinds.includes(k.e.kind)).length / known.length;
}

/** The step number of a routine: "Stufe 2" in its name or subtitle; null when it names none. */
export function stufeOf(r: Routine): number | null {
  const m = /Stufe\s*(\d+)/i.exec(`${r.name} ${r.subtitle}`);
  return m ? Number(m[1]) : null;
}

/** The short name of a step: "Kräftigen Stufe 1: Einstieg" gives "Einstieg"; without a colon the subtitle. */
export function stufeName(r: Routine): string {
  const i = r.name.indexOf(":");
  const rest = i >= 0 ? r.name.slice(i + 1).trim() : "";
  return rest || r.subtitle || r.name;
}

/** True for a strength and activation routine: at least 60 % of kinds "kraft" or "aktiv", with at least one "kraft". */
export function isStrength(r: Routine): boolean {
  // the calisthenics learning paths have their own group
  if (r.tags.includes("skill")) return false;
  return kindShare(r.items, ["kraft", "aktiv"]) >= 0.6 && kindShare(r.items, ["kraft"]) > 0;
}

/**
 * The strength routines split into the path (those that name a "Stufe", in order) and the rest
 * (targeted ones such as hip, shoulders, trunk), the rest by their average level.
 */
export function strengthPath(list: readonly Routine[]): { steps: Routine[]; more: Routine[] } {
  const strength = list.filter(isStrength);
  const avg = (r: Routine) => {
    const known = knownItems(r.items);
    return known.length === 0 ? 9 : known.reduce((sum, k) => sum + k.e.level, 0) / known.length;
  };
  const steps = strength.filter((r) => stufeOf(r) !== null).sort((a, b) => stufeOf(a)! - stufeOf(b)!);
  const more = strength.filter((r) => stufeOf(r) === null).sort((a, b) => avg(a) - avg(b));
  return { steps, more };
}

const NOTE_PART:{ kinds: Kind[]; label: string; key: "holdSeconds" | "moveSeconds" | "workSeconds" }[] = [
  { kinds: ["statisch"], label: "Dehnen", key: "holdSeconds" },
  { kinds: ["dynamisch", "aktiv"], label: "Bewegen", key: "moveSeconds" },
  { kinds: ["kraft"], label: "Kräftigen", key: "workSeconds" },
];

/**
 * The line under a routine while "gleichmässig" is on, for the kinds it contains:
 * "Gleichmässig: jede Dehnung 45 Sek", "Gleichmässig: jede Übung 45 Sek" or "Gleichmässig: Dehnen 45 Sek, Bewegen 30 Sek".
 * null while it is off.
 */
export function uniformNote(kinds: readonly Kind[], settings: Settings): string | null {
  if (!settings.uniform) return null;
  const present = NOTE_PART.filter((p) => p.kinds.some((k) => kinds.includes(k)));
  const parts = present.length > 0 ? present : [NOTE_PART[0]!];
  const values = parts.map((p) => Math.round(settings[p.key] ?? settings.moveSeconds));
  if (values.every((v) => v === values[0])) {
    const what = parts.length === 1 ? (parts[0]!.key === "holdSeconds" ? "jede Dehnung" : parts[0]!.key === "workSeconds" ? "jede Kraftübung" : "jede Bewegung") : "jede Übung";
    return `Gleichmässig: ${what} ${holdLabel(values[0]!)}`;
  }
  return `Gleichmässig: ${parts.map((p, i) => `${p.label} ${holdLabel(values[i]!)}`).join(", ")}`;
}

/** Three small stills of a routine, slightly overlapping. Decorative. */
export function StillStack({ ids, size = 44, className }: { ids: readonly string[]; size?: number; className?: string }) {
  const shown = ids.slice(0, 3);
  return (
    <span className={cx("kw-rt-stills", className)} aria-hidden="true" style={{ ["--still" as string]: `${size}px` }}>
      {shown.map((id, i) => (
        <span key={`${id}-${i}`} className="kw-rt-stills__one">
          <Thumb exercise={id} size={size} />
        </span>
      ))}
      {shown.length === 0 && <span className="kw-rt-stills__one kw-rt-stills__none" />}
    </span>
  );
}

export interface RoutineRowProps {
  routine: Routine;
  settings: Settings;
  /** before the text: the step of a path */
  lead?: ReactNode;
  /** own name line (default: routine.name), e.g. "Einstieg" on the strength path */
  name?: ReactNode;
  className?: string;
}

/** One routine in a list: name, subtitle, minutes and count, three stills. A link to the routine. */
export function RoutineRow({ routine, settings, lead, name, className }: RoutineRowProps) {
  // stills with an animation first (in a production build every exercise has one)
  const all = knownItems(routine.items).map((k) => k.e.id);
  const ids = [...all.filter((id) => hasAnim(id)), ...all.filter((id) => !hasAnim(id))];
  return (
    <a className={cx("kw-rt-row", className)} href={href(routinePath(routine.id))}>
      {lead}
      <span className="kw-rt-row__text">
        <span className="kw-rt-row__name">{name ?? routine.name}</span>
        {routine.subtitle && <span className="kw-rt-row__sub">{routine.subtitle}</span>}
        <span className="kw-rt-row__meta kw-num">{routineMeta(routine.items, settings)}</span>
      </span>
      <StillStack ids={ids} />
    </a>
  );
}

/** the longest name of a routine; lists wrap it to two lines */
export const NAME_MAX = 60;

/** "52 von 60 Zeichen" once a name comes close to NAME_MAX, otherwise null */
export function nameCount(name: string): string | null {
  return name.length >= NAME_MAX - 12 ? `${name.length} von ${NAME_MAX} Zeichen` : null;
}

/** The counter under a name field, shown once the name comes close to the limit. */
export function NameCount({ name, id }: { name: string; id?: string }) {
  const text = nameCount(name);
  return (
    <p id={id} className={cx("kw-rt-count kw-num", name.length >= NAME_MAX && "is-full")} aria-live="polite">
      {text ?? ""}
    </p>
  );
}

export interface NameSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** the name the field starts with */
  initial?: string;
  /** a short line above the field */
  text?: ReactNode;
  submitLabel: string;
  onSubmit: (name: string) => void;
}

/** A sheet that asks for a name: a field (with a counter near the limit) and one button. */
export function NameSheet({ open, onClose, title, initial = "", text, submitLabel, onSubmit }: NameSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {open && <NameForm initial={initial} text={text} submitLabel={submitLabel} onSubmit={onSubmit} />}
    </Sheet>
  );
}

function NameForm({ initial, text, submitLabel, onSubmit }: { initial: string; text?: ReactNode; submitLabel: string; onSubmit: (name: string) => void }) {
  const [name, setName] = useState(initial);
  const field = useId();
  const count = useId();
  const input = useRef<HTMLInputElement>(null);
  // the sheet takes the focus first; the field takes it right after
  useEffect(() => {
    const t = window.setTimeout(() => {
      input.current?.focus({ preventScroll: true });
      input.current?.select();
    }, 60);
    return () => window.clearTimeout(t);
  }, []);
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const clean = name.trim();
    if (clean) onSubmit(clean);
  };
  return (
    <form className="kw-rt-nameform" onSubmit={submit}>
      {text && <p className="kw-rt-nameform__text">{text}</p>}
      <label className="kw-label" htmlFor={field}>
        Name
      </label>
      <input
        ref={input}
        id={field}
        className="kw-rt-field"
        type="text"
        value={name}
        onChange={(ev) => setName(ev.target.value)}
        maxLength={NAME_MAX}
        aria-describedby={count}
        placeholder="Zum Beispiel Nach dem Training"
        autoComplete="off"
        enterKeyHint="done"
      />
      <NameCount name={name} id={count} />
      <Button type="submit" variant="primary" size="lg" block disabled={name.trim() === ""}>
        {submitLabel}
      </Button>
    </form>
  );
}
