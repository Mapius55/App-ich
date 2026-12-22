// Profile and account: who you are, where the trainings come from, where the plan is kept.
import { useRef, useState } from "react";
import { today } from "../lib/dates";
import { DISCIPLINES } from "../lib/sports";
import { actions, PREVIEW_BUILD, useStore, type SyncStatus } from "../lib/store";
import { Group, Stepper, TextField } from "../ui/controls";
import { Icon } from "../ui/Icon";
import { Sheet, useCloseSheet } from "../ui/Sheet";
import { useUI } from "../ui/Shell";

const SYNC_WORD: Record<SyncStatus, string> = {
  lokal: "Nur auf diesem Gerät",
  laden: "Wird abgeglichen …",
  aktuell: "Abgeglichen",
  offline: "Keine Verbindung. Änderungen bleiben auf dem Gerät und gehen später hoch.",
  "ohne-ablage": "Trainings werden geladen. Deine Planung bleibt vorerst auf diesem Gerät: die Ablage im Konto ist noch nicht eingerichtet.",
};

const clock = (ms: number) => new Date(ms).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" });
function ago(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const min = Math.round((Date.now() - t) / 60_000);
  if (min < 2) return "gerade eben";
  if (min < 60) return `vor ${min} Minuten`;
  if (min < 48 * 60) return `vor ${Math.round(min / 60)} Stunden`;
  return `vor ${Math.round(min / 1440)} Tagen`;
}

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await actions.signIn(username.trim(), password);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Anmelden hat nicht geklappt.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit}>
      <Group title="Konto" note="Dasselbe Konto wie in Bucket List. Angemeldet holt Linie deine Trainings aus Nolio und die Erholung von WHOOP und hält deine Planung auf allen Geräten gleich.">
        <TextField label="Benutzername" value={username} onChange={setUsername} placeholder="wie in Bucket List" autoComplete="username" maxLength={64} />
        <TextField label="Passwort" value={password} onChange={setPassword} placeholder="eingeben" type="password" autoComplete="current-password" maxLength={128} />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn--block btn--prominent" disabled={busy || !username.trim() || !password}>
          {busy ? "Anmelden …" : "Anmelden"}
        </button>
      </Group>
    </form>
  );
}

function Account() {
  const account = useStore((s) => s.account)!;
  const sync = useStore((s) => s.sync);
  const syncAt = useStore((s) => s.syncAt);
  const message = useStore((s) => s.syncMessage);
  const lastSyncAt = useStore((s) => s.ext.lastSyncAt);
  const counts = useStore((s) => s.ext.done.length + s.ext.planned.length);
  const [busy, setBusy] = useState(false);
  const fetched = ago(lastSyncAt);
  return (
    <Group title="Konto">
      <div className="field">
        <span className="field__label">Angemeldet als</span>
        <span className="field__control">{account.username ?? "Konto"}</span>
      </div>
      <div className="syncline" data-state={sync} role="status">
        <Icon name={sync === "offline" ? "info" : "cloud"} />
        <span>
          {SYNC_WORD[sync]}
          {sync === "aktuell" && syncAt ? ` um ${clock(syncAt)}` : ""}
        </span>
      </div>
      <div className="syncline">
        <Icon name="refresh" />
        <span>{counts ? `${counts} Trainings aus Nolio${fetched ? `, zuletzt geholt ${fetched}` : ""}` : "Noch keine Trainings aus Nolio. Verbinde Nolio in Bucket List unter Verbindungen."}</span>
      </div>
      {message && <p className="form-note">{message}</p>}
      <button
        type="button"
        className="btn btn--block"
        disabled={busy || sync === "laden"}
        onClick={async () => {
          setBusy(true);
          try {
            await actions.fetchFromPlatform();
          } finally {
            setBusy(false);
          }
        }}
      >
        <Icon name="refresh" />
        {busy ? "Holt Trainings …" : "Jetzt aus Nolio holen"}
      </button>
      <button type="button" className="btn btn--block btn--plain" onClick={() => void actions.signOut()}>
        <Icon name="logout" />
        Abmelden
      </button>
    </Group>
  );
}

