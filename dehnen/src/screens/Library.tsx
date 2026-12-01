// Übungen: the library. A search field, filter chips that open small sheets, and one row per variation family,
// grouped by main region with the athlete's focus regions first.
// The filters live in a small store of this module, so they survive the way to an exercise and back.
// Other screens can link in with a query: #/uebungen?region=huefte_seitlich (also art, position, hilfsmittel, level, fav=1, q).
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import "../styles/library.css";
import { bases, equipmentLabel, EXERCISES, family, kindLabel, levelLabel, matches, positionLabel, regionLabel, regionOf, regionShort } from "../data/index.ts";
import { plural } from "../format.ts";
import { exercisePath, href, navigate, useRoute } from "../router.ts";
import { useStore } from "../store.ts";
import { EQUIPMENT, KINDS, POSITIONS, REGIONS } from "../types.ts";
import type { Equipment, ExerciseText, Kind, Position, Region } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Chip } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Empty } from "../ui/Empty.tsx";
import { ExerciseRow } from "../ui/ExerciseRow.tsx";
import { Icon } from "../ui/icons.tsx";
import { LevelDots } from "../ui/LevelDots.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Sheet } from "../ui/Sheet.tsx";

// ---------- the filters ----------

type Group = "region" | "kind" | "position" | "equipment" | "level";

const GROUPS: readonly Group[] = ["region", "kind", "position", "equipment", "level"];

const GROUP_LABEL: Record<Group, string> = {
  region: "Region",
  kind: "Art",
  position: "Position",
  equipment: "Hilfsmittel",
  level: "Level",
};

/** the name of each group in the address: #/uebungen?region=a,b&art=statisch */
const QUERY_KEY: Record<Group, string> = {
  region: "region",
  kind: "art",
  position: "position",
  equipment: "hilfsmittel",
  level: "level",
};

/** the key of "needs nothing" in the equipment group */
const NONE = "none";

const EQUIPMENT_SHORT: Record<Equipment, string> = {
  wand: "Wand",
  stuhl: "Stuhl",
  paddel: "Paddel",
  rolle: "Rolle",
  band: "Band",
  block: "Block",
  stange: "Stange",
  barren: "Barren",
};

interface Filters {
  q: string;
  fav: boolean;
  /** selected keys per group; within a group any may match, across groups all must */
  sel: Record<Group, readonly string[]>;
}

const EMPTY: Filters = { q: "", fav: false, sel: { region: [], kind: [], position: [], equipment: [], level: [] } };

let filters: Filters = EMPTY;
const listeners = new Set<() => void>();

