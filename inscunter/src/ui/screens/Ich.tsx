// Ich: mein Profil, «Profil bearbeiten» und das Profil anderer Menschen.
// Die Zahl, die hier zählt, ist «getroffen».

import { useMemo, useRef, useState, type ReactNode } from "react";
import type { AgeGroup, Id, InterestId, Level, User } from "../../domain/types";
import { ME } from "../../domain/types";
import { LEVEL_SHORT, WEEKDAYS_LONG, WEEKDAYS_SHORT, interestLabel } from "../../domain/interests";
import { contactState, handleProblem, sharedGroups } from "../../domain/rules";
import { fmtMinutes } from "../../domain/time";
import {
  blockUser,
  requestContact,
  saveProfile,
  screenSecondsToday,
  setAvatar,
  toggleFollow,
  unblockUser,
} from "../../app/actions";
import { dmChatId, myMeetups, reelsOf, upcomingMeetups } from "../../app/world";
import { useApp, useAppState, useNav, useNow, useToast, useWorld } from "../context";
import {
  Avatar,
  Confirm,
  Empty,
  Field,
  Icon,
  IconButton,
  MeetupRow,
  PersonRow,
  ReelGrid,
  Segmented,
  Sheet,
  TopBar,
} from "../kit";
import { AvatarPicker, FreeDaysPicker, InterestPicker, LevelPicker, RegionSelect } from "../ProfileFields";
import "../styles/ich.css";

// ---------- Bausteine, die beide Profile teilen ----------

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function ProfileHead({ user, children }: { user: User; children?: ReactNode }) {
  return (
    <div className="ich-head">
      <Avatar user={user} size={84} />
      <div className="ich-head__text">
        <h2 className="h1 ich-name">{user.name}</h2>
        <p className="meta ich-region">{user.region}</p>
        {children}
      </div>
    </div>
  );
}

/** «Getroffen» steht zuerst und ist am grössten. Es gibt keine Rangliste. */
function Stats({ met, followers, following }: { met: number; followers: number; following: number }) {
  return (
    <dl className="ich-stats">
      <div className="ich-stat ich-stat--met">
        <dt>Getroffen</dt>
        <dd>{met}</dd>
      </div>
      <div className="ich-stat">
        <dt>Follower</dt>
        <dd>{followers}</dd>
      </div>
      <div className="ich-stat">
        <dt>Gefolgt</dt>
        <dd>{following}</dd>
      </div>
    </dl>
  );
}

function InterestChips({ user }: { user: User }) {
  if (user.interests.length === 0) return null;
  return (
    <ul className="chips ich-chips" aria-label="Interessen und Niveau">
      {user.interests.map((id) => (
        <li key={id} className="chip">
          {interestLabel(id)} · {LEVEL_SHORT[user.levels[id] ?? 1]}
        </li>
      ))}
    </ul>
  );
}

/** Sieben Kästchen von Montag bis Sonntag; die freien Tage sind gefüllt. */
function FreeDays({ days }: { days: number[] }) {
  const names = WEEKDAYS_LONG.filter((_, d) => days.includes(d));
  return (
    <div className="ich-free">
      <span className="vh">{names.length > 0 ? `Frei: ${names.join(", ")}` : "Keine freien Tage angegeben"}</span>
      <span className="ich-free__label" aria-hidden="true">
        Frei
      </span>
      <span className="ich-free__days" aria-hidden="true">
        {WEEKDAYS_SHORT.map((wd, d) => (
          <span key={wd} className="ich-free__day" data-free={days.includes(d)}>
            {wd}
          </span>
        ))}
      </span>
    </div>
  );
}

// ---------- Mein Profil ----------

type View = "reels" | "met";

