// Felder für das eigene Profil. Onboarding und «Profil bearbeiten» teilen sie.

import { useRef, useState } from "react";
import type { InterestId, Level, User } from "../domain/types";
import { INTERESTS, LEVEL_LABEL, WEEKDAYS_LONG, WEEKDAYS_SHORT, interestLabel } from "../domain/interests";
import { prepareImage } from "../infra/media";
import { REGIONS } from "../data/seed";
import { Avatar, Icon, Segmented } from "./kit";
import "./styles/profile-fields.css";

export function InterestPicker({ value, onChange }: { value: InterestId[]; onChange: (v: InterestId[]) => void }) {
  const toggle = (id: InterestId) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="interests" role="group" aria-label="Interessen">
      {INTERESTS.map((i) => {
        const on = value.includes(i.id);
        return (
          <button key={i.id} type="button" className="interest" aria-pressed={on} onClick={() => toggle(i.id)}>
            <span className="interest__label">{i.label}</span>
            <span className="interest__examples">{i.examples}</span>
            {on && (
              <span className="interest__check">
                <Icon name="check" size={18} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function LevelPicker({
  interests,
  levels,
  onChange,
}: {
  interests: InterestId[];
  levels: Partial<Record<InterestId, Level>>;
  onChange: (levels: Partial<Record<InterestId, Level>>) => void;
}) {
  return (
    <div className="levels">
      {interests.map((id) => (
        <div key={id} className="levels__row">
          <span className="levels__name">{interestLabel(id)}</span>
          <Segmented<Level>
            label={`Niveau ${interestLabel(id)}`}
            value={levels[id] ?? 1}
            options={[1, 2, 3].map((l) => ({ value: l as Level, label: LEVEL_LABEL[l as Level] }))}
            onChange={(l) => onChange({ ...levels, [id]: l })}
          />
        </div>
      ))}
    </div>
  );
}

/** 0 = Montag … 6 = Sonntag */
export function FreeDaysPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const toggle = (d: number) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort());
  return (
    <div className="days" role="group" aria-label="Freie Tage">
      {WEEKDAYS_SHORT.map((wd, d) => (
        <button key={wd} type="button" className="days__day" aria-pressed={value.includes(d)} aria-label={WEEKDAYS_LONG[d]} onClick={() => toggle(d)}>
          {wd}
        </button>
      ))}
    </div>
  );
}

export function RegionSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const options = REGIONS.includes(value) || !value ? REGIONS : [value, ...REGIONS];
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((r) => (
        <option key={r} value={r}>
          {r}
        </option>
      ))}
    </select>
  );
}

/** Profilbild wählen. Das Bild wird auf dem Gerät verkleinert, bevor es gespeichert wird. */
export function AvatarPicker({ user, onPick }: { user: User; onPick: (blob: Blob | null) => void | Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const { blob } = await prepareImage(file, 640, 0.86);
      await onPick(blob);
    } catch {
      setError("Dieses Bild lässt sich nicht öffnen. Versuch es mit einem JPG oder PNG.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="avatarpick">
      <Avatar user={user} size={76} />
      <div className="avatarpick__actions">
        <button type="button" className="btn btn--quiet btn--small" onClick={() => input.current?.click()} disabled={busy}>
          <Icon name="photo" size={20} />
          {user.avatar ? "Anderes Foto" : "Foto wählen"}
        </button>
        {user.avatar && (
          <button type="button" className="btn btn--plain btn--small" onClick={() => onPick(null)}>
            Entfernen
          </button>
        )}
        <input ref={input} className="vh" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => choose(e.target.files?.[0])} />
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
