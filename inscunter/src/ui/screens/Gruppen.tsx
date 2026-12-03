// Gruppen: die Übersicht (Tab), eine einzelne Gruppe und «Gruppe gründen».

import { useId, useRef, useState } from "react";
import type { Group, Id, InterestId, User } from "../../domain/types";
import { ME } from "../../domain/types";
import { INTERESTS, interestLabel } from "../../domain/interests";
import { GROUP_MAX_MEMBERS } from "../../domain/rules";
import { createGroup, joinGroup, leaveGroup } from "../../app/actions";
import { groupChatId, myGroups, reelsOfGroup, upcomingMeetups } from "../../app/world";
import { useApp, useAppState, useNav, useNow, useToast, useWorld } from "../context";
import { Avatar, Empty, Field, Icon, IconButton, MediaStill, MeetupRow, PersonRow, ReelGrid, Segmented, Sheet, TopBar } from "../kit";
import { RegionSelect } from "../ProfileFields";
import "../styles/gruppen.css";

const KIND_LABEL: Record<Group["kind"], string> = {
  offen: "Offen",
  crew: "Feste Crew",
};

const CREW_RULE = "Feste Crew: Neue kommen über ein Treffen dazu.";

// ---------- Zeile in einer Liste ----------

/** Eine Gruppe als Zeile. Auch die Suche unter «Entdecken» zeigt sie so. */
export function GroupRow({ group }: { group: Group }) {
  const nav = useNav();
  return (
    <button type="button" className="row" onClick={() => nav.push({ name: "group", id: group.id })}>
      <span className="grp-thumb" aria-hidden="true">
        {group.cover ? <MediaStill media={group.cover} /> : group.name.trim().slice(0, 1)}
      </span>
      <span className="row__main">
        <span className="row__title">{group.name}</span>
        <span className="row__sub">
          {interestLabel(group.interest)} · {group.region}
        </span>
      </span>
      <span className="grp-end">
        <span className="grp-end__count" aria-hidden="true">
          {group.memberIds.length}/{GROUP_MAX_MEMBERS}
        </span>
        <span className="vh">
          {group.memberIds.length} von {GROUP_MAX_MEMBERS} Mitgliedern,
        </span>
        <span className="grp-end__kind">{KIND_LABEL[group.kind]}</span>
      </span>
    </button>
  );
}

function GroupList({ title, groups }: { title: string; groups: Group[] }) {
  if (groups.length === 0) return null;
  return (
    <section className="section">
      <div className="section__head">
        <h2 className="h2">{title}</h2>
      </div>
      <div className="rows">
        {groups.map((g) => (
          <GroupRow key={g.id} group={g} />
        ))}
      </div>
    </section>
  );
}

// ---------- Übersicht (Tab) ----------

export function GruppenScreen() {
  const world = useWorld();
  const state = useAppState();
  const nav = useNav();

  const mine = myGroups(world);
  const others = Object.values(world.groups).filter((g) => !g.memberIds.includes(ME));
  const fitting = others.filter((g) => state.me.interests.includes(g.interest));
  const rest = others.filter((g) => !state.me.interests.includes(g.interest));

  return (
    <>
      <header className="topbar topbar--home">
        <h1 className="h1">Gruppen</h1>
        <span className="topbar__spacer" />
        <IconButton icon="plus" label="Gruppe gründen" onClick={() => nav.push({ name: "newGroup" })} />
      </header>
      <div className="scroll grp">
        <section className="section">
          <div className="section__head">
            <h2 className="h2">Deine Gruppen</h2>
          </div>
          {mine.length > 0 ? (
            <div className="rows">
              {mine.map((g) => (
                <GroupRow key={g.id} group={g} />
              ))}
            </div>
          ) : (
            <Empty title="Du bist noch in keiner Gruppe.">Such dir eine aus, die zu dir passt.</Empty>
          )}
        </section>
        <GroupList title="Passt zu dir" groups={fitting} />
        <GroupList title="Alle Gruppen" groups={rest} />
      </div>
    </>
  );
}

// ---------- Eine Gruppe ----------