function Data() {
  const demo = useStore((s) => s.demo);
  const account = useStore((s) => s.account);
  const { toast } = useUI();
  const close = useCloseSheet();
  const file = useRef<HTMLInputElement>(null);
  const download = () => {
    const url = URL.createObjectURL(new Blob([actions.exportJson()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `linie-${today()}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const upload = async (f: File | undefined) => {
    if (!f) return;
    // so that choosing the same file once more is a change again
    if (file.current) file.current.value = "";
    try {
      const n = actions.importJson(await f.text());
      toast(n === 1 ? "1 Eintrag gelesen" : n ? `${n} Einträge gelesen` : "Profil gelesen");
      close();
    } catch (err) {
      toast(err instanceof Error && err.message && !(err instanceof SyntaxError) ? err.message : "Diese Datei liess sich nicht lesen.");
    }
  };
  return (
    <Group
      title="Daten"
      note={
        PREVIEW_BUILD ? "In dieser Vorschau bleibt alles in diesem Browser." : "Deine Planung liegt auf diesem Gerät und, wenn du angemeldet bist, in deinem Konto. Die Datei enthält Rennen, Phasen, Lager, eigene Trainings und Notizen."
      }
    >
      {!PREVIEW_BUILD && (
        <div className="btnrow">
          <button type="button" className="btn" onClick={download}>
            Sichern als Datei
          </button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>
            Aus Datei laden
          </button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void upload(e.target.files?.[0])} />
        </div>
      )}
      {demo ? (
        <button
          type="button"
          className="btn btn--block btn--plain"
          onClick={() => {
            actions.endDemo();
            toast("Beispielsaison entfernt");
            close();
          }}
        >
          Beispielsaison entfernen
        </button>
      ) : (
        // not with an account: the invented entries would mix into the plan kept there
        !account && (
          <button
            type="button"
            className="btn btn--block btn--plain"
            onClick={() => {
              actions.startDemo();
              toast("Beispielsaison dazugelegt");
              close();
            }}
          >
            Beispielsaison ansehen
          </button>
        )
      )}
    </Group>
  );
}

export function ProfileSheet({ onClose }: { onClose: () => void }) {
  const profile = useStore((s) => s.doc.profile);
  const account = useStore((s) => s.account);
  const accountKnown = useStore((s) => s.accountKnown);
  const cloudAvailable = useStore((s) => s.cloudAvailable);
  const demo = useStore((s) => s.demo);

  return (
    <Sheet title="Profil" onClose={onClose}>
      {!cloudAvailable ? (
        <Group title="Konto">
          <p className="t-subhead t-2">Diese Vorschau läuft ohne Konto. Alles, was du einträgst, bleibt in diesem Browser.</p>
        </Group>
      ) : account ? (
        <Account />
      ) : accountKnown ? (
        <Login />
      ) : (
        <Group title="Konto">
          <p className="t-subhead t-2">Konto wird geprüft …</p>
        </Group>
      )}

      <Group title="Über dich">
        <TextField label="Name" value={profile.name ?? ""} onChange={(v) => actions.saveProfile({ name: v.trimStart().slice(0, 40) || undefined })} placeholder="Wie Linie dich begrüsst" maxLength={40} autoComplete="given-name" />
        <div className="chips" role="group" aria-label="Kategorie">
          {DISCIPLINES.map((d) => (
            <button key={d} type="button" aria-pressed={profile.discipline === d} className="chip" onClick={() => actions.saveProfile({ discipline: profile.discipline === d ? undefined : d })}>
              {d}
            </button>
          ))}
        </div>
        <Stepper label="Übliche Woche" value={profile.weeklyHours ?? 0} step={0.5} min={0} max={40} format={(v) => (v ? `${v} h` : "–")} onChange={(v) => actions.saveProfile({ weeklyHours: v || undefined })} />
        <TextField label="Saisonziel" value={profile.seasonGoal ?? ""} onChange={(v) => actions.saveProfile({ seasonGoal: v.slice(0, 140) || undefined })} placeholder="Worauf läuft dieses Jahr hinaus?" maxLength={140} stack />
      </Group>
      <p className="form-note">Die übliche Woche gilt als Wochenziel, wo keine Phase eines setzt.{demo ? " Gerade siehst du eine erfundene Saison." : ""}</p>

      <Data />
    </Sheet>
  );
}

/** First run: what this is, and three ways in. */
export function WelcomeSheet({ onClose, icon }: { onClose: () => void; icon: string }) {
  const cloudAvailable = useStore((s) => s.cloudAvailable);
  const { open } = useUI();
  return (
    <Sheet title="Willkommen" onClose={onClose}>
      <div className="welcome">
        <img src={icon} alt="" width={84} height={84} />
        <h3 className="t-title1">Linie</h3>
        <p className="t-body t-2">Deine Saison als Fluss. Die Rennen sind die Tore, das Training gibt dem Wasser seine Breite, und du siehst jeden Tag, wo du auf der Linie stehst.</p>
        <ul className="welcome__list">
          <li>
            <Icon name="boat" />
            <span>
              <strong>Heute</strong> zeigt, was ansteht und wie die Woche läuft.
            </span>
          </li>
          <li>
            <Icon name="line" />
            <span>
              <strong>Jahr</strong> ist deine Saisonplanung: Phasen, Rennen, Lager.
            </span>
          </li>
          <li>
            <Icon name="form" />
            <span>
              <strong>Form</strong> rechnet aus dem Training Fitness, Ermüdung und Form.
            </span>
          </li>
        </ul>
        <div className="welcome__actions">
          {cloudAvailable && (
            <button
              type="button"
              className="btn btn--block btn--prominent"
              onClick={() => {
                actions.startEmpty();
                open({ kind: "profile", login: true });
              }}
            >
              Anmelden
            </button>
          )}
          <button
            type="button"
            className={`btn btn--block${cloudAvailable ? "" : " btn--prominent"}`}
            onClick={() => {
              actions.startDemo();
              onClose();
            }}
          >
            Beispielsaison ansehen
          </button>
          <button
            type="button"
            className="btn btn--block btn--plain"
            onClick={() => {
              actions.startEmpty();
              onClose();
            }}
          >
            Leer beginnen
          </button>
        </div>
      </div>
    </Sheet>
  );
}
