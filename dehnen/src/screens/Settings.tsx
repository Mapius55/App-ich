// Einstellungen: rhythm, cues, what fits the athlete, data, about. Every control saves at once.
import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import "../styles/settings.css";
import { byIds, LEVEL_LABEL } from "../data/index.ts";
import { fullDate } from "../format.ts";
import { navigate } from "../router.ts";
import { exportData, importData, resetAll, setSettings, toggleHidden, useStore } from "../store.ts";
import { EQUIPMENT, EQUIPMENT_LABEL, REGION_LABEL, REGIONS } from "../types.ts";
import type { Discipline, Equipment, Region, Settings as SettingsData, Side } from "../types.ts";
import { Button } from "../ui/Button.tsx";
import { Chip } from "../ui/Chip.tsx";
import { ExerciseRow } from "../ui/ExerciseRow.tsx";
import { useToday } from "../ui/hooks.ts";
import { Icon } from "../ui/icons.tsx";
import { LevelDots } from "../ui/LevelDots.tsx";
import { Screen } from "../ui/Screen.tsx";
import { Section } from "../ui/Section.tsx";
import { Segmented } from "../ui/Segmented.tsx";
import { Sheet } from "../ui/Sheet.tsx";
import { toast } from "../ui/Toast.tsx";
import { Toggle } from "../ui/Toggle.tsx";

const VERSION = "1.0";

const HOLD = [20, 30, 45, 60, 90, 120] as const;
const MOVE = [30, 45, 60, 90] as const;
const WORK = [20, 30, 40, 45, 60] as const;
const TRANSITION = [5, 8, 10, 15, 20] as const;
const SWITCH = [3, 5, 8, 10] as const;

const SIDES = [
  { value: "L" as Side, label: "Links" },
  { value: "R" as Side, label: "Rechts" },
];

const BOATS = [
  { value: "k1" as Discipline, label: "K1", ariaLabel: "Kajak, K1" },
  { value: "c1" as Discipline, label: "C1", ariaLabel: "Canadier, C1" },
  { value: "beide" as Discipline, label: "Beide" },
];

const LEVELS = ([1, 2, 3] as const).map((l) => ({
  value: l,
  ariaLabel: `Bis ${LEVEL_LABEL[l]}`,
  label: (
    <span className="kw-set-level">
      <LevelDots level={l} size={5} decorative />
      {LEVEL_LABEL[l]}
    </span>
  ),
}));

/** the offered seconds, plus the stored value if it came from elsewhere (an imported backup) */
function secondsOptions(values: readonly number[], current: number) {
  const all = values.includes(current) ? [...values] : [...values, current].sort((a, b) => a - b);
  return all.map((v) => ({ value: v, label: String(v), ariaLabel: `${v} Sekunden` }));
}