export function IchScreen() {
  const state = useAppState();
  const world = useWorld();
  const nav = useNav();
  const now = useNow();
  const [view, setView] = useState<View>("reels");

  const me = world.users[ME];
  const reels = reelsOf(world, ME);
  const meetups = myMeetups(world, now);
  const met = state.met
    .map((id) => world.users[id])
    .filter((u): u is User => !!u && !state.blocked.includes(u.id));

  const seconds = screenSecondsToday(state, now);
  const goalMin = state.settings.dailyGoalMin;
  const share = Math.min(1, seconds / (goalMin * 60));
  const reached = seconds >= goalMin * 60;

  return (
    <>
      <header className="topbar topbar--home">
        <h1 className="h2 ich-handle">{me.handle ? `@${me.handle}` : "Ich"}</h1>
        <IconButton icon="settings" label="Einstellungen" onClick={() => nav.push({ name: "settings" })} />
      </header>
      <div className="scroll">
        <ProfileHead user={me} />
        {me.bio.trim() ? <p className="ich-bio">{me.bio}</p> : <p className="small ich-bio-none">Noch keine Beschreibung.</p>}

        <Stats met={state.met.length} followers={me.followers} following={state.following.length} />

        <InterestChips user={me} />
        <FreeDays days={me.freeDays} />

        <div className="ich-actions">
          <button type="button" className="btn btn--quiet" onClick={() => nav.push({ name: "editProfile" })}>
            Profil bearbeiten
          </button>
          <button type="button" className="btn btn--ink" onClick={() => nav.push({ name: "compose" })}>
            <Icon name="upload" size={20} />
            Hochladen
          </button>
        </div>

        <button type="button" className="ich-time" onClick={() => nav.push({ name: "settings" })}>
          <span className="ich-time__text">
            Heute {fmtMinutes(seconds)} hier · Ziel {goalMin} Min.{reached ? " erreicht" : ""}
            <span className="vh">. Einstellungen öffnen</span>
          </span>
          <span className="ich-time__chev">
            <Icon name="chevron" size={20} />
          </span>
          <span className="ich-time__bar" aria-hidden="true">
            <span style={{ width: `${Math.round(share * 100)}%` }} />
          </span>
        </button>

        {meetups.length > 0 && (
          <section className="section" aria-labelledby="ich-treffen">
            <div className="section__head">
              <h2 className="h2" id="ich-treffen">
                Deine Treffen
              </h2>
            </div>
            <div className="rows">
              {meetups.map((m) => (
                <MeetupRow key={m.id} meetup={m} />
              ))}
            </div>
          </section>
        )}

        <section className="section" aria-label={view === "reels" ? "Deine Reels" : "Draussen mit"}>
          <Segmented<View>
            label="Ansicht"
            value={view}
            options={[
              { value: "reels", label: "Reels" },
              { value: "met", label: "Draussen mit" },
            ]}
            onChange={setView}
          />
          <div className="ich-view">
            {view === "reels" &&
              (reels.length > 0 ? (
                <ReelGrid reels={reels} title="Deine Reels" />
              ) : (
                <Empty
                  title="Noch kein Reel."
                  action={
                    <button type="button" className="btn btn--ink" onClick={() => nav.push({ name: "compose" })}>
                      Erstes Reel hochladen
                    </button>
                  }
                >
                  Zeig, was du draussen machst.
                </Empty>
              ))}
            {view === "met" &&
              (met.length > 0 ? (
                <div className="rows">
                  {met.map((u) => (
                    <PersonRow key={u.id} user={u} sub="Getroffen" />
                  ))}
                </div>
              ) : (
                <Empty
                  title="Noch niemanden getroffen."
                  action={
                    <button type="button" className="btn btn--ink" onClick={() => nav.go("heute")}>
                      Treffen ansehen
                    </button>
                  }
                >
                  Sag bei einem Treffen zu. Nach dem Check-in erscheinen die Leute hier.
                </Empty>
              ))}
          </div>
        </section>
      </div>
    </>
  );
}

// ---------- Profil bearbeiten ----------

const NAME_MAX = 40;
const HANDLE_MAX = 20;
const BIO_MAX = 160;

const AGE_OPTIONS: { value: AgeGroup; label: string }[] = [
  { value: "15-17", label: "15–17" },
  { value: "18-30", label: "18–30" },
  { value: "30+", label: "30+" },
];

/** Wie `Field`, aber ohne <label>: für Gruppen aus mehreren Knöpfen. */
function FieldGroup({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <span className="field__label">{label}</span>
      {children}
      {error ? (
        <span className="field__error" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="field__hint">{hint}</span>
      )}
    </div>
  );
}