function setFilters(next: Filters): void {
  filters = next;
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

const getFilters = (): Filters => filters;

function isActive(f: Filters): boolean {
  return f.q.trim() !== "" || f.fav || GROUPS.some((g) => f.sel[g].length > 0);
}

/** Does the exercise belong to this option of a group? */
function has(e: ExerciseText, g: Group, key: string): boolean {
  switch (g) {
    case "region":
      return e.regions.includes(key as Region);
    case "kind":
      return e.kind === key;
    case "position":
      return e.position === key;
    case "equipment":
      return key === NONE ? e.equipment.length === 0 : e.equipment.includes(key as Equipment);
    case "level":
      return String(e.level) === key;
  }
}

/** Does the exercise pass all filters (optionally leaving one group out, for the counts in its sheet)? */
function pass(e: ExerciseText, f: Filters, favs: ReadonlySet<string>, skip?: Group): boolean {
  if (f.fav && !favs.has(e.id)) return false;
  for (const g of GROUPS) {
    if (g === skip) continue;
    const keys = f.sel[g];
    if (keys.length > 0 && !keys.some((k) => has(e, g, k))) return false;
  }
  return matches(e, f.q);
}

interface Row {
  e: ExerciseText;
  /** how many other exercises the family has */
  more: number;
}

/** One row per family: the base, or the first variation that matches when the base does not. */
function rowsOf(f: Filters, favs: ReadonlySet<string>): Row[] {
  const out: Row[] = [];
  for (const base of bases()) {
    const members = family(base.id);
    const hit = members.find((m) => pass(m, f, favs));
    if (hit) out.push({ e: hit, more: members.length - 1 });
  }
  return out;
}

/** How many rows each option of a group would show, with all other filters as they are. */
function countsOf(g: Group, keys: readonly string[], f: Filters, favs: ReadonlySet<string>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of keys) out[k] = 0;
  for (const base of bases()) {
    const members = family(base.id).filter((m) => pass(m, f, favs, g));
    if (members.length === 0) continue;
    for (const k of keys) if (members.some((m) => has(m, g, k))) out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}

// the options of every group, without those no exercise has
const USED_REGIONS: Region[] = REGIONS.filter((r) => EXERCISES.some((e) => e.regions.includes(r)));
const USED_KINDS: Kind[] = KINDS.filter((k) => EXERCISES.some((e) => e.kind === k));
const USED_POSITIONS: Position[] = POSITIONS.filter((p) => EXERCISES.some((e) => e.position === p));
const USED_EQUIPMENT: string[] = [NONE, ...EQUIPMENT].filter((q) => EXERCISES.some((e) => has(e, "equipment", q)));
const LEVELS: string[] = ["1", "2", "3"];

/** Focus regions first, then the rest in the order of the catalogue. */
function regionOrder(focus: readonly Region[]): Region[] {
  const first = REGIONS.filter((r) => focus.includes(r)).sort((a, b) => focus.indexOf(a) - focus.indexOf(b));
  return [...first, ...REGIONS.filter((r) => !focus.includes(r))];
}

function keysOf(g: Group, focus: readonly Region[]): readonly string[] {
  switch (g) {
    case "region":
      return regionOrder(focus).filter((r) => USED_REGIONS.includes(r));
    case "kind":
      return USED_KINDS;
    case "position":
      return USED_POSITIONS;
    case "equipment":
      return USED_EQUIPMENT;
    case "level":
      return LEVELS;
  }
}

/** The full label of an option (sheet) and a short one (chip). */
function labelOf(g: Group, key: string): { label: string; short: string } {
  switch (g) {
    case "region":
      return { label: regionLabel(key as Region), short: regionShort(key as Region) };
    case "kind": {
      const l = kindLabel(key as Kind);
      return { label: l, short: l };
    }
    case "position": {
      const l = positionLabel(key as Position);
      return { label: l, short: l };
    }
    case "equipment":
      return key === NONE ? { label: "Ohne Hilfsmittel", short: "Ohne Hilfsmittel" } : { label: equipmentLabel(key as Equipment), short: EQUIPMENT_SHORT[key as Equipment] ?? key };
    case "level": {
      const l = levelLabel(Number(key) as 1 | 2 | 3);
      return { label: l, short: l };
    }
  }
}

const VALID: Record<Group, readonly string[]> = {
  region: REGIONS,
  kind: KINDS,
  position: POSITIONS,
  equipment: [NONE, ...EQUIPMENT],
  level: LEVELS,
};

/** Filters from the query of the address, or null if it carries none. */
function fromQuery(query: Record<string, string>): Filters | null {
  const sel: Record<Group, readonly string[]> = { ...EMPTY.sel };
  let found = false;
  for (const g of GROUPS) {
    const raw = query[QUERY_KEY[g]];
    if (!raw) continue;
    const keys = VALID[g].filter((k) => raw.split(",").includes(k));
    if (keys.length > 0) {
      sel[g] = keys;
      found = true;
    }
  }
  const q = query.q ?? "";
  const fav = query.fav === "1";
  return found || q !== "" || fav ? { q, fav, sel } : null;
}

// ---------- rows that draw their picture only once they come near the screen ----------

/** ids of rows that were drawn before: on the way back from an exercise they are complete at once, so the scroll position fits */
const seen = new Set<string>();
const observers = new WeakMap<Element, IntersectionObserver>();
const waiting = new WeakMap<Element, () => void>();

/** Calls back once when the element comes near the visible part of its scroll area. */
function whenNear(el: Element, cb: () => void): () => void {
  const root = el.closest(".kw-screen__scroll");
  if (!root || typeof IntersectionObserver === "undefined") {
    cb();
    return () => {};
  }
  let io = observers.get(root);
  if (!io) {
    const made = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const run = waiting.get(en.target);
          waiting.delete(en.target);
          made.unobserve(en.target);
          run?.();
        }
      },
      { root, rootMargin: "700px 0px" },
    );
    observers.set(root, made);
    io = made;
  }
  const watcher = io;
  waiting.set(el, cb);
  watcher.observe(el);
  return () => {
    waiting.delete(el);
    watcher.unobserve(el);
  };
}