export function GroupScreen({ id }: { id: Id }) {
  const app = useApp();
  const world = useWorld();
  const now = useNow();
  const nav = useNav();
  const toast = useToast();
  const [menu, setMenu] = useState(false);
  const g = world.groups[id];

  if (!g) {
    return (
      <>
        <TopBar title="Gruppe" />
        <div className="scroll grp">
          <Empty
            title="Diese Gruppe gibt es nicht mehr."
            action={
              <button type="button" className="btn btn--quiet" onClick={() => nav.go("gruppen")}>
                Zu den Gruppen
              </button>
            }
          >
            Unter «Gruppen» findest du alle, die es gibt.
          </Empty>
        </div>
      </>
    );
  }

  const member = g.memberIds.includes(ME);
  const count = g.memberIds.length;
  const full = count >= GROUP_MAX_MEMBERS;
  const me: User | undefined = world.users[ME];
  const others = g.memberIds.filter((uid) => uid !== ME).map((uid) => world.users[uid]).filter((u): u is User => !!u);
  const meetups = upcomingMeetups(world, now).filter((m) => m.groupId === id);
  const reels = reelsOfGroup(world, id);

  const join = () => {
    if (!joinGroup(app, id)) {
      toast("Die Gruppe ist voll.");
      return;
    }
    toast(g.kind === "crew" ? "Im Prototyp bist du gleich dabei." : "Du bist jetzt in der Gruppe.");
  };

  const leave = () => {
    setMenu(false);
    leaveGroup(app, id);
    toast("Du hast die Gruppe verlassen.", { action: { label: "Rückgängig", run: () => void joinGroup(app, id) } });
  };

  return (
    <>
      <TopBar title={g.name} right={member ? <IconButton icon="more" label="Mehr" onClick={() => setMenu(true)} /> : undefined} />
      <div className="scroll scroll--flush grp">
        {g.cover && (
          <div className="grp-cover">
            <MediaStill media={g.cover} />
          </div>
        )}

        <div className="gutter">
          <header className="grp-head">
            <p className="eyebrow">
              {interestLabel(g.interest)} · {g.region}
            </p>
            <h2 className="h1">{g.name}</h2>
            {g.about && <p className="grp-about">{g.about}</p>}
            <div className="chips grp-facts">
              <span className="chip">{KIND_LABEL[g.kind]}</span>
              <span className="chip chip--line num">
                {count} von {GROUP_MAX_MEMBERS}
                {full && " · voll"}
              </span>
            </div>
            <p className="small grp-rule">Höchstens {GROUP_MAX_MEMBERS} Leute, damit man sich kennt.</p>
          </header>

          {member ? (
            <div key="member" className="grp-actions">
              <button type="button" className="btn btn--ink" onClick={() => nav.push({ name: "chat", id: groupChatId(id) })}>
                Gruppen-Chat
              </button>
              <button type="button" className="btn btn--quiet" onClick={() => nav.push({ name: "newMeetup", groupId: id })}>
                Treffen anlegen
              </button>
            </div>
          ) : (
            <div key="join" className="grp-join">
              {g.kind === "crew" && <p className="meta">{CREW_RULE}</p>}
              <button type="button" className="btn btn--ink btn--block" onClick={join}>
                {g.kind === "crew" ? "Schnuppern anfragen" : "Beitreten"}
              </button>
            </div>
          )}

          <section className="section">
            <div className="section__head">
              <h2 className="h2">Nächste Treffen</h2>
            </div>
            {meetups.length > 0 ? (
              <div className="rows">
                {meetups.map((m) => (
                  <MeetupRow key={m.id} meetup={m} />
                ))}
              </div>
            ) : (
              <p className="meta">{member ? "Gerade steht nichts an. Leg das nächste Treffen an." : "Gerade steht nichts an."}</p>
            )}
          </section>

          <section className="section">
            <div className="section__head">
              <h2 className="h2">Mitglieder</h2>
            </div>
            {count > 0 ? (
              <div className="rows">
                {member && me && (
                  <button type="button" className="row" onClick={() => nav.go("ich")}>
                    <Avatar user={me} />
                    <span className="row__main">
                      <span className="row__title">Du</span>
                      <span className="row__sub">{me.handle ? `@${me.handle} · ${me.region}` : me.region}</span>
                    </span>
                  </button>
                )}
                {others.map((u) => (
                  <PersonRow key={u.id} user={u} />
                ))}
              </div>
            ) : (
              <p className="meta">Noch niemand dabei.</p>
            )}
          </section>

          <section className="section">
            <div className="section__head">
              <h2 className="h2">Album</h2>
            </div>
            {reels.length > 0 ? <ReelGrid reels={reels} title={g.name} /> : <p className="meta">Noch nichts im Album.</p>}
            {member && (
              <button type="button" className="btn btn--quiet grp-action" onClick={() => nav.push({ name: "compose", groupId: id })}>
                Reel hochladen
              </button>
            )}
          </section>
        </div>
      </div>

      {menu && (
        <Sheet title={g.name} onClose={() => setMenu(false)}>
          <p className="meta">Wenn du gehst, siehst du den Gruppen-Chat nicht mehr.</p>
          <button type="button" className="btn btn--quiet btn--block grp-sheet-action" onClick={leave}>
            Gruppe verlassen
          </button>
        </Sheet>
      )}
    </>
  );
}