function installed(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

export function Settings() {
  const settings = useStore((s) => s.settings);
  return (
    <Screen back="/" title="Einstellungen" className="kw-set">
      <Rhythm settings={settings} />
      <Cues settings={settings} />
      <ForYou settings={settings} />
      <Data />
      <About />
    </Screen>
  );
}

// ---------- building blocks ----------

function Group({ children }: { children: ReactNode }) {
  return <div className="kw-set-group">{children}</div>;
}

function Choice<T extends string | number>({ label, hint, options, value, onChange }: { label: string; hint?: string; options: readonly { value: T; label: ReactNode; ariaLabel?: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="kw-set-row">
      <div className="kw-set-row__head">
        <span className="kw-set-row__label">{label}</span>
        {hint && <span className="kw-set-row__hint">{hint}</span>}
      </div>
      <Segmented label={hint ? `${label}, ${hint}` : label} options={options} value={value} onChange={onChange} />
    </div>
  );
}

// ---------- Rhythmus ----------

function Rhythm({ settings }: { settings: SettingsData }) {
  return (
    <Section label="Rhythmus">
      <Group>
        <Toggle
          checked={settings.uniform}
          onChange={(uniform) => setSettings({ uniform })}
          label="Gleichmässig"
          description="Jede Dehnung gleich lang, links und rechts gleich, gleiche Pause dazwischen."
        />
        {settings.uniform ? (
          <>
            <Choice label="Halten" hint="Sekunden pro Seite" options={secondsOptions(HOLD, settings.holdSeconds)} value={settings.holdSeconds} onChange={(holdSeconds) => setSettings({ holdSeconds })} />
            <Choice label="Mobilisieren" hint="Sekunden pro Seite" options={secondsOptions(MOVE, settings.moveSeconds)} value={settings.moveSeconds} onChange={(moveSeconds) => setSettings({ moveSeconds })} />
            <Choice label="Kräftigen" hint="Sekunden pro Seite" options={secondsOptions(WORK, settings.workSeconds)} value={settings.workSeconds} onChange={(workSeconds) => setSettings({ workSeconds })} />
          </>
        ) : (
          <p className="kw-set-row kw-set-note">Jede Übung läuft mit ihrer eigenen Dauer. Links und rechts bleiben gleich lang.</p>
        )}
        <Choice
          label="Wechsel zur nächsten Übung"
          hint="Sekunden"
          options={secondsOptions(TRANSITION, settings.transitionSeconds)}
          value={settings.transitionSeconds}
          onChange={(transitionSeconds) => setSettings({ transitionSeconds })}
        />
        <Choice label="Seitenwechsel" hint="Sekunden" options={secondsOptions(SWITCH, settings.switchSeconds)} value={settings.switchSeconds} onChange={(switchSeconds) => setSettings({ switchSeconds })} />
        <Choice label="Zuerst" hint="bei einseitigen Übungen" options={SIDES} value={settings.firstSide} onChange={(firstSide) => setSettings({ firstSide })} />
      </Group>
    </Section>
  );
}

// ---------- Hinweise ----------

function Cues({ settings }: { settings: SettingsData }) {
  return (
    <Section label="Hinweise">
      <Group>
        <Toggle
          checked={settings.haptics}
          onChange={(haptics) => setSettings({ haptics })}
          label="Vibration bei Wechsel"
          description="Das iPhone lässt Websites nicht vibrieren. Dort zeigt dir der Lichtblitz den Wechsel."
        />
        <Toggle checked={settings.flash} onChange={(flash) => setSettings({ flash })} label="Lichtblitz bei Wechsel" description="Der Bildschirm leuchtet kurz auf, gut zu sehen aus dem Augenwinkel." />
        <Toggle checked={settings.keepAwake} onChange={(keepAwake) => setSettings({ keepAwake })} label="Bildschirm wach halten" description="Solange eine Session läuft." />
      </Group>
      <p className="kw-set-info">
        <Icon name="music" size={20} />
        <span>Kehrwasser spielt nie Töne ab. Deine Musik läuft weiter.</span>
      </p>
    </Section>
  );
}

// ---------- Für dich ----------

function toggledList<T>(list: readonly T[], item: T, on: boolean): T[] {
  const without = list.filter((x) => x !== item);
  return on ? [...without, item] : without;
}

function ForYou({ settings }: { settings: SettingsData }) {
  const setFocus = (r: Region, on: boolean) => setSettings({ focus: REGIONS.filter((x) => toggledList(settings.focus, r, on).includes(x)) });
  const setEquipment = (q: Equipment, on: boolean) => setSettings({ equipment: EQUIPMENT.filter((x) => toggledList(settings.equipment, q, on).includes(x)) });
  return (
    <Section label="Für dich">
      <Group>
        <Choice label="Boot" options={BOATS} value={settings.discipline} onChange={(discipline) => setSettings({ discipline })} />
        <div className="kw-set-row">
          <div className="kw-set-row__head">
            <span className="kw-set-row__label">Schwerpunkte</span>
            <span className="kw-set-row__hint">bekommen mehr Gewicht</span>
          </div>
          <div className="kw-set-chips" role="group" aria-label="Schwerpunkte">
            {REGIONS.map((r) => (
              <Chip key={r} selected={settings.focus.includes(r)} onChange={(on) => setFocus(r, on)}>
                {REGION_LABEL[r]}
              </Chip>
            ))}
          </div>
        </div>
        <div className="kw-set-row">
          <div className="kw-set-row__head">
            <span className="kw-set-row__label">Hilfsmittel, die du hast</span>
          </div>
          <div className="kw-set-chips" role="group" aria-label="Hilfsmittel, die du hast">
            {EQUIPMENT.map((q) => (
              <Chip key={q} selected={settings.equipment.includes(q)} onChange={(on) => setEquipment(q, on)}>
                {EQUIPMENT_LABEL[q]}
              </Chip>
            ))}
          </div>
          <p className="kw-set-row__foot">Übungen ohne Hilfsmittel kommen immer vor.</p>
        </div>
        <Choice label="Schwierigkeit bis" options={LEVELS} value={settings.maxLevel} onChange={(maxLevel) => setSettings({ maxLevel })} />
      </Group>
    </Section>
  );
}

// ---------- Daten ----------

interface Pending {
  text: string;
  /** date of the backup, if it says */
  date: string | null;
}

function Data() {
  const today = useToday();
  const hiddenIds = useStore((s) => s.hidden);
  const hidden = useMemo(() => byIds(hiddenIds), [hiddenIds]);
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [resetting, setResetting] = useState(false);

  const save = () => {
    try {
      const blob = new Blob([exportData()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kehrwasser-${today}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast("Sicherung erstellt", { icon: "download" });
    } catch {
      toast("Die Sicherung hat nicht geklappt.");
    }
  };

  const picked = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    let text = "";
    try {
      text = await f.text();
      const raw: unknown = JSON.parse(text);
      if (typeof raw !== "object" || raw === null) throw new Error("no object");
      const at = (raw as { exportedAt?: unknown }).exportedAt;
      const d = typeof at === "string" ? new Date(at) : null;
      setPending({ text, date: d && !Number.isNaN(d.getTime()) ? fullDate(d) : null });
    } catch {
      toast("Diese Datei ist keine Sicherung von Kehrwasser.", { icon: "alert" });
    }
  };

  const restore = () => {
    const p = pending;
    setPending(null);
    if (!p) return;
    if (importData(p.text)) toast("Daten eingespielt", { icon: "check" });
    else toast("Diese Datei ist keine Sicherung von Kehrwasser.", { icon: "alert" });
  };

  const reset = () => {
    setResetting(false);
    navigate("/", { replace: true, nav: "none" });
    resetAll();
  };

  const bringBack = (id: string, name: string) => {
    toggleHidden(id);
    toast(`«${name}» wird wieder vorgeschlagen`, { actionLabel: "Rückgängig", onAction: () => toggleHidden(id) });
  };

  return (
    <Section label="Daten">
      <p className="kw-set-lead">Alles bleibt auf diesem Gerät, ohne Konto. Eine Sicherung nimmst du mit auf ein neues Telefon.</p>
      <div className="kw-set-actions">
        <Button icon="download" block onClick={save}>
          Daten sichern
        </Button>
        <Button icon="upload" block onClick={() => file.current?.click()}>
          Daten einspielen
        </Button>
        <input ref={file} className="kw-sr" type="file" accept="application/json,.json" tabIndex={-1} aria-hidden="true" onChange={picked} />
      </div>

      {hidden.length > 0 && (
        <div className="kw-set-hidden">
          <div className="kw-set-row__head">
            <span className="kw-set-row__label">Nicht mehr vorgeschlagene Übungen</span>
            <span className="kw-set-row__hint kw-num">{hidden.length}</span>
          </div>
          <ul className="kw-list">
            {hidden.map((e) => (
              <li key={e.id}>
                <ExerciseRow
                  exercise={e}
                  trailing={
                    <Button size="sm" icon="replay" onClick={() => bringBack(e.id, e.name)} aria-label={`${e.name} zurückholen`}>
                      Zurückholen
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button variant="ghost" icon="trash" className="kw-set-reset" onClick={() => setResetting(true)}>
        Alles zurücksetzen
      </Button>

      <Sheet
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Daten einspielen?"
        footer={
          <div className="kw-set-confirm">
            <Button variant="quiet" size="lg" onClick={() => setPending(null)}>
              Abbrechen
            </Button>
            <Button variant="primary" size="lg" icon="upload" onClick={restore}>
              Einspielen
            </Button>
          </div>
        }
      >
        <p className="kw-set-sheettext">
          {pending?.date ? `Die Sicherung vom ${pending.date} ersetzt` : "Die Sicherung ersetzt"} alles, was jetzt in Kehrwasser ist: Verlauf, Routinen, Favoriten und Einstellungen.
        </p>
      </Sheet>

      <Sheet
        open={resetting}
        onClose={() => setResetting(false)}
        title="Alles zurücksetzen?"
        footer={
          <div className="kw-set-confirm">
            <Button variant="quiet" size="lg" onClick={() => setResetting(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" size="lg" icon="trash" onClick={reset}>
              Zurücksetzen
            </Button>
          </div>
        }
      >
        <p className="kw-set-sheettext">Verlauf, eigene Routinen, Favoriten und Einstellungen werden gelöscht. Das lässt sich nicht rückgängig machen. Sichere vorher deine Daten, wenn du sie behalten willst.</p>
      </Sheet>
    </Section>
  );
}

// ---------- Über ----------

function About() {
  const app = useMemo(installed, []);
  return (
    <Section label="Über">
      <div className="kw-set-about">
        <div className="kw-set-about__name">
          <span className="kw-display kw-h3">Kehrwasser</span>
          <span className="kw-label">Version {VERSION}</span>
        </div>
        <p className="kw-set-about__text">Die Übungen ersetzen keine Physiotherapie. Dehne ohne Schmerz, und brich ab, wenn etwas sticht.</p>
      </div>
      <div className="kw-set-install">
        <span className="kw-set-row__label">Als App installieren</span>
        {app ? (
          <p>Kehrwasser ist auf diesem Gerät als App installiert und läuft auch ohne Netz.</p>
        ) : (
          <>
            <p>iPhone: in Safari öffnen, auf Teilen tippen, dann Zum Home-Bildschirm.</p>
            <p>Android: im Menü von Chrome auf App installieren tippen.</p>
          </>
        )}
      </div>
    </Section>
  );
}
