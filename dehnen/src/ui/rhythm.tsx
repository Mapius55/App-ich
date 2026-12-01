// Rhythm: "Gleichmässig" and the seconds per kind, shared by Einstellungen and the sheet on one routine.
// The texts say what really happens in either state, so nobody changes a number that is not used.
// Styles: the rows use kw-rhythm- classes in styles/ui.css.
import type { ReactNode } from "react";
import { setSettings } from "../store.ts";
import type { Kind, Settings } from "../types.ts";
import { Button } from "./Button.tsx";
import { Segmented } from "./Segmented.tsx";
import { Sheet } from "./Sheet.tsx";
import { Toggle } from "./Toggle.tsx";

export const HOLD = [60, 75, 90, 120, 150] as const;
export const MOVE = [30, 45, 60, 90] as const;
export const WORK = [20, 30, 40, 45, 60] as const;

/** the offered seconds, plus the stored value if it came from elsewhere (an imported backup) */
export function secondsOptions(values: readonly number[], current: number) {
  const all = values.includes(current) ? [...values] : [...values, current].sort((a, b) => a - b);
  return all.map((v) => ({ value: v, label: String(v), ariaLabel: `${v} Sekunden` }));
}

/** The second line of the "Gleichmässig" switch, for the state it is in. */
export function uniformDescription(on: boolean): string {
  return on
    ? "An: jede Dehnung gleich lang, jede Bewegung gleich lang, links und rechts gleich. Die Sekunden stellst du hier ein."
    : "Aus: jede Übung läuft mit ihrer eigenen Dauer. In eigenen Routinen stellst du die Sekunden pro Übung selbst ein.";
}

type RhythmKey = "holdSeconds" | "moveSeconds" | "workSeconds";

const ROWS: { key: RhythmKey; label: string; kinds: Kind[]; values: readonly number[] }[] = [
  { key: "holdSeconds", label: "Halten", kinds: ["statisch"], values: HOLD },
  { key: "moveSeconds", label: "Mobilisieren", kinds: ["dynamisch", "aktiv"], values: MOVE },
  { key: "workSeconds", label: "Kräftigen", kinds: ["kraft"], values: WORK },
];

/**
 * The seconds per kind (Halten, Mobilisieren, Kräftigen). While "Gleichmässig" is off they stay visible
 * but cannot be changed, with a line that says why. kinds = only the rows for these kinds (default all).
 */
export function RhythmRows({ settings, kinds }: { settings: Settings; kinds?: readonly Kind[] }) {
  const rows = kinds && kinds.length > 0 ? ROWS.filter((r) => r.kinds.some((k) => kinds.includes(k))) : ROWS;
  const off = !settings.uniform;
  return (
    <>
      {rows.map((r) => (
        <div key={r.key} className="kw-rhythm-row">
          <div className="kw-rhythm-row__head">
            <span className="kw-rhythm-row__label">{r.label}</span>
            <span className="kw-rhythm-row__hint">Sekunden pro Seite</span>
          </div>
          <Segmented
            label={`${r.label}, Sekunden pro Seite`}
            options={secondsOptions(r.values, settings[r.key])}
            value={settings[r.key]}
            onChange={(v) => setSettings({ [r.key]: v } as Partial<Settings>)}
            disabled={off}
          />
        </div>
      ))}
      {off && <p className="kw-rhythm-off">Diese Sekunden gelten nur, solange Gleichmässig an ist.</p>}
    </>
  );
}

export interface RhythmSheetProps {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  /** the kinds of the routine: only their rows are shown */
  kinds: readonly Kind[];
  /** what happens with "Gleichmässig" off, for this routine */
  offNote: ReactNode;
}

/** "Ändern" on a routine: the rhythm right there, clearly marked as valid for every session. */
export function RhythmSheet({ open, onClose, settings, kinds, offNote }: RhythmSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Dauer der Übungen"
      footer={
        <Button variant="primary" size="lg" block icon="check" onClick={onClose}>
          Fertig
        </Button>
      }
    >
      <div className="kw-rhythm-sheet">
        <p className="kw-rhythm-scope">Gilt für alle Sessions und Routinen, nicht nur für diese. Du findest es auch in den Einstellungen.</p>
        <div className="kw-rhythm-group">
          <Toggle checked={settings.uniform} onChange={(uniform) => setSettings({ uniform })} label="Gleichmässig" description={uniformDescription(settings.uniform)} />
          {settings.uniform ? <RhythmRows settings={settings} kinds={kinds} /> : <p className="kw-rhythm-off">{offNote}</p>}
        </div>
      </div>
    </Sheet>
  );
}
