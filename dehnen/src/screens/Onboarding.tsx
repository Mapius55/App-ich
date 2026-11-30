// The first start: three short steps, one question each, every one skippable.
// 1 welcome and the boat, 2 where it pinches, 3 what is at hand. "Los" saves the answers and opens Heute.
// A skipped step keeps what the settings already hold.
import { useEffect, useRef, useState } from "react";
import "../styles/onboarding.css";
import { navigate } from "../router.ts";
import { getState, setOnboarded, setSettings } from "../store.ts";
import { EQUIPMENT, EQUIPMENT_LABEL, REGION_LABEL, REGIONS } from "../types.ts";
import type { Discipline, Equipment, Region } from "../types.ts";
import { Button, IconButton } from "../ui/Button.tsx";
import { Chip } from "../ui/Chip.tsx";
import { cx } from "../ui/cx.ts";
import { Icon } from "../ui/icons.tsx";
import { Segmented } from "../ui/Segmented.tsx";

const STEPS = 3;

const BOATS = [
  { value: "k1" as Discipline, label: "K1", ariaLabel: "Kajak, K1" },
  { value: "c1" as Discipline, label: "C1", ariaLabel: "Canadier, C1" },
  { value: "beide" as Discipline, label: "Beide" },
];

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

  /** skip the question of this step: its answer stays as it was */
  const skip = () => {
    if (step === 0) setBoat(initial.discipline);
    if (step === 1) setFocus(initial.focus);
    if (step === 2) {
      setEquipment(initial.equipment);
      finish({ discipline: boat, focus, equipment: initial.equipment });
      return;
    }
    setNav("forward");
    setStep(step + 1);
  };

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
                <p className="kw-onb-lead">Dehnen, Mobilisieren und Aktivieren, dazu leichtes Kräftigen. Im ruhigen, gleichmässigen Rhythmus, mit einer Figur, die dir jede Übung zeigt.</p>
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
              <div className="kw-onb-chips" role="group" aria-label="Wo zwickt es?">
                {REGIONS.map((r) => (
                  <Chip key={r} selected={focus.includes(r)} onChange={(on) => setFocus((f) => toggled(f, r, on, REGIONS))}>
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
              <div className="kw-onb-chips" role="group" aria-label="Was hast du zur Hand?">
                {EQUIPMENT.map((q) => (
                  <Chip key={q} selected={equipment.includes(q)} onChange={(on) => setEquipment((l) => toggled(l, q, on, EQUIPMENT))}>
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
