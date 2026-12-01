// The first start: three short steps, one question each.
// 1 welcome and the boat, 2 where it pinches, 3 what is at hand. "Los" saves the answers and opens Heute.
// Steps 2 and 3 start with a suggestion for canoe slalom that is marked as such; "Überspringen" ends the whole onboarding
// and keeps what is chosen so far (the suggestion where nothing was tapped).
import { useEffect, useRef, useState } from "react";
import "../styles/onboarding.css";
import { navigate } from "../router.ts";
import { getState, setOnboarded, setSettings } from "../store.ts";
import { DEFAULT_SETTINGS, EQUIPMENT, EQUIPMENT_LABEL, REGION_LABEL, REGIONS } from "../types.ts";
import type { Discipline, Equipment, Region } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Chip } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Icon } from "../ui/icons.tsx";
import { Segmented } from "../ui/Segmented.tsx";

const STEPS = 3;

/** the four words of the app, in plain words */
const WORDS: [string, string][] = [
  ["Dehnen", "ruhig halten, lang werden lassen"],
  ["Mobilisieren", "in Bewegung lockern"],
  ["Aktivieren", "kleine Muskeln wecken, ohne Gewicht"],
  ["Kräftigen", "leichte Kraft mit dem eigenen Körper"],
];

const BOATS = [
  { value: "k1" as Discipline, label: "K1", ariaLabel: "Kajak, K1" },
  { value: "c1" as Discipline, label: "C1", ariaLabel: "Canadier, C1" },
  { value: "beide" as Discipline, label: "Beide" },
];

function same<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

function toggled<T>(list: readonly T[], item: T, on: boolean, order: readonly T[]): T[] {
  const next = on ? [...list.filter((x) => x !== item), item] : list.filter((x) => x !== item);
  return order.filter((x) => next.includes(x));
}

