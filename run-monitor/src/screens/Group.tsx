// Account and groups. A group is the people who see each other's runs:
// whoever is in it gets every film that a member shares, and can download it.

import { useState, type FormEvent } from "react";
import { Board } from "../components/Board";
import { Confirm } from "../components/Sheet";
import { IconShare } from "../components/icons";
import { inviteLink } from "../lib/router";
import {
  createGroup,
  deleteAccount,
  joinGroup,
  leaveGroup,
  removeMember,
  rename,
  setActiveGroup,
  setAutoUpload,
  signIn,
  signOut,
  signUp,
  toast,
  useApp,
} from "../lib/store";
import { USERNAME_RE, normaliseUsername, type Group as GroupT } from "../lib/types";

const say = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function Group({ code }: { code?: string }) {
  const session = useApp((s) => s.session);
  const hasCloud = useApp((s) => s.hasCloud);

  return (
    <div className="page group">
      <header className="bar bar-home">
        <h1 className="bar-h">Gruppe</h1>
      </header>
      {!hasCloud ? (
        <p className="empty">
          Diese Ausgabe von Run Monitor ist ohne Cloud gebaut. Läufe bleiben auf dem Gerät und lassen sich über «Video sichern»
          weitergeben.
        </p>
      ) : session ? (
        <Inside code={code} />
      ) : (
        <SignIn invited={!!code} />
      )}
    </div>
  );
}

