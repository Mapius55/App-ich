// Einstellungen, «So funktioniert inscunter» und die Bildnachweise.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { AgeGroup, User } from "../../domain/types";
import { GROUP_MAX_MEMBERS, NOTICES_PER_DAY, QUIET_FROM, QUIET_UNTIL, REEL_MAX_SECONDS } from "../../domain/rules";
import { fmtMinutes } from "../../domain/time";
import { resetDemo, screenSecondsToday, setSettings, unblockUser } from "../../app/actions";
import { CREDITS, type Credit } from "../../data/seed";
import { MEDIA_BASE, useApp, useAppState, useNav, useNow, useToast, useWorld } from "../context";
import { Avatar, Confirm, Field, Icon, Sheet, Stepper, Switch, TopBar } from "../kit";
import "../styles/settings.css";

// ---------- Bausteine ----------

function Section({ title, first = false, children }: { title: string; first?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <section className={first ? "section set-first" : "section"} aria-labelledby={id}>
      <h2 className="eyebrow set-eyebrow" id={id}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Zeile mit Schalter. Die ganze Zeile ist die Tippfläche. */
function ToggleRow({
  title,
  sub,
  checked,
  onChange,
}: {
  title: string;
  sub: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="row set-toggle">
      <span className="row__main">
        <span className="set-title">{title}</span>
        <span className="set-sub">{sub}</span>
      </span>
      <Switch checked={checked} onChange={onChange} label={title} />
    </label>
  );
}

const AGE_LABEL: Record<AgeGroup, string> = { "15-17": "15–17", "18-30": "18–30", "30+": "30+" };

const REGA = "1414";

// ---------- Einstellungen ----------

export function SettingsScreen() {
  const app = useApp();
  const state = useAppState();
  const world = useWorld();
  const nav = useNav();
  const toast = useToast();
  const now = useNow(20_000);
  const s = state.settings;

  const [contact, setContact] = useState(s.emergencyContact);
  const [blockedOpen, setBlockedOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Der Notfallkontakt wird beim Verlassen des Felds gesichert, zur Sicherheit
  // auch dann, wenn der Bildschirm schliesst, während das Feld noch offen ist.
  const contactRef = useRef(contact);
  useEffect(() => {
    contactRef.current = contact;
  }, [contact]);
  useEffect(
    () => () => {
      const clean = contactRef.current.trim();
      const current = app.store.getState();
      if (current.onboarded && clean !== current.settings.emergencyContact) {
        setSettings(app, { emergencyContact: clean });
      }
    },
    [app],
  );

  const saveContact = () => {
    const clean = contact.trim();
    if (clean !== contact) setContact(clean);
    if (clean === s.emergencyContact) return;
    setSettings(app, { emergencyContact: clean });
    toast(clean ? "Notfallkontakt gespeichert." : "Notfallkontakt entfernt.");
  };

  const seconds = screenSecondsToday(state, now);
  const goalSeconds = s.dailyGoalMin * 60;
  const share = Math.min(1, seconds / goalSeconds);
  const reached = seconds >= goalSeconds;

  const blocked = state.blocked.map((id) => world.users[id]).filter((u): u is User => !!u);

  const unblock = (u: User) => {
    unblockUser(app, u.id);
    if (blocked.length <= 1) setBlockedOpen(false);
    toast(`${u.name} ist freigegeben.`);
  };

  const copyRega = async () => {
    try {
      await navigator.clipboard.writeText(REGA);
      toast("Nummer kopiert.");
    } catch {
      toast("Tippe die Nummer an, um sie zu markieren.");
    }
  };

  return (
    <>
      <TopBar title="Einstellungen" />
      <div className="scroll">
        <Section title="Bildschirmzeit" first>
          <div className="rows">
            <div className="set-time">
              <p className="display set-time__num">{fmtMinutes(seconds)}</p>
              <p className="small set-time__label">heute in der App</p>
              <div
                className="set-bar"
                role="progressbar"
                aria-label="Anteil am Tagesziel"
                aria-valuemin={0}
                aria-valuemax={s.dailyGoalMin}
                aria-valuenow={Math.min(s.dailyGoalMin, Math.floor(seconds / 60))}
                aria-valuetext={`${fmtMinutes(seconds)} von ${s.dailyGoalMin} Min.`}
              >
                <span style={{ width: `${Math.round(share * 100)}%` }} />
              </div>
              {reached && <p className="set-time__done">Ziel erreicht. Zeit, rauszugehen.</p>}
            </div>
            <div className="row">
              <span className="row__main">
                <span className="set-title">Tagesziel</span>
              </span>
              <Stepper
                label="Tagesziel"
                value={s.dailyGoalMin}
                min={5}
                max={120}
                step={5}
                unit="Min."
                onChange={(v) => setSettings(app, { dailyGoalMin: v })}
              />
            </div>
          </div>
        </Section>

        <Section title="Ruhe">
          <div className="rows">
            <ToggleRow
              title="Modus Draussen"
              sub="Der Feed bleibt zu. Treffen, Karte und Notfall bleiben offen."
              checked={s.outsideMode}
              onChange={(v) => setSettings(app, { outsideMode: v })}
            />
            <ToggleRow
              title={`Ruhe von ${QUIET_FROM} bis ${QUIET_UNTIL} Uhr`}
              sub="In dieser Zeit ist der Feed zu und es kommen keine Mitteilungen."
              checked={s.quietHours}
              onChange={(v) => setSettings(app, { quietHours: v })}
            />
          </div>
        </Section>

        <Section title="Mitteilungen">
          <div className="rows">
            <p className="set-text">
              Nur zu Treffen. Höchstens {NOTICES_PER_DAY} pro Tag. Nie {"«XY hat gepostet»."}
            </p>
          </div>
        </Section>

        <Section title="Privatsphäre">
          <div className="rows">
            <ToggleRow
              title="Foto erst nach dem Treffen"
              sub="Andere sehen dein Profilbild erst, wenn ihr euch getroffen habt."
              checked={s.photoAfterMeet}
              onChange={(v) => setSettings(app, { photoAfterMeet: v })}
            />
            <ToggleRow
              title="Gelesen anzeigen"
              sub="Freiwillig. Andere sehen dann, dass du ihre Nachricht gelesen hast."
              checked={s.readReceipts}
              onChange={(v) => setSettings(app, { readReceipts: v })}
            />
            {blocked.length > 0 ? (
              <button type="button" className="row" onClick={() => setBlockedOpen(true)}>
                <span className="row__main">
                  <span className="set-title">Blockiert</span>
                </span>
                <span className="row__end set-end">
                  {blocked.length === 1 ? "1 Person" : `${blocked.length} Personen`}
                  <Icon name="chevron" size={20} />
                </span>
              </button>
            ) : (
              <div className="row">
                <span className="row__main">
                  <span className="set-title">Blockiert</span>
                </span>
                <span className="row__end set-end">Niemand</span>
              </div>
            )}
          </div>
        </Section>

        <Section title="Sicherheit">
          <div className="set-contact">
            <Field label="Notfallkontakt" hint="Die Leitung sieht ihn nur am Tag des Treffens.">
              <input
                className="input"
                type="text"
                placeholder="Name und Nummer"
                value={contact}
                maxLength={80}
                autoComplete="off"
                enterKeyHint="done"
                onChange={(e) => setContact(e.target.value)}
                onBlur={saveContact}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
            </Field>
          </div>

          <div className="card set-sos" role="group" aria-label="Notfallnummern">
            <div className="set-sos__top">
              <p>
                <span className="set-sos__name">Rega</span>
                <span className="set-sos__num">{REGA}</span>
              </p>
              <button type="button" className="btn btn--quiet btn--small" aria-label="Nummer der Rega kopieren" onClick={copyRega}>
                <Icon name="copy" size={20} />
                Kopieren
              </button>
            </div>
            <p className="meta set-sos__more">
              Sanität <span className="set-sel">144</span> · Polizei <span className="set-sel">117</span>
            </p>
          </div>

          <div className="rows set-gap">
            <button type="button" className="row" onClick={() => nav.push({ name: "editProfile" })}>
              <span className="row__main">
                <span className="set-title">Altersgruppe</span>
                <span className="set-sub">
                  {state.me.ageGroup === "15-17" && "Zusagen gehen nur bei Treffen mit geprüfter Leitung. "}
                  Ändern kannst du sie im Profil.
                </span>
              </span>
              <span className="row__end set-end">
                {AGE_LABEL[state.me.ageGroup]}
                <Icon name="chevron" size={20} />
              </span>
            </button>
          </div>
        </Section>

        <Section title="Über inscunter">
          <div className="rows">
            <button type="button" className="row" onClick={() => nav.push({ name: "rules" })}>
              <span className="row__main">
                <span className="set-title">So funktioniert inscunter</span>
              </span>
              <span className="row__end">
                <Icon name="chevron" size={20} />
              </span>
            </button>
            <button type="button" className="row" onClick={() => nav.push({ name: "credits" })}>
              <span className="row__main">
                <span className="set-title">Bildnachweise</span>
              </span>
              <span className="row__end">
                <Icon name="chevron" size={20} />
              </span>
            </button>
          </div>
          <p className="small set-about">
            Prototyp. Alles, was du anlegst, bleibt auf diesem Gerät. Menschen, Gruppen und Treffen sind Beispiele.
          </p>
          {app.persistence.durable === false && (
            <p className="note set-gap">
              <span>Dieses Gerät erlaubt kein dauerhaftes Speichern. Dein Stand hält, bis du die Seite schliesst.</span>
            </p>
          )}
        </Section>

        <div className="set-reset">
          <button type="button" className="btn btn--plain" onClick={() => setConfirmReset(true)}>
            Prototyp zurücksetzen
          </button>
        </div>
      </div>

      {blockedOpen && blocked.length > 0 && (
        <Sheet title="Blockiert" onClose={() => setBlockedOpen(false)}>
          <div className="rows">
            {blocked.map((u) => (
              <div key={u.id} className="row">
                <Avatar user={u} />
                <span className="row__main">
                  <span className="row__title">{u.name}</span>
                  <span className="row__sub">@{u.handle}</span>
                </span>
                <button
                  type="button"
                  className="btn btn--quiet btn--small"
                  aria-label={`${u.name} freigeben`}
                  onClick={() => unblock(u)}
                >
                  Freigeben
                </button>
              </div>
            ))}
          </div>
        </Sheet>
      )}
      {confirmReset && (
        <Confirm
          title="Alles zurücksetzen?"
          text="Dein Profil, deine Reels, Zusagen und Nachrichten auf diesem Gerät werden gelöscht."
          confirmLabel="Ja, zurücksetzen"
          onConfirm={() => {
            void resetDemo(app);
          }}
          onClose={() => setConfirmReset(false)}
        />
      )}
    </>
  );
}

// ---------- So funktioniert inscunter ----------

/** Der Kreislauf. Die Nummern sind eine echte Reihenfolge. */
const STEPS: { title: string; text: string }[] = [
  { title: "Finden", text: "Die Einladung des Tages, die Karte und die Reels zeigen dir, was ansteht." },
  { title: "Abmachen", text: "Mit «Ich komm mit» sagst du zu. Der Rest klärt sich im Treffen-Chat." },
  { title: "Draussen", text: "Check-in vor Ort. Im Modus Draussen bleibt der Feed zu." },
  { title: "Erinnern", text: "Reels vom Treffen. Wen du getroffen hast, steht unter «Draussen mit»." },
];

const RULES: { topic: string; text: string }[] = [
  {
    topic: "Feed",
    text: "Zeigt, was heute war, und hört dann auf. Zuerst deine Gruppen, dann Gefolgte. Keine Sortierung nach Verweildauer.",
  },
  { topic: "Reels", text: `Höchstens ${REEL_MAX_SECONDS} Sekunden. Keine Gesichtsfilter. Ort und Zeit sind gestempelt.` },
  { topic: "Likes und «Ich komm mit»", text: "Ein Herz mit sichtbarer Zahl. «Ich komm mit» führt zum Treffen." },
  { topic: "Nachrichten", text: "Erst nach einer Begegnung. Keine Streaks. «Gelesen» ist freiwillig." },
  { topic: "Mitteilungen", text: `Nur zu Treffen, höchstens ${NOTICES_PER_DAY} pro Tag.` },
  { topic: "Gruppen", text: `Höchstens ${GROUP_MAX_MEMBERS} Leute.` },
  { topic: "Profil", text: "Keine Ranglisten. Die Zahl, die zählt, ist «getroffen»." },
  { topic: "Bildschirmzeit", text: "Immer sichtbar. Du setzt dein eigenes Tagesziel. Im Modus Draussen bleibt der Feed zu." },
  {
    topic: "Sicherheit",
    text: "Mit 15 bis 17 nur Treffen mit geprüfter Leitung. Ein Notfallkontakt für die Leitung. Melden und Blockieren auf jedem Profil.",
  },
  { topic: "Daten und Geld", text: "Keine Werbung. Kein Verkauf von Daten." },
];

export function RulesScreen() {
  return (
    <>
      <TopBar title="So funktioniert inscunter" />
      <div className="scroll">
        <p className="display set-lead">Jede Funktion führt zurück nach draussen.</p>

        <Section title="Der Kreislauf">
          <ol className="set-steps" role="list">
            {STEPS.map((step, i) => (
              <li key={step.title} className="set-step">
                <span className="set-step__n" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3 className="h2">{step.title}</h3>
                  <p className="set-step__text">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="small set-again">Und dann wieder von vorn.</p>
        </Section>

        <Section title="Die Regeln">
          <dl className="rows set-rules">
            {RULES.map((rule) => (
              <div key={rule.topic} className="set-rule">
                <dt>{rule.topic}</dt>
                <dd>{rule.text}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <p className="display set-bye">Bis dann.</p>
      </div>
    </>
  );
}

// ---------- Bildnachweise ----------

function isHttps(url: unknown): url is string {
  return typeof url === "string" && url.startsWith("https://");
}

function CreditThumb({ credit }: { credit: Credit }) {
  const [failed, setFailed] = useState(false);
  // Ein Video ohne Standbild lässt sich nicht als Bild zeigen.
  const file = credit.poster ?? (credit.kind === "photo" ? credit.file : undefined);
  if (!file || failed) return <span className="set-credit__thumb" aria-hidden="true" />;
  return (
    <img
      className="set-credit__thumb"
      src={MEDIA_BASE + file}
      alt=""
      width={48}
      height={64}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export function CreditsScreen() {
  return (
    <>
      <TopBar title="Bildnachweise" />
      <div className="scroll">
        <p className="set-intro">
          Die Fotos und Videos der Beispiel-Reels stammen von Wikimedia Commons. Die Karte: {"© swisstopo."}
        </p>
        {CREDITS.length === 0 ? (
          <p className="meta set-none">Noch keine Einträge.</p>
        ) : (
          <ul className="rows set-credits" role="list">
            {CREDITS.map((c) => {
              const source = isHttps(c.source) ? c.source : null;
              const licenseUrl = isHttps(c.licenseUrl) ? c.licenseUrl : null;
              return (
                <li key={c.id} className="set-credit">
                  <CreditThumb credit={c} />
                  <div className="set-credit__main">
                    <p className="set-credit__title">{c.title}</p>
                    <p className="set-credit__meta">{[c.author, c.license, c.changes].filter(Boolean).join(" · ")}</p>
                    {(source || licenseUrl) && (
                      <p className="set-credit__links">
                        {source && (
                          <a className="set-credit__link" href={source} target="_blank" rel="noopener noreferrer">
                            Quelle
                            <span className="vh">: {c.title}</span>
                          </a>
                        )}
                        {licenseUrl && (
                          <a className="set-credit__link" href={licenseUrl} target="_blank" rel="noopener noreferrer">
                            Lizenz
                            <span className="vh">: {c.license}</span>
                          </a>
                        )}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