// ---------- Gruppe gründen ----------

const NAME_MIN = 3;
const NAME_MAX = 32;
const ABOUT_MAX = 280;

const KIND_HINT: Record<Group["kind"], string> = {
  offen: `Offen: Wer mag, tritt bei, bis ${GROUP_MAX_MEMBERS} Leute dabei sind.`,
  crew: CREW_RULE,
};

export function NewGroupScreen() {
  const app = useApp();
  const world = useWorld();
  const state = useAppState();
  const nav = useNav();
  const toast = useToast();
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const aboutRef = useRef<HTMLTextAreaElement>(null);

  const [name, setName] = useState("");
  const [interest, setInterest] = useState<InterestId>(state.me.interests[0] ?? INTERESTS[0].id);
  const [region, setRegion] = useState(state.me.region || "Chur");
  const [kind, setKind] = useState<Group["kind"]>("offen");
  const [about, setAbout] = useState("");
  const [tried, setTried] = useState(false);

  const cleanName = name.trim();
  const lowerName = cleanName.toLocaleLowerCase("de-CH");
  const taken = Object.values(world.groups).some((g) => g.name.trim().toLocaleLowerCase("de-CH") === lowerName);

  let nameError: string | null = null;
  if (cleanName.length < NAME_MIN) nameError = `Der Name braucht mindestens ${NAME_MIN} Zeichen.`;
  else if (cleanName.length > NAME_MAX) nameError = `Der Name darf höchstens ${NAME_MAX} Zeichen haben.`;
  else if (taken) nameError = "Eine Gruppe mit diesem Namen gibt es schon. Wähl einen anderen.";
  const aboutError = about.trim() ? null : "Schreib kurz, wofür ihr euch trefft.";

  const submit = () => {
    if (nameError || aboutError) {
      setTried(true);
      (nameError ? nameRef : aboutRef).current?.focus();
      return;
    }
    const g = createGroup(app, { name: cleanName, interest, region, kind, about });
    nav.replace({ name: "group", id: g.id });
    toast("Gruppe gegründet.");
  };

  return (
    <>
      <TopBar title="Gruppe gründen" />
      <div className="scroll grp">
        <form
          id={formId}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="Name" hint={`${NAME_MIN} bis ${NAME_MAX} Zeichen.`} error={tried ? nameError : null}>
            <input
              ref={nameRef}
              className="input"
              type="text"
              value={name}
              maxLength={NAME_MAX}
              autoComplete="off"
              enterKeyHint="next"
              aria-invalid={tried && !!nameError}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>

          <Field label="Interesse">
            <select
              className="select"
              value={interest}
              onChange={(e) => {
                const next = INTERESTS.find((i) => i.id === e.target.value);
                if (next) setInterest(next.id);
              }}
            >
              {INTERESTS.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Region">
            <RegionSelect value={region} onChange={setRegion} />
          </Field>

          <div className="field">
            <span className="field__label">Art</span>
            <Segmented<Group["kind"]>
              label="Art der Gruppe"
              value={kind}
              options={[
                { value: "offen", label: KIND_LABEL.offen },
                { value: "crew", label: KIND_LABEL.crew },
              ]}
              onChange={setKind}
            />
            <p className="small grp-hint">{KIND_HINT[kind]}</p>
          </div>

          <Field label="Beschreibung" error={tried ? aboutError : null}>
            <textarea
              ref={aboutRef}
              className="textarea"
              value={about}
              rows={4}
              maxLength={ABOUT_MAX}
              placeholder="Wofür trefft ihr euch, und wer passt dazu?"
              aria-invalid={tried && !!aboutError}
              onChange={(e) => setAbout(e.target.value)}
            />
          </Field>

          <p className="note grp-note">
            <Icon name="info" size={20} />
            <span>Eine Gruppe hat höchstens {GROUP_MAX_MEMBERS} Leute.</span>
          </p>
        </form>
      </div>
      <div className="grp-bar">
        <button type="submit" form={formId} className="btn btn--ink btn--block">
          Gruppe gründen
        </button>
      </div>
    </>
  );
}