function metaLine(e: ExerciseText): string {
  const parts = [kindLabel(e.kind), positionLabel(e.position)];
  if (e.equipment.length > 0) parts.push(e.equipment.map((q) => EQUIPMENT_SHORT[q] ?? q).join(", "));
  return parts.join(" · ");
}

function familyNote(e: ExerciseText, more: number): string | null {
  if (e.variant === null) return more > 0 ? `+${more} ${more === 1 ? "Variante" : "Varianten"}` : null;
  return more > 1 ? `Variante · ${more - 1} weitere` : "Variante";
}

interface LibraryRowProps {
  exercise: ExerciseText;
  more: number;
  favorite: boolean;
  hidden: boolean;
}

const LibraryRow = memo(function LibraryRow({ exercise: e, more, favorite, hidden }: LibraryRowProps) {
  const ref = useRef<HTMLLIElement>(null);
  const [drawn, setDrawn] = useState(() => seen.has(e.id));

  useEffect(() => {
    const el = ref.current;
    if (drawn || !el) return;
    return whenNear(el, () => {
      seen.add(e.id);
      setDrawn(true);
    });
  }, [drawn, e.id]);

  const to = href(exercisePath(e.id));
  const note = familyNote(e, more);
  return (
    <li ref={ref} className="kw-lib-item">
      {drawn ? (
        <ExerciseRow
          className="kw-lib-row"
          exercise={e}
          href={to}
          name={
            <>
              {e.name}
              {favorite && <span className="kw-sr">, Favorit</span>}
              {hidden && <span className="kw-sr">, wird nicht vorgeschlagen</span>}
            </>
          }
          meta={
            <>
              <span className="kw-lib-row__meta">{metaLine(e)}</span>
              <span className="kw-lib-row__facts">
                <span className="kw-lib-row__level">
                  <LevelDots level={e.level} decorative />
                  {levelLabel(e.level)}
                </span>
                {note && <span>{note}</span>}
              </span>
            </>
          }
          trailing={
            favorite || hidden ? (
              <>
                {hidden && <Icon name="eye-off" size={16} />}
                {favorite && <Icon name="heart-filled" size={16} className="kw-accent" />}
              </>
            ) : undefined
          }
        />
      ) : (
        <a className="kw-lib-wait" href={to}>
          {e.name}
        </a>
      )}
    </li>
  );
});

// ---------- the words of the list, explained ----------

const KIND_HELP: Record<Kind, string> = {
  statisch: "Du gehst in eine Position und hältst sie ruhig. Der Muskel wird dabei langsam länger.",
  dynamisch: "Ruhige, fliessende Bewegungen. Sie machen Gelenke beweglich und Muskeln warm.",
  aktiv: "Leichte Übungen, die einen Muskel aufwecken, damit er im Boot mitarbeitet.",
  kraft: "Etwas mehr Anstrengung mit dem eigenen Körper. Macht Muskeln stärker und stabiler.",
};

