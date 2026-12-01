// Routinen: the way into the mixer, the built-in routines in a few simple groups, and the athlete's own.
// The groups follow plain rules on kinds, tags, focus and length, so they work for any list of routines.
import { useMemo, useState } from "react";
import "../styles/routines.css";
import { byId, ROUTINES } from "../data/index.ts";
import { plural } from "../format.ts";
import { planSeconds } from "../logic/plan.ts";
import { href, navigate, routinePath } from "../router.ts";
import { newId, saveRoutine, useStore } from "../store.ts";
import type { Routine, Settings } from "../types.ts";
import { Button } from "../ui/Button.tsx";
import { Empty } from "../ui/Empty.tsx";
import { Icon } from "../ui/icons.tsx";
import { isStrength, NameSheet, RoutineRow, strengthPath, stufeName } from "../ui/routine-kit.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";

type GroupId = "paddeln" | "schwerpunkt" | "kraft" | "skill" | "kurz" | "tag";

const GROUP_LABEL: Record<GroupId, string> = {
  paddeln: "Rund ums Paddeln",
  schwerpunkt: "Schwerpunkt",
  kraft: "Kräftigen und Aktivieren",
  skill: "Calisthenics lernen",
  kurz: "Kurz",
  tag: "Morgens und abends",
};

const GROUP_ORDER: GroupId[] = ["paddeln", "schwerpunkt", "kraft", "skill", "kurz", "tag"];

/** a routine that shows fewer minutes than this is short */
const SHORT_MINUTES = 8;

/**
 * Which group a routine belongs to:
 *   mostly strength exercises: Kräftigen und Aktivieren (a path, Stufe 1, 2, 3);
 *   tagged for warming up, or for after training with a broad focus (three regions or more): Rund ums Paddeln;
 *   tagged for the morning or the evening with a broad focus: Morgens und abends;
 *   the rest (one or two focus regions): Schwerpunkt.
 * Short ones (under 8 minutes) form their own group when there are at least two.
 */
function groupOf(r: Routine): GroupId {
  if (r.tags.includes("skill")) return "skill";
  if (isStrength(r)) return "kraft";
  const broad = r.focus.length >= 3;
  const daily = r.tags.includes("morgen") || r.tags.includes("abend");
  if (r.tags.includes("aufwaermen") && !r.tags.includes("morgen")) return "paddeln";
  if (daily && broad) return "tag";
  if (r.tags.includes("cooldown") && broad) return "paddeln";
  return "schwerpunkt";
}

function grouped(list: readonly Routine[], settings: Settings): { id: GroupId; routines: Routine[] }[] {
  const map = new Map<GroupId, Routine[]>(GROUP_ORDER.map((g) => [g, []]));
  const short: Routine[] = [];
  for (const r of list) {
    const g = groupOf(r);
    // strength keeps its path, the daily ones stay together
    if (g !== "kraft" && g !== "skill" && g !== "tag" && Math.round(planSeconds(r.items, settings, byId) / 60) < SHORT_MINUTES) short.push(r);
    map.get(g)!.push(r);
  }
  if (short.length >= 2) {
    for (const r of short) {
      const g = groupOf(r);
      map.set(g, map.get(g)!.filter((x) => x !== r));
    }
    map.set("kurz", short);
  }
  return GROUP_ORDER.map((id) => ({ id, routines: map.get(id)! })).filter((g) => g.routines.length > 0);
}