function SignIn({ invited }: { invited: boolean }) {
  const [mode, setMode] = useState<"in" | "up">(invited ? "up" : "in");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const u = normaliseUsername(username);
    if (!USERNAME_RE.test(u)) return setError("Der Benutzername braucht 3 bis 24 Zeichen: Buchstaben, Zahlen, Punkt, Strich.");
    if (password.length < 6) return setError("Das Passwort braucht mindestens 6 Zeichen.");
    if (mode === "up" && !name.trim()) return setError("Trag deinen Namen ein, so sehen dich die anderen.");
    setBusy(true);
    setError("");
    try {
      if (mode === "up") await signUp(u, password, name);
      else await signIn(u, password);
    } catch (err) {
      setError(say(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card form" onSubmit={(e) => void submit(e)}>
      <p className="lead">
        {invited
          ? "Du bist in eine Gruppe eingeladen. Leg ein Konto an oder melde dich an, dann bist du drin."
          : "Mit einem Konto liegen deine Läufe in der Cloud, und du kannst sie mit einer Gruppe teilen."}
      </p>
      <div className="seg" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "in"} className={mode === "in" ? "seg-on" : ""} onClick={() => setMode("in")}>
          Anmelden
        </button>
        <button type="button" role="tab" aria-selected={mode === "up"} className={mode === "up" ? "seg-on" : ""} onClick={() => setMode("up")}>
          Neues Konto
        </button>
      </div>
      {mode === "up" && (
        <label>
          Dein Name
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" autoCapitalize="words" />
        </label>
      )}
      <label>
        Benutzername
        <input
          className="field"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={24}
        />
      </label>
      <label>
        Passwort
        <input
          className="field"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "up" ? "new-password" : "current-password"}
        />
      </label>
      {mode === "up" && <p className="quiet">Merk dir das Passwort gut: Ohne E-Mail-Adresse lässt es sich nicht zurücksetzen.</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-ink btn-big" type="submit" disabled={busy}>
        {busy ? "Einen Moment …" : mode === "up" ? "Konto anlegen" : "Anmelden"}
      </button>
    </form>
  );
}

function Inside({ code }: { code?: string }) {
  const session = useApp((s) => s.session)!;
  const groups = useApp((s) => s.groups);
  const activeGroupId = useApp((s) => s.activeGroupId);
  const autoUpload = useApp((s) => s.autoUpload);
  const syncError = useApp((s) => s.syncError);
  const [joinCode, setJoinCode] = useState(code ?? "");
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [ask, setAsk] = useState<null | { kind: "leave"; group: GroupT } | { kind: "kick"; group: GroupT; userId: string; name: string } | { kind: "out" } | { kind: "gone" }>(null);
  const [editName, setEditName] = useState<string | null>(null);

  const run = async (what: string, work: () => Promise<unknown>) => {
    setBusy(what);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(say(e));
    } finally {
      setBusy("");
    }
  };

  const invite = async (g: GroupT) => {
    const url = inviteLink(g.code);
    const text = `Komm in die Gruppe «${g.name}» bei Run Monitor. Code: ${g.code}`;
    try {
      if (navigator.share) await navigator.share({ title: "Run Monitor", text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        toast("Einladung kopiert.");
      }
    } catch {
      /* closed without sharing */
    }
  };

  return (
    <>
      {groups.length === 0 && (
        <p className="lead pad">Du bist noch in keiner Gruppe. Gründe eine für deinen Verein oder dein Team, oder tritt mit einem Code bei.</p>
      )}

      {groups.map((g) => {
        const admin = g.members.find((m) => m.userId === session.userId)?.role === "admin";
        const active = g.id === activeGroupId;
        return (
          <section className="card" key={g.id} aria-label={`Gruppe ${g.name}`}>
            <div className="card-head">
              <h2>{g.name}</h2>
              <small>
                {g.members.length} {g.members.length === 1 ? "Person" : "Personen"}
              </small>
            </div>
            <div className="invite">
              <div>
                <small>Code zum Beitreten</small>
                <Board value={g.code} size="l" label={`Code ${g.code.split("").join(" ")}`} />
              </div>
              <button className="btn" onClick={() => void invite(g)}>
                <IconShare /> Einladen
              </button>
            </div>
            <ul className="members">
              {g.members.map((m) => (
                <li key={m.userId}>
                  <span>
                    {m.name}
                    {m.userId === session.userId && " (du)"}
                  </span>
                  {m.role === "admin" && <small>verwaltet</small>}
                  {admin && m.userId !== session.userId && (
                    <button className="link" onClick={() => setAsk({ kind: "kick", group: g, userId: m.userId, name: m.name })}>
                      Entfernen
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <label className="switch">
              <input type="radio" name="active-group" checked={active} onChange={() => void setActiveGroup(g.id)} />
              <span>Neue Läufe mit dieser Gruppe teilen</span>
            </label>
            <button className="link" onClick={() => setAsk({ kind: "leave", group: g })}>
              Gruppe verlassen
            </button>
          </section>
        );
      })}

      {groups.length > 0 && (
        <label className="switch pad">
          <input type="radio" name="active-group" checked={activeGroupId == null} onChange={() => void setActiveGroup(null)} />
          <span>Neue Läufe mit niemandem teilen</span>
        </label>
      )}

      <section className="card form" aria-label="Gruppe beitreten oder gründen">
        <form
          className="field-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!joinCode.trim()) return;
            void run("join", async () => {
              const g = await joinGroup(joinCode);
              setJoinCode("");
              toast(`Du bist in «${g.name}».`);
            });
          }}
        >
          <label className="grow">
            Mit Code beitreten
            <input
              className="field field-code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="CODE"
              maxLength={12}
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <button className="btn btn-ink" type="submit" disabled={busy === "join" || !joinCode.trim()}>
            Beitreten
          </button>
        </form>
        <form
          className="field-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            void run("new", async () => {
              await createGroup(newName);
              setNewName("");
            });
          }}
        >
          <label className="grow">
            Neue Gruppe gründen
            <input className="field" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="z.B. Kanu Club, Nachwuchs" maxLength={60} />
          </label>
          <button className="btn" type="submit" disabled={busy === "new" || !newName.trim()}>
            Gründen
          </button>
        </form>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="card" aria-label="Cloud">
        <label className="switch">
          <input type="checkbox" checked={autoUpload} onChange={(e) => void setAutoUpload(e.target.checked)} />
          <span>
            Videos von selbst hochladen
            <small>Aus: Zeiten und Strafen gehen sofort in die Cloud, das Video erst, wenn du im Lauf auf «Jetzt hochladen» tippst.</small>
          </span>
        </label>
        {syncError && <p className="error">Letzter Abgleich: {syncError}</p>}
      </section>

      <section className="card" aria-label="Konto">
        <div className="card-head">
          <h2>{session.name}</h2>
          <small>@{session.username}</small>
        </div>
        {editName != null ? (
          <form
            className="field-row"
            onSubmit={(e) => {
              e.preventDefault();
              const n = editName.trim();
              if (!n) return;
              void run("name", async () => {
                await rename(n);
                setEditName(null);
              });
            }}
          >
            <input className="field grow" value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={40} aria-label="Dein Name" autoFocus />
            <button className="btn btn-ink" type="submit" disabled={busy === "name"}>
              Sichern
            </button>
          </form>
        ) : (
          <button className="link" onClick={() => setEditName(session.name)}>
            Namen ändern
          </button>
        )}
        <button className="link" onClick={() => setAsk({ kind: "out" })}>
          Abmelden
        </button>
        <button className="link link-red" onClick={() => setAsk({ kind: "gone" })}>
          Konto löschen
        </button>
      </section>

      {ask?.kind === "leave" && (
        <Confirm
          title={`«${ask.group.name}» verlassen?`}
          text="Die anderen sehen deine Läufe danach nicht mehr, und du siehst ihre nicht mehr. Deine eigenen Läufe behältst du."
          action="Verlassen"
          danger
          onClose={() => setAsk(null)}
          onConfirm={() => void run("leave", () => leaveGroup(ask.group.id))}
        />
      )}
      {ask?.kind === "kick" && (
        <Confirm
          title={`${ask.name} entfernen?`}
          text={`${ask.name} sieht die Läufe von «${ask.group.name}» danach nicht mehr.`}
          action="Entfernen"
          danger
          onClose={() => setAsk(null)}
          onConfirm={() => void run("kick", () => removeMember(ask.group.id, ask.userId))}
        />
      )}
      {ask?.kind === "out" && (
        <Confirm
          title="Abmelden?"
          text="Läufe, deren Video auf diesem Gerät liegt, bleiben hier. Alles andere ist nach dem Anmelden wieder da."
          action="Abmelden"
          onClose={() => setAsk(null)}
          onConfirm={() => void run("out", signOut)}
        />
      )}
      {ask?.kind === "gone" && (
        <Confirm
          title="Konto löschen?"
          text="Dein Konto, deine Läufe und deine Videos werden in der Cloud gelöscht, auch für deine Gruppen. Das lässt sich nicht rückgängig machen. Videos auf diesem Gerät bleiben."
          action="Konto löschen"
          danger
          onClose={() => setAsk(null)}
          onConfirm={() => void run("gone", deleteAccount)}
        />
      )}
    </>
  );
}