const LEVEL_HELP: Record<1 | 2 | 3, string> = {
  1: "Gut für den Einstieg.",
  2: "Braucht etwas Beweglichkeit oder Kraft.",
  3: "Für Geübte.",
};

/** A small sheet that explains the words of the list: the four kinds, Grundübung and Variante, the level dots. */
export function TermsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Kurz erklärt">
      <div className="kw-terms">
        <section className="kw-terms__group">
          <h3 className="kw-label">Die vier Arten</h3>
          <dl>
            {KINDS.map((k) => (
              <div key={k} className="kw-terms__row">
                <dt>{kindLabel(k)}</dt>
                <dd>{KIND_HELP[k]}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="kw-terms__group">
          <h3 className="kw-label">Grundübung und Varianten</h3>
          <dl>
            <div className="kw-terms__row">
              <dt>Grundübung</dt>
              <dd>Die Hauptform einer Übung. So steht sie in der Liste.</dd>
            </div>
            <div className="kw-terms__row">
              <dt>Variante</dt>
              <dd>Die gleiche Übung, etwas anders gemacht: leichter, fordernder oder mit einem Hilfsmittel. Die Punkte zeigen dir, wie fordernd sie ist.</dd>
            </div>
          </dl>
        </section>
        <section className="kw-terms__group">
          <h3 className="kw-label">Die Punkte</h3>
          <dl>
            {([1, 2, 3] as const).map((l) => (
              <div key={l} className="kw-terms__row">
                <dt className="kw-terms__level">
                  <LevelDots level={l} decorative />
                  {levelLabel(l)}
                </dt>
                <dd>{LEVEL_HELP[l]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Sheet>
  );
}

// ---------- the screen ----------

interface FilterChipProps {
  group: Group;
  selected: readonly string[];
  open: boolean;
  onOpen: () => void;
}

function FilterChip({ group, selected, open, onOpen }: FilterChipProps) {
  const first = selected[0];
  const on = first !== undefined;
  const summary = on ? labelOf(group, first).short + (selected.length > 1 ? ` +${selected.length - 1}` : "") : null;
  return (
    <button type="button" className={cx("kw-chip kw-lib-chip", on && "is-selected")} aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}>
      {summary !== null ? (
        <span>
          <span className="kw-sr">{GROUP_LABEL[group]}: </span>
          {summary}
        </span>
      ) : (
        <span>{GROUP_LABEL[group]}</span>
      )}
      <Icon name="down" size={14} />
    </button>
  );
}

/** The four kinds as one quiet row of tabs right under the search: Alle, Dehnen, Mobilisieren, Aktivieren, Kräftigen. */
function KindTabs({ selected, onChange }: { selected: readonly string[]; onChange: (kinds: string[]) => void }) {
  const options: { key: string | null; label: string }[] = [{ key: null, label: "Alle" }, ...USED_KINDS.map((k) => ({ key: k as string, label: kindLabel(k) }))];
  const current = selected.length === 0 ? null : selected.length === 1 ? selected[0]! : undefined;
  return (
    <div className="kw-lib-kinds kw-strip" role="radiogroup" aria-label="Art">
      {options.map((o) => {
        const on = o.key === current;
        return (
          <button key={o.key ?? "all"} type="button" role="radio" aria-checked={on} className={cx("kw-lib-kind", on && "is-selected")} onClick={() => onChange(o.key === null ? [] : [o.key])}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Library() {
  const route = useRoute();
  const settingsFocus = useStore((s) => s.settings.focus);
  const favorites = useStore((s) => s.favorites);
  const hiddenIds = useStore((s) => s.hidden);

  // a link from another screen can bring filters along; they are taken over once, then the address is cleaned
  const taken = useRef(false);
  if (!taken.current) {
    taken.current = true;
    const next = fromQuery(route.query);
    if (next) filters = next;
  }
  useEffect(() => {
    if (Object.keys(route.query).length === 0) return;
    navigate("/uebungen", { replace: true, nav: "none", keepScroll: true });
  }, [route.query]);

  const f = useSyncExternalStore(subscribe, getFilters, getFilters);
  const [sheet, setSheet] = useState<{ group: Group; open: boolean }>({ group: "region", open: false });
  const [terms, setTerms] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const favs = useMemo(() => new Set(favorites), [favorites]);
  const hidden = useMemo(() => new Set(hiddenIds), [hiddenIds]);
  const rows = useMemo(() => rowsOf(f, favs), [f, favs]);
  const order = useMemo(() => regionOrder(settingsFocus), [settingsFocus]);
  const groups = useMemo(() => {
    const by = new Map<Region, Row[]>();
    for (const row of rows) {
      const r = regionOf(row.e);
      const bucket = by.get(r);
      if (bucket) bucket.push(row);
      else by.set(r, [row]);
    }
    return order.flatMap((region) => {
      const bucket = by.get(region);
      return bucket ? [{ region, rows: bucket }] : [];
    });
  }, [rows, order]);

  const active = isActive(f);
  const sheetKeys = useMemo(() => keysOf(sheet.group, settingsFocus), [sheet.group, settingsFocus]);
  const counts = useMemo(() => (sheet.open ? countsOf(sheet.group, sheetKeys, f, favs) : {}), [sheet.open, sheet.group, sheetKeys, f, favs]);

  // a changed filter starts at the top of the new list
  const stamp = JSON.stringify(f);
  const lastStamp = useRef(stamp);
  useEffect(() => {
    if (lastStamp.current === stamp) return;
    lastStamp.current = stamp;
    list.current?.closest(".kw-screen__scroll")?.scrollTo({ top: 0 });
  }, [stamp]);

  const patch = (p: Partial<Filters>) => setFilters({ ...getFilters(), ...p });
  const reset = () => setFilters(EMPTY);
  const toggle = (g: Group, key: string, on: boolean) => {
    const now = getFilters();
    const keys = keysOf(g, settingsFocus).filter((k) => (k === key ? on : now.sel[g].includes(k)));
    setFilters({ ...now, sel: { ...now.sel, [g]: keys } });
  };
  const closeSheet = () => setSheet((s) => ({ ...s, open: false }));

  if (EXERCISES.length === 0) {
    return (
      <Screen title="Übungen">
        <Empty icon="exercises" title="Noch keine Übungen">
          Sobald die ersten Übungen bereit sind, findest du sie hier.
        </Empty>
      </Screen>
    );
  }

  const baseCount = bases().length;
  const group = sheet.group;
  const groupSelected = f.sel[group];
  const onlyFavorites = f.fav && favorites.length === 0;

  return (
    <Screen
      className="kw-lib"
      title="Übungen"
      eyebrow={
        <span className={active ? "kw-accent" : undefined} aria-live="polite" aria-atomic="true">
          {active ? `${rows.length} Treffer` : `${plural(baseCount, "Übung", "Übungen")} und ${plural(EXERCISES.length - baseCount, "Variante", "Varianten")}`}
        </span>
      }
      actions={
        <>
          {active && (
            <Button variant="ghost" size="sm" icon="close" onClick={reset} aria-label="Filter und Suche zurücksetzen">
              Zurücksetzen
            </Button>
          )}
          <IconButton icon="info" label="Begriffe erklärt" aria-haspopup="dialog" onClick={() => setTerms(true)} />
        </>
      }
      subheader={
        <div className="kw-lib-sub">
          <form
            className="kw-lib-search"
            role="search"
            onSubmit={(ev) => {
              ev.preventDefault();
              input.current?.blur();
            }}
          >
            <Icon name="search" size={20} className="kw-lib-search__icon" />
            <input
              ref={input}
              className="kw-lib-search__input"
              type="search"
              value={f.q}
              onChange={(ev) => patch({ q: ev.target.value })}
              onKeyDown={(ev) => {
                if (ev.key === "Escape" && f.q !== "") {
                  ev.preventDefault();
                  patch({ q: "" });
                }
              }}
              placeholder="Name, Bereich oder Position"
              aria-label="Übungen suchen"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            {f.q !== "" && (
              <IconButton
                className="kw-lib-search__clear"
                icon="close"
                label="Suche löschen"
                onClick={() => {
                  patch({ q: "" });
                  input.current?.focus();
                }}
              />
            )}
          </form>
          <KindTabs selected={f.sel.kind} onChange={(kind) => patch({ sel: { ...getFilters().sel, kind } })} />
          <div className="kw-strip kw-lib-filters" role="group" aria-label="Filter">
            <Chip icon={f.fav ? "heart-filled" : "heart"} selected={f.fav} onChange={(fav) => patch({ fav })}>
              Favoriten
            </Chip>
            {GROUPS.filter((g) => g !== "kind").map((g) => (
              <FilterChip key={g} group={g} selected={f.sel[g]} open={sheet.open && sheet.group === g} onOpen={() => setSheet({ group: g, open: true })} />
            ))}
          </div>
        </div>
      }
    >
      <div ref={list} className="kw-lib-list">
        {groups.length === 0 ? (
          onlyFavorites ? (
            <Empty icon="heart" title="Noch keine Favoriten" action={<Button onClick={reset}>Alle Übungen zeigen</Button>}>
              Tippe bei einer Übung auf das Herz, dann findest du sie hier wieder.
            </Empty>
          ) : (
            <Empty icon="search" title="Nichts gefunden" action={<Button onClick={reset}>Filter zurücksetzen</Button>}>
              Mit weniger Filtern oder einem anderen Suchwort zeigt sich mehr.
            </Empty>
          )
        ) : (
          groups.map(({ region, rows: bucket }) => (
            <Section key={region} className="kw-lib-group" label={regionLabel(region)} tone={settingsFocus.includes(region) ? "accent" : "default"} action={<span className="kw-num">{bucket.length}</span>}>
              <ul className="kw-list">
                {bucket.map(({ e, more }) => (
                  <LibraryRow key={e.id} exercise={e} more={more} favorite={favs.has(e.id)} hidden={hidden.has(e.id)} />
                ))}
              </ul>
            </Section>
          ))
        )}
      </div>

      <Sheet
        open={sheet.open}
        onClose={closeSheet}
        title={GROUP_LABEL[group]}
        footer={
          <div className="kw-lib-sheetfoot">
            <Button variant="ghost" disabled={groupSelected.length === 0} onClick={() => patch({ sel: { ...getFilters().sel, [group]: [] } })}>
              Auswahl löschen
            </Button>
            <Button variant="primary" onClick={closeSheet}>
              {rows.length > 0 ? `${plural(rows.length, "Übung", "Übungen")} zeigen` : "Keine Treffer"}
            </Button>
          </div>
        }
      >
        <div className="kw-lib-options" role="group" aria-label={GROUP_LABEL[group]}>
          {sheetKeys.map((key) => {
            const on = groupSelected.includes(key);
            const n = counts[key] ?? 0;
            return (
              <Chip key={key} selected={on} count={n} disabled={n === 0 && !on} onChange={(next) => toggle(group, key, next)}>
                {group === "level" ? (
                  <span className="kw-lib-level">
                    <LevelDots level={Number(key) as 1 | 2 | 3} decorative />
                    {labelOf(group, key).label}
                  </span>
                ) : (
                  labelOf(group, key).label
                )}
              </Chip>
            );
          })}
        </div>
        {group === "region" && <p className="kw-lib-note">Zeigt auch Übungen, die den Bereich mitdehnen.</p>}
      </Sheet>
      <TermsSheet open={terms} onClose={() => setTerms(false)} />
    </Screen>
  );
}