export function Onboarding() {
  const initial = useRef(getState().settings).current;
  const [step, setStep] = useState(0);
  const [nav, setNav] = useState<"forward" | "back">("forward");
  const [boat, setBoat] = useState<Discipline>(initial.discipline);
  const [focus, setFocus] = useState<Region[]>(initial.focus);
  const [equipment, setEquipment] = useState<Equipment[]>(initial.equipment);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // after a step change the focus moves to its question (keyboard, screen reader)
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const finish = (answers: { discipline: Discipline; focus: Region[]; equipment: Equipment[] }) => {
    setSettings(answers);
    navigate("/", { replace: true, nav: "fade" });
    setOnboarded();
  };

  const next = () => {
    if (step < STEPS - 1) {
      setNav("forward");
      setStep(step + 1);
    } else finish({ discipline: boat, focus, equipment });
  };

  /** skip the rest: what is chosen so far is saved, Heute opens */
  const skip = () => finish({ discipline: boat, focus, equipment });

  const prev = () => {
    setNav("back");
    setStep(Math.max(0, step - 1));
  };

  return (
    <div className="kw-onb">
      <div className="kw-onb__col">
        <header className="kw-onb__top">
          <div className="kw-onb__back">{step > 0 && <IconButton icon="back" label="Zurück" onClick={prev} />}</div>
          <ol className="kw-onb-gates" aria-label={`Schritt ${step + 1} von ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <li key={i} className={cx("kw-onb-gate", i < step && "is-done", i === step && "is-now")} aria-current={i === step ? "step" : undefined}>
                <span className="kw-onb-gate__fill" />
              </li>
            ))}
          </ol>
          <div className="kw-onb__skip">
            <Button variant="ghost" size="sm" onClick={skip}>
              Überspringen
            </Button>
          </div>
        </header>

        <div key={step} className={cx("kw-onb__body", `kw-onb__body--${nav}`)}>
          {step === 0 && (
            <>
              <div className="kw-onb-hello">
                <Eddy />
                <p className="kw-label kw-label--accent">Für Kanuslalom</p>
                <p className="kw-onb-word kw-display">Kehrwasser</p>
                <p className="kw-onb-lead">Im ruhigen, gleichmässigen Rhythmus, mit einer Figur, die dir jede Übung zeigt.</p>
                <dl className="kw-onb-words">
                  {WORDS.map(([word, meaning]) => (
                    <div key={word} className="kw-onb-words__row">
                      <dt>{word}</dt>
                      <dd>{meaning}</dd>
                    </div>
                  ))}
                </dl>
                <p className="kw-onb-quiet">
                  <Icon name="music" size={20} />
                  Kein Ton, deine Musik läuft weiter
                </p>
              </div>
              <div className="kw-onb-ask">
                <h1 ref={heading} tabIndex={-1} className="kw-onb-q kw-display">
                  Welches Boot?
                </h1>
                <Segmented label="Welches Boot?" options={BOATS} value={boat} onChange={setBoat} />
              </div>
            </>
          )}

          {step === 1 && (
            <div className="kw-onb-ask">
              <h1 ref={heading} tabIndex={-1} className="kw-onb-title kw-display">
                Wo zwickt es?
              </h1>
              <p className="kw-onb-lead">Diese Bereiche bekommen in deinen Vorschlägen mehr Gewicht. Wähle so viele du willst.</p>
              <Suggested on={same(focus, initial.focus)} fresh={same(initial.focus, DEFAULT_SETTINGS.focus)} empty={focus.length === 0} />
              <div className="kw-onb-chips" role="group" aria-label="Wo zwickt es?">
                {REGIONS.map((r) => (
                  <Chip key={r} icon={focus.includes(r) ? "check" : undefined} selected={focus.includes(r)} onChange={(on) => setFocus((f) => toggled(f, r, on, REGIONS))}>
                    {REGION_LABEL[r]}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="kw-onb-ask">
              <h1 ref={heading} tabIndex={-1} className="kw-onb-title kw-display">
                Was hast du zur Hand?
              </h1>
              <p className="kw-onb-lead">Übungen ohne Hilfsmittel kommen immer vor. Was du hier wählst, kommt dazu.</p>
              <Suggested on={same(equipment, initial.equipment)} fresh={same(initial.equipment, DEFAULT_SETTINGS.equipment)} empty={equipment.length === 0} />
              <div className="kw-onb-chips" role="group" aria-label="Was hast du zur Hand?">
                {EQUIPMENT.map((q) => (
                  <Chip key={q} icon={equipment.includes(q) ? "check" : undefined} selected={equipment.includes(q)} onChange={(on) => setEquipment((l) => toggled(l, q, on, EQUIPMENT))}>
                    {EQUIPMENT_LABEL[q]}
                  </Chip>
                ))}
              </div>
              <p className="kw-onb-quiet kw-onb-quiet--end">Alles lässt sich später in den Einstellungen ändern.</p>
            </div>
          )}
        </div>

        <footer className="kw-onb__foot">
          <Button variant="primary" size="lg" block iconEnd={step < STEPS - 1 ? "forward" : undefined} icon={step === STEPS - 1 ? "play" : undefined} onClick={next}>
            {step < STEPS - 1 ? "Weiter" : "Los"}
          </Button>
        </footer>
      </div>
    </div>
  );
}

/** says plainly that the green chips are a suggestion, not something you chose */
function Suggested({ on, fresh, empty }: { on: boolean; fresh: boolean; empty: boolean }) {
  if (empty) return <p className="kw-onb-hint">Nichts gewählt. Tippe an, was für dich passt.</p>;
  if (!on) return <p className="kw-onb-hint">Deine Auswahl. Tippe zum Ändern.</p>;
  return (
    <p className="kw-onb-hint kw-onb-hint--suggested">
      <Icon name="check" size={16} />
      {fresh ? "Vorschlag für Kanuslalom. Tippe zum Abwählen." : "Deine bisherige Auswahl. Tippe zum Ändern."}
    </p>
  );
}

/** a quiet drawing: the current, a gate hanging over it, and the eddy turning behind the rock */
function Eddy() {
  return (
    <svg className="kw-onb-eddy" viewBox="0 0 240 96" width="240" height="96" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round" strokeWidth="1.75">
        <path className="kw-onb-eddy__wire" d="M84 6 H156" />
        <path className="kw-onb-eddy__pole" d="M96 6 V52" />
        <path className="kw-onb-eddy__pole" d="M144 6 V52" />
        <path className="kw-onb-eddy__line" d="M8 66 C52 58, 92 74, 132 66 S 204 58, 232 64" />
        <path className="kw-onb-eddy__line kw-onb-eddy__line--2" d="M20 80 C60 74, 100 86, 140 80" />
        <path className="kw-onb-eddy__curl" d="M170 84 C 176 76, 196 74, 204 82 C 210 89, 200 95, 192 91 C 186 88, 190 82, 196 84" />
      </g>
    </svg>
  );
}