function sameSet<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

export function EditProfileScreen() {
  const app = useApp();
  const state = useAppState();
  const nav = useNav();
  const toast = useToast();
  const stored = state.me;

  const [name, setName] = useState(stored.name);
  const [handle, setHandle] = useState(stored.handle);
  const [bio, setBio] = useState(stored.bio.slice(0, BIO_MAX));
  const [region, setRegion] = useState(stored.region);
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(stored.ageGroup);
  const [interests, setInterests] = useState<InterestId[]>(stored.interests);
  const [levels, setLevels] = useState<Partial<Record<InterestId, Level>>>(stored.levels);
  const [freeDays, setFreeDays] = useState<number[]>(stored.freeDays);
  const [tried, setTried] = useState(false);
  const [handleTouched, setHandleTouched] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const handleRef = useRef<HTMLInputElement>(null);
  const interestsRef = useRef<HTMLDivElement>(null);

  // Vergeben sind die Namen aller Menschen aus der Beispiel-Welt.
  const taken = useMemo(() => Object.values(app.seed.users).map((u) => u.handle), [app.seed]);

  const nameError = name.trim() ? null : "Der Name fehlt. Trag ein, wie dich die anderen nennen.";
  const handleError = handleProblem(handle, taken);
  const interestsError = interests.length > 0 ? null : "Wähle mindestens ein Interesse.";

  const dirty =
    name !== stored.name ||
    handle !== stored.handle ||
    bio !== stored.bio.slice(0, BIO_MAX) ||
    region !== stored.region ||
    ageGroup !== stored.ageGroup ||
    !sameSet(interests, stored.interests) ||
    !sameSet(freeDays, stored.freeDays) ||
    interests.some((id) => (levels[id] ?? 1) !== (stored.levels[id] ?? 1));

  const save = () => {
    setTried(true);
    if (nameError) {
      nameRef.current?.focus();
      return;
    }
    if (handleError) {
      handleRef.current?.focus();
      return;
    }
    if (interestsError) {
      interestsRef.current?.scrollIntoView({ block: "center" });
      return;
    }
    // Niveaus nur für die gewählten Interessen behalten.
    const chosenLevels: Partial<Record<InterestId, Level>> = {};
    for (const id of interests) chosenLevels[id] = levels[id] ?? 1;
    saveProfile(app, {
      name: name.trim(),
      handle,
      bio: bio.trim(),
      region,
      ageGroup,
      interests,
      levels: chosenLevels,
      freeDays,
    });
    nav.pop();
    toast("Profil gespeichert.");
  };

  const showHandleError = tried || handleTouched;

  return (
    <>
      <TopBar title="Profil bearbeiten" onBack={() => (dirty ? setConfirmLeave(true) : nav.pop())} />
      <div className="scroll">
        <div className="ich-form">
          <FieldGroup label="Profilbild">
            <AvatarPicker user={stored} onPick={(blob) => setAvatar(app, blob)} />
          </FieldGroup>

          <Field label="Name" error={tried ? nameError : null}>
            <input
              ref={nameRef}
              className="input"
              type="text"
              value={name}
              maxLength={NAME_MAX}
              autoComplete="off"
              aria-invalid={tried && !!nameError}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>

          <Field
            label="Benutzername"
            error={showHandleError ? handleError : null}
            hint="Kleinbuchstaben, Zahlen, Punkt und Unterstrich."
          >
            <span className="ich-at">
              <span className="ich-at__sign" aria-hidden="true">
                @
              </span>
              <input
                ref={handleRef}
                className="input"
                type="text"
                value={handle}
                maxLength={HANDLE_MAX}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={showHandleError && !!handleError}
                onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/\s+/g, "").replace(/^@+/, ""))}
                onBlur={() => setHandleTouched(true)}
              />
            </span>
          </Field>

          <Field
            label="Über dich"
            hint={
              <span className="ich-count">
                {bio.length}/{BIO_MAX}
              </span>
            }
          >
            <textarea
              className="textarea"
              rows={3}
              value={bio}
              maxLength={BIO_MAX}
              onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
            />
          </Field>

          <Field label="Region">
            <RegionSelect value={region} onChange={setRegion} />
          </Field>

          <FieldGroup
            label="Alter"
            hint={ageGroup === "15-17" ? "Mit 15 bis 17 kannst du nur bei Treffen mit geprüfter Leitung zusagen." : undefined}
          >
            <Segmented<AgeGroup> label="Alter" value={ageGroup} options={AGE_OPTIONS} onChange={setAgeGroup} />
          </FieldGroup>

          <div ref={interestsRef}>
            <FieldGroup label="Interessen" hint="Mindestens eines." error={tried ? interestsError : null}>
              <InterestPicker value={interests} onChange={setInterests} />
            </FieldGroup>
          </div>

          {interests.length > 0 && (
            <FieldGroup label="Niveau">
              <div className="ich-levels">
                <LevelPicker interests={interests} levels={levels} onChange={setLevels} />
              </div>
            </FieldGroup>
          )}

          <FieldGroup label="Freie Tage" hint="Die Einladung des Tages richtet sich danach.">
            <FreeDaysPicker value={freeDays} onChange={setFreeDays} />
          </FieldGroup>
        </div>
      </div>
      <div className="ich-savebar">
        <button type="button" className="btn btn--ink btn--block" onClick={save}>
          Speichern
        </button>
      </div>
      {confirmLeave && (
        <Confirm
          title="Änderungen verwerfen?"
          text="Deine Eingaben werden nicht gespeichert."
          confirmLabel="Verwerfen"
          onConfirm={() => nav.pop()}
          onClose={() => setConfirmLeave(false)}
        />
      )}
    </>
  );
}

