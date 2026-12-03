// Erster Start: kurz sagen, worum es geht, dann in drei Schritten ein Profil.

import { useMemo, useState } from "react";
import type { AgeGroup, InterestId, Level, User } from "../../domain/types";
import { handleProblem, suggestHandle } from "../../domain/rules";
import { completeOnboarding, setAvatar } from "../../app/actions";
import { useApp, useAppState, useToast } from "../context";
import { Field, IconButton, Mark, Segmented, Wordmark } from "../kit";
import { AvatarPicker, FreeDaysPicker, InterestPicker, LevelPicker, RegionSelect } from "../ProfileFields";
import "../styles/onboarding.css";

interface Draft {
  name: string;
  handle: string;
  handleTouched: boolean;
  ageGroup: AgeGroup;
  interests: InterestId[];
  levels: Partial<Record<InterestId, Level>>;
  region: string;
  freeDays: number[];
}

function hueFor(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

export function Onboarding() {
  const app = useApp();
  const state = useAppState();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [d, setD] = useState<Draft>(() => ({
    name: state.me.name,
    handle: state.me.handle,
    handleTouched: !!state.me.handle,
    ageGroup: state.me.ageGroup,
    interests: state.me.interests,
    levels: state.me.levels,
    region: state.me.region,
    freeDays: state.me.freeDays,
  }));

  const taken = useMemo(() => Object.values(app.seed.users).map((u) => u.handle), [app.seed]);
  const nameError = d.name.trim().length < 2 ? "Wie sollen dich die anderen nennen?" : null;
  const handleError = handleProblem(d.handle, taken);
  const interestError = d.interests.length === 0 ? "Wähle mindestens ein Interesse." : null;

  const preview: User = { ...state.me, name: d.name || "?", hue: hueFor(d.name || "inscunter") };

  const setName = (name: string) =>
    setD((x) => ({ ...x, name, handle: x.handleTouched ? x.handle : suggestHandle(name) }));

  const next = () => {
    if (step === 1 && (nameError || handleError)) return setTried(true);
    if (step === 2 && interestError) return setTried(true);
    setTried(false);
    if (step < 3) return setStep(step + 1);
    const levels: Partial<Record<InterestId, Level>> = {};
    for (const id of d.interests) levels[id] = d.levels[id] ?? 1;
    const name = d.name.trim();
    completeOnboarding(app, {
      ...state.me,
      name,
      handle: d.handle,
      ageGroup: d.ageGroup,
      interests: d.interests,
      levels,
      region: d.region,
      freeDays: d.freeDays,
      hue: hueFor(name),
    });
    toast(`Willkommen, ${name.split(" ")[0]}.`);
  };

  if (step === 0) {
    return (
      <div className="ob-intro">
        <div className="ob-intro__mark">
          <Mark size={132} animate onDark />
        </div>
        <div className="ob-intro__text">
          <p className="ob-intro__name">
            <Wordmark size={30} onDark />
          </p>
          <h1 className="ob-intro__claim">Alles dreht sich um echte Treffen.</h1>
          <p className="ob-intro__sub">Finde Leute für das, was du gern machst. Verabredet euch. Geht raus.</p>
        </div>
        <div className="ob-intro__actions">
          <button type="button" className="btn btn--block ob-intro__start" onClick={() => setStep(1)}>
            Profil erstellen
          </button>
          <p className="ob-intro__note">Dauert eine Minute. Alles bleibt auf diesem Gerät.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ob">
      <header className="topbar">
        <IconButton icon="back" label="Zurück" onClick={() => setStep(step - 1)} />
        <div className="ob__progress" role="img" aria-label={`Schritt ${step} von 3`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className="ob__bar" data-on={n <= step} />
          ))}
        </div>
        <span className="ob__count num" aria-hidden="true">
          {step}/3
        </span>
      </header>

      <div className="scroll">
        {step === 1 && (
          <>
            <h1 className="h1 ob__title">Wer bist du?</h1>
            <p className="meta ob__lead">So sehen dich die anderen, bevor ihr euch trefft.</p>
            <div className="ob__avatar">
              <AvatarPicker user={preview} onPick={(blob) => setAvatar(app, blob)} />
            </div>
            <Field label="Name" error={tried ? nameError : null}>
              <input
                className="input"
                value={d.name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vorname oder Vor- und Nachname"
                autoComplete="name"
                maxLength={40}
                aria-invalid={tried && !!nameError}
              />
            </Field>
            <Field label="Benutzername" error={tried ? handleError : null} hint="Unter diesem Namen findet man dich.">
              <div className="ob__handle">
                <span aria-hidden="true">@</span>
                <input
                  className="input"
                  value={d.handle}
                  onChange={(e) => setD((x) => ({ ...x, handle: e.target.value.toLowerCase().replace(/\s+/g, "."), handleTouched: true }))}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={20}
                  aria-invalid={tried && !!handleError}
                />
              </div>
            </Field>
            <div className="field">
              <span className="field__label" id="ob-age">
                Alter
              </span>
              <Segmented<AgeGroup>
                label="Alter"
                value={d.ageGroup}
                options={[
                  { value: "15-17", label: "15 bis 17" },
                  { value: "18-30", label: "18 bis 30" },
                  { value: "30+", label: "Über 30" },
                ]}
                onChange={(ageGroup) => setD((x) => ({ ...x, ageGroup }))}
              />
              {d.ageGroup === "15-17" && (
                <span className="field__hint">Mit 15 bis 17 kannst du bei Treffen mit geprüfter Leitung zusagen.</span>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="h1 ob__title">Was machst du gern?</h1>
            <p className="meta ob__lead">inscunter ist für alle, vom Gipfel bis zum Jass. Wähle, was dich interessiert.</p>
            <InterestPicker value={d.interests} onChange={(interests) => setD((x) => ({ ...x, interests }))} />
            {tried && interestError && (
              <p className="field__error" role="alert">
                {interestError}
              </p>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="h1 ob__title">Wie und wann?</h1>
            <p className="meta ob__lead">Damit die Einladung des Tages zu dir passt.</p>
            <h2 className="eyebrow ob__label">Dein Niveau</h2>
            <LevelPicker interests={d.interests} levels={d.levels} onChange={(levels) => setD((x) => ({ ...x, levels }))} />
            <h2 className="eyebrow ob__label">Wo bist du zu Hause?</h2>
            <RegionSelect value={d.region} onChange={(region) => setD((x) => ({ ...x, region }))} />
            <h2 className="eyebrow ob__label">An diesen Tagen hast du meistens frei</h2>
            <FreeDaysPicker value={d.freeDays} onChange={(freeDays) => setD((x) => ({ ...x, freeDays }))} />
          </>
        )}
      </div>

      <div className="ob__foot">
        <button type="button" className="btn btn--ink btn--block" onClick={next}>
          {step === 3 ? "Fertig" : "Weiter"}
        </button>
      </div>
    </div>
  );
}