export function Routines() {
  const settings = useStore((s) => s.settings);
  const own = useStore((s) => s.routines);
  const [naming, setNaming] = useState(false);

  const groups = useMemo(() => grouped(ROUTINES, settings), [settings]);

  const create = (name: string) => {
    const id = newId("eigene");
    saveRoutine({ id, name, subtitle: "", description: "", focus: [], tags: [], items: [], custom: true });
    setNaming(false);
    navigate(`${routinePath(id)}?edit=1`, { nav: "forward" });
  };

  const ownSection = (
    <Section
      key="own"
      label="Eigene Routinen"
      action={
        own.length > 0 && (
          <Button variant="ghost" size="sm" icon="plus" onClick={() => setNaming(true)}>
            Neue Routine
          </Button>
        )
      }
    >
      {own.length > 0 ? (
        <ul className="kw-list">
          {own.map((r) => (
            <li key={r.id}>
              <RoutineRow routine={r} settings={settings} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          compact
          icon="routines"
          title="Noch keine eigene Routine"
          action={
            <Button size="sm" icon="plus" onClick={() => setNaming(true)}>
              Neue Routine
            </Button>
          }
        >
          Stell dir deine Abfolge selbst zusammen, oder kopiere eine der Routinen hier und pass sie an.
        </Empty>
      )}
    </Section>
  );

  return (
    <Screen title="Routinen" eyebrow={plural(ROUTINES.length + own.length, "Routine", "Routinen")}>
      <a className="kw-rt-mix kw-surface" href={href("/mix")}>
        <span className="kw-rt-mix__icon" aria-hidden="true">
          <Icon name="shuffle" size={22} />
        </span>
        <span className="kw-rt-mix__text">
          <span className="kw-rt-mix__title">Eigene Session mischen</span>
          <span className="kw-rt-mix__sub">Dauer, Schwerpunkt und Art wählst du selbst</span>
        </span>
        <Icon name="forward" size={20} className="kw-rt-mix__go" />
      </a>

      {own.length > 0 && ownSection}

      {groups.map((g) =>
        g.id === "kraft" ? (
          <StrengthSection key={g.id} routines={g.routines} settings={settings} />
        ) : (
          <Section key={g.id} label={GROUP_LABEL[g.id]} action={g.id === "kurz" ? <span>unter 8 Min</span> : g.id === "skill" ? <span>Lernpfade</span> : undefined}>
            <ul className="kw-list">
              {g.routines.map((r) => (
                <li key={r.id}>
                  <RoutineRow routine={r} settings={settings} />
                </li>
              ))}
            </ul>
          </Section>
        ),
      )}

      {own.length === 0 && ownSection}

      <NameSheet
        open={naming}
        onClose={() => setNaming(false)}
        title="Neue Routine"
        text="Gib ihr einen Namen. Danach wählst du die Übungen aus."
        submitLabel="Anlegen"
        onSubmit={create}
      />
    </Screen>
  );
}

/** Kräftigen und Aktivieren: the path Stufe 1, 2, 3 joined by a thin line, then the targeted strength routines. */
function StrengthSection({ routines, settings }: { routines: Routine[]; settings: Settings }) {
  const { steps, more } = strengthPath(routines);
  return (
    <Section label={GROUP_LABEL.kraft} action={steps.length > 0 && <span className="kw-num">{plural(steps.length, "Stufe", "Stufen")}</span>}>
      <p className="kw-rt-lead">Leichte Kraft mit dem eigenen Körper, zwei, drei Mal pro Woche. Jede Stufe macht die Übungen etwas schwerer: längere Hebel, ein Bein statt zwei, mehr Kontrolle.</p>
      {steps.length > 1 && (
        <p className="kw-rt-rule">
          <Icon name="info" size={18} />
          <span>
            Fang bei Stufe 1 an. Geh eine Stufe weiter, wenn du alle Übungen sauber und ruhig atmend bis zum Schluss schaffst. Meist ist das nach fünf bis sechs Mal so weit.
          </span>
        </p>
      )}
      {steps.length > 0 && (
        <ol className="kw-rt-path">
          {steps.map((r, i) => (
            <li key={r.id}>
              <RoutineRow
                routine={r}
                settings={settings}
                name={
                  <>
                    <span className="kw-sr">{r.name}</span>
                    <span aria-hidden="true">Stufe {i + 1}: {stufeName(r)}</span>
                  </>
                }
                lead={
                  <span className="kw-rt-step" aria-hidden="true">
                    <span className="kw-rt-step__num">{i + 1}</span>
                  </span>
                }
              />
            </li>
          ))}
        </ol>
      )}
      {more.length > 0 && (
        <>
          <p className="kw-label kw-rt-sublabel">Gezielt aktivieren</p>
          <ul className="kw-list">
            {more.map((r) => (
              <li key={r.id}>
                <RoutineRow routine={r} settings={settings} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