// ---------- Profil einer anderen Person ----------

export function UserScreen({ id }: { id: Id }) {
  const app = useApp();
  const state = useAppState();
  const world = useWorld();
  const nav = useNav();
  const toast = useToast();
  const now = useNow();
  const [menu, setMenu] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);

  const u = world.users[id];

  if (!u) {
    return (
      <>
        <TopBar title="Profil" />
        <div className="scroll">
          <Empty
            title="Dieses Profil gibt es nicht mehr."
            action={
              <button type="button" className="btn btn--quiet" onClick={() => nav.pop()}>
                Zurück
              </button>
            }
          />
        </div>
      </>
    );
  }

  if (id === ME) {
    return (
      <>
        <TopBar title={`@${u.handle}`} />
        <div className="scroll">
          <Empty
            title="Das bist du."
            action={
              <button type="button" className="btn btn--quiet" onClick={() => nav.go("ich")}>
                Zu deinem Profil
              </button>
            }
          />
        </div>
      </>
    );
  }

  const first = firstName(u.name);

  if (state.blocked.includes(id)) {
    return (
      <>
        <TopBar title={`@${u.handle}`} />
        <div className="scroll">
          <Empty
            title={`Du hast ${first} blockiert.`}
            action={
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => {
                  unblockUser(app, id);
                  toast(`${first} ist freigegeben.`);
                }}
              >
                Freigeben
              </button>
            }
          >
            Ihr seht eure Reels nicht und könnt euch nicht schreiben.
          </Empty>
        </div>
      </>
    );
  }

  const groups = Object.values(world.groups);
  const contact = contactState(ME, id, state.met, groups);
  const shared = sharedGroups(ME, id, groups)[0];
  const requested = state.requested.includes(id);
  const following = state.following.includes(id);
  const hasMet = state.met.includes(id);
  const hosted = upcomingMeetups(world, now).filter((m) => m.hostId === id);
  const reels = reelsOf(world, id);

  const block = () => {
    const wasFollowing = state.following.includes(id);
    blockUser(app, id);
    nav.pop();
    toast(`${first} ist blockiert.`, {
      action: {
        label: "Rückgängig",
        run: () => {
          unblockUser(app, id);
          if (wasFollowing && !app.store.getState().following.includes(id)) toggleFollow(app, id);
        },
      },
    });
  };

  return (
    <>
      <TopBar title={`@${u.handle}`} right={<IconButton icon="more" label="Mehr" onClick={() => setMenu(true)} />} />
      <div className="scroll">
        <ProfileHead user={u}>
          {(u.verifiedHost || hasMet) && (
            <div className="chips ich-badges">
              {u.verifiedHost && (
                <span className="chip">
                  <Icon name="shield" size={18} />
                  Leitung geprüft
                </span>
              )}
              {hasMet && (
                <span className="chip chip--line">
                  <Icon name="check" size={18} />
                  Ihr habt euch getroffen
                </span>
              )}
            </div>
          )}
        </ProfileHead>
        {u.bio.trim() && <p className="ich-bio">{u.bio}</p>}

        <Stats met={u.met} followers={u.followers} following={u.following} />

        <InterestChips user={u} />
        <FreeDays days={u.freeDays} />

        <div className="ich-actions">
          <button
            type="button"
            className={following ? "btn btn--quiet" : "btn btn--ink"}
            aria-label={following ? `${first} nicht mehr folgen` : `${first} folgen`}
            onClick={() => toggleFollow(app, id)}
          >
            {following && <Icon name="check" size={20} />}
            {following ? "Gefolgt" : "Folgen"}
          </button>
          {contact === "offen" && (
            <button type="button" className="btn btn--quiet" onClick={() => nav.push({ name: "chat", id: dmChatId(id) })}>
              Nachricht
            </button>
          )}
          {contact === "anfrage" && (
            <button type="button" className="btn btn--quiet" disabled={requested} onClick={() => requestContact(app, id)}>
              {requested ? "Anfrage gesendet" : "Anfrage senden"}
            </button>
          )}
        </div>
        {contact === "anfrage" && shared && (
          <p className="small ich-hint">
            Ihr seid beide in {shared.name}. Direkt schreiben könnt ihr nach einem Treffen.
          </p>
        )}
        {contact === "zu" && (
          <p className="note ich-note">
            <Icon name="lock" size={20} />
            <span>
              Nachrichten gehen erst nach einem Treffen.{" "}
              {hosted.length > 0
                ? `Sag bei einem Treffen von ${first} zu.`
                : `Sag bei einem Treffen zu, bei dem ${first} dabei ist.`}
            </span>
          </p>
        )}

        {hosted.length > 0 && (
          <section className="section" aria-label={`${first} leitet`}>
            <div className="section__head">
              <h2 className="h2">Leitet</h2>
            </div>
            <div className="rows">
              {hosted.map((m) => (
                <MeetupRow key={m.id} meetup={m} />
              ))}
            </div>
          </section>
        )}

        <section className="section" aria-label={`Reels von ${first}`}>
          <div className="section__head">
            <h2 className="h2">Reels</h2>
          </div>
          {reels.length > 0 ? (
            <ReelGrid reels={reels} title={u.name} />
          ) : (
            <p className="meta ich-sentence">{first} hat noch kein Reel gepostet.</p>
          )}
        </section>
      </div>

      {menu && (
        <Sheet title={u.name} onClose={() => setMenu(false)}>
          <div className="rows">
            <button
              type="button"
              className="row"
              onClick={() => {
                setMenu(false);
                toast("Danke. Wir schauen uns das an.");
              }}
            >
              <span className="row__main">
                <span className="row__title">Melden</span>
                <span className="row__sub">Wenn hier etwas nicht stimmt.</span>
              </span>
            </button>
            <button
              type="button"
              className="row"
              onClick={() => {
                setMenu(false);
                setConfirmBlock(true);
              }}
            >
              <span className="row__main">
                <span className="row__title">Blockieren</span>
                <span className="row__sub">Keine Reels, keine Nachrichten.</span>
              </span>
            </button>
          </div>
        </Sheet>
      )}
      {confirmBlock && (
        <Confirm
          title={`${u.name} blockieren?`}
          text="Ihr seht eure Reels nicht mehr und könnt euch nicht schreiben."
          confirmLabel="Blockieren"
          onConfirm={block}
          onClose={() => setConfirmBlock(false)}
        />
      )}
    </>
  );
}
