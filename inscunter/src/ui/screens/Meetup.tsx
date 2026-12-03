// Ein Treffen im Detail und das Formular für ein neues Treffen.

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Id, InterestId, Level, Meetup, User } from "../../domain/types";
import { ME } from "../../domain/types";
import { INTERESTS, LEVEL_LABEL, LEVEL_SHORT, WEEKDAYS_LONG, WEEKDAYS_SHORT, interestLabel } from "../../domain/interests";
import { GROUP_MAX_MEMBERS, canCheckIn, joinBlockReason, meetupRole, placesLeft } from "../../domain/rules";
import { MIN, countdown, dayDiff, dayKey, fmtCountdown, fmtTime, fmtWhen, nextWeekday, weekdayIndex } from "../../domain/time";
import { checkIn, createMeetup, deleteMeetup, join, leave } from "../../app/actions";
import { meetupChatId } from "../../app/world";
import { useApp, useAppState, useNav, useNow, useToast, useWorld } from "../context";
import {
  Avatar,
  AvatarStack,
  Confirm,
  Empty,
  Field,
  Icon,
  IconButton,
  MediaStill,
  PersonRow,
  ReelGrid,
  Segmented,
  Sheet,
  Stepper,
  TopBar,
  meetupPlacesText,
} from "../kit";
import "../styles/meetup.css";

// ---------- Zeit, nur für diesen Bildschirm ----------

const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** «6. Dezember», mit Jahr, sobald es nicht das laufende ist. */
function fmtDateLong(d: Date, now: Date): string {
  const base = `${d.getDate()}. ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

/** «2 Std. 30 Min.» */
function fmtDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} Min.`;
  return m === 0 ? `${h} Std.` : `${h} Std. ${m} Min.`;
}

type Phase = "vor" | "laeuft" | "vorbei";

function phaseOf(start: Date, end: Date, now: Date): Phase {
  if (now.getTime() < start.getTime()) return "vor";
  return now.getTime() < end.getTime() ? "laeuft" : "vorbei";
}

/** «in 2 Tagen 14 Std.», «läuft gerade», «vorbei». Nach «in» steht der Dativ. */
function fmtPhase(phase: Phase, start: Date, now: Date): string {
  if (phase === "laeuft") return "läuft gerade";
  if (phase === "vorbei") return "vorbei";
  const c = countdown(start, now);
  if (c.days === 0 && c.hours === 0 && c.minutes === 0) return "gleich";
  return `in ${fmtCountdown(c).replace(/^(\d+) Tage /, "$1 Tagen ")}`;
}

// ---------- Kleine Zeichen, die es im Kit nicht gibt ----------

/** Drei Balken, gefüllt bis zum Niveau. */
function LevelGlyph({ level }: { level: Level }) {
  const bars = ["M6 19v-4", "M12 19v-9", "M18 19V5"];
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeWidth="3" strokeLinecap="round" aria-hidden="true" focusable="false">
      {bars.map((d, i) => (
        <path key={d} d={d} stroke={i < level ? "currentColor" : "var(--line)"} />
      ))}
    </svg>
  );
}

/** Ring, der zeigt, wie viele Plätze belegt sind. */
function SeatsGlyph({ taken, capacity }: { taken: number; capacity: number }) {
  const c = 2 * Math.PI * 7.5;
  const share = capacity > 0 ? Math.min(1, taken / capacity) : 0;
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeWidth="3" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="7.5" stroke="var(--line)" />
      <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeDasharray={`${c * share} ${c}`} transform="rotate(-90 12 12)" />
    </svg>
  );
}

/** Weg von A nach B. */
function RouteGlyph() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="6" cy="18.5" r="2" />
      <circle cx="18" cy="5.5" r="2" />
      <path d="M8 18.5h7a3.25 3.25 0 0 0 0-6.5H9a3.25 3.25 0 0 1 0-6.5h7" />
    </svg>
  );
}

// ---------- Bausteine ----------

/** Das Datum als Gestaltungselement: Wochentag gross, daneben Tag, Uhrzeit und wie lange es noch geht. */
function WhenBlock({ start, end, now }: { start: Date; end: Date; now: Date }) {
  const wd = weekdayIndex(start);
  const phase = phaseOf(start, end, now);
  const diff = dayDiff(start, now);
  const near = diff === 0 ? "Heute, " : diff === 1 ? "Morgen, " : "";
  return (
    <div className="mt-when">
      <span className="mt-when__wd" aria-hidden="true">
        {WEEKDAYS_SHORT[wd]}
      </span>
      <div className="mt-when__body">
        <p className="mt-when__date">
          <span className="vh">{WEEKDAYS_LONG[wd]}, </span>
          {near}
          {fmtDateLong(start, now)}
        </p>
        <p className="mt-when__time">
          {fmtTime(start)} bis {fmtTime(end)} Uhr
        </p>
        <p className="mt-when__left">
          <span className="stamp">
            {phase === "laeuft" && <span className="dot" />}
            {fmtPhase(phase, start, now)}
          </span>
        </p>
      </div>
    </div>
  );
}

function Fact({ icon, label, children, onClick }: { icon: ReactNode; label: string; children: ReactNode; onClick?: () => void }) {
  const body = (
    <>
      <span className="mt-fact__icon">{icon}</span>
      <span className="row__main">
        <span className="mt-fact__label">{label}</span>
        <span className="mt-fact__value">{children}</span>
      </span>
      {onClick && (
        <span className="row__end">
          <Icon name="chevron" size={20} />
        </span>
      )}
    </>
  );
  return onClick ? (
    <button type="button" className="row" onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className="row">{body}</div>
  );
}

function seatsText(m: Meetup): string {
  const left = placesLeft(m);
  const taken = `${m.attendeeIds.length} von ${m.capacity} belegt`;
  if (left > 0) return `${taken} · noch ${left} frei`;
  return m.waitlistIds.length > 0 ? `Voll · ${m.waitlistIds.length} auf der Warteliste` : `Voll · ${taken}`;
}

/** Wie `PersonRow`, nur stehe ich selbst als «Du» in der Liste. */
function Person({ user, sub, end }: { user: User; sub?: string; end?: ReactNode }) {
  const nav = useNav();
  if (user.id !== ME) return <PersonRow user={user} sub={sub} end={end} />;
  return (
    <button type="button" className="row" onClick={() => nav.go("ich")}>
      <Avatar user={user} />
      <span className="row__main">
        <span className="row__title">Du</span>
        <span className="row__sub">{sub ?? `@${user.handle} · ${user.region}`}</span>
      </span>
      {end && <span className="row__end">{end}</span>}
    </button>
  );
}

// ---------- Check-in ----------

function CheckInSheet({ meetup, now, onClose, onCompose }: { meetup: Meetup; now: Date; onClose: () => void; onCompose: () => void }) {
  const app = useApp();
  const world = useWorld();
  const [met, setMet] = useState<Id[] | null>(null);

  if (met === null) {
    return (
      <Sheet title="Check-in vor Ort" onClose={onClose}>
        <p className="mt-sheet__text">
          Vor Ort haltet ihr die Handys aneinander. Danach gilt ihr als getroffen: Ihr seht eure Fotos und könnt euch direkt schreiben.
        </p>
        <p className="small mt-sheet__aside">
          {canCheckIn(meetup, now)
            ? "Im Prototyp reicht ein Tipp."
            : "Der Check-in öffnet 30 Minuten vor dem Start. Im Prototyp reicht ein Tipp, auch jetzt schon."}
        </p>
        <div className="mt-sheet__actions">
          <button type="button" className="btn btn--ink btn--block" onClick={() => setMet(checkIn(app, meetup.id))}>
            Jetzt einchecken
          </button>
        </div>
      </Sheet>
    );
  }

  const names = met
    .map((id) => world.users[id]?.name.split(" ")[0])
    .filter(Boolean)
    .join(", ");
  const alone = [meetup.hostId, ...meetup.attendeeIds].every((id) => id === ME);
  return (
    <Sheet title="Eingecheckt" onClose={onClose}>
      <div role="status">
        {met.length > 0 ? (
          <>
            <div className="mt-met">
              <AvatarStack ids={met} max={6} size={40} />
              <p className="mt-met__names">Getroffen: {names}</p>
            </div>
            <p className="meta">Ihr seht jetzt eure Fotos und könnt euch direkt schreiben.</p>
          </>
        ) : (
          <p className="mt-sheet__text">
            {alone ? "Ausser dir hat noch niemand zugesagt." : "Alle, die dabei sind, hast du schon früher getroffen."}
          </p>
        )}
      </div>
      <div className="mt-sheet__actions">
        <button type="button" className="btn btn--ink btn--block" autoFocus onClick={onCompose}>
          Reel vom Treffen hochladen
        </button>
        <button type="button" className="btn btn--quiet btn--block" onClick={onClose}>
          Fertig
        </button>
      </div>
    </Sheet>
  );
}

// ---------- Aktionsleiste ----------

function ActionBar({ meetup: m, now, onCheckIn, onCompose }: { meetup: Meetup; now: Date; onCheckIn: () => void; onCompose: () => void }) {
  const app = useApp();
  const state = useAppState();
  const world = useWorld();
  const nav = useNav();
  const toast = useToast();
  /** Gerade eben zugesagt: Nur dann wächst der Punkt ein. */
  const [fresh, setFresh] = useState(false);
  const [cancel, setCancel] = useState(false);
  const closeCancel = useCallback(() => setCancel(false), []);
  const stateRef = useRef<HTMLDivElement>(null);

  // Der Knopf, der eben noch den Fokus hatte, ist weg: Die Bestätigung übernimmt ihn.
  useEffect(() => {
    if (fresh) stateRef.current?.focus();
  }, [fresh]);

  const role = meetupRole(m, ME);
  const start = new Date(m.start);
  const end = new Date(start.getTime() + m.durationMin * MIN);
  const phase = phaseOf(start, end, now);
  const blockReason = joinBlockReason(m, world.users[ME], world.users[m.hostId]);
  const checkedIn = state.checkedIn.includes(m.id);

  const onJoin = () => {
    const result = join(app, m.id);
    if (!result.ok) {
      toast(result.reason);
      return;
    }
    if (result.role === "dabei") setFresh(true);
    else toast("Du stehst auf der Warteliste. Wird ein Platz frei, rückst du nach.");
  };

  const onLeaveWaitlist = () => {
    leave(app, m.id);
    toast("Du stehst nicht mehr auf der Warteliste.");
  };

  const onCancel = () => {
    leave(app, m.id);
    setFresh(false);
    toast("Du hast abgesagt.");
  };

  let content: ReactNode;

  if (role === "leitung" || role === "dabei") {
    const over = phase === "vorbei";
    const headline =
      role === "leitung"
        ? over
          ? "Du hast dieses Treffen geleitet."
          : "Du leitest dieses Treffen."
        : over
          ? "Du warst dabei."
          : "Du bist dabei. Bis dann.";
    const left = fmtPhase(phase, start, now);
    const when =
      phase === "vor" ? `${fmtWhen(start, now)} · ${left}` : phase === "laeuft" ? `Läuft gerade, bis ${fmtTime(end)} Uhr` : "Dieses Treffen ist vorbei.";
    content = (
      <>
        <div className={fresh ? "mt-state mt-state--fresh" : "mt-state"} role="status" tabIndex={-1} ref={stateRef}>
          <span className="dot mt-state__dot" />
          <div className="mt-state__main">
            <p className="mt-state__line">{headline}</p>
            <p className="meta mt-state__sub">
              {checkedIn ? (
                <>
                  <span className="mt-checked">
                    <Icon name="check" size={16} />
                    Eingecheckt
                  </span>
                  {!over && ` · ${left}`}
                </>
              ) : (
                when
              )}
            </p>
          </div>
        </div>
        <div className="mt-actions">
          <button type="button" className="btn btn--ink" onClick={() => nav.push({ name: "chat", id: meetupChatId(m.id) })}>
            Treffen-Chat
          </button>
          {checkedIn ? (
            <button type="button" className="btn btn--quiet" onClick={onCompose}>
              Reel hochladen
            </button>
          ) : (
            !over && (
              <button type="button" className="btn btn--quiet" onClick={onCheckIn}>
                Check-in
              </button>
            )
          )}
          {role === "dabei" && !checkedIn && !over && (
            <button type="button" className="btn btn--plain" onClick={() => setCancel(true)}>
              Absagen
            </button>
          )}
        </div>
      </>
    );
  } else if (phase === "vorbei") {
    content = <p className="mt-bar__text">Dieses Treffen ist vorbei.</p>;
  } else if (role === "warteliste") {
    const ahead = m.waitlistIds.indexOf(ME);
    content = (
      <>
        <div role="status">
          <p className="mt-bar__text">Du stehst auf der Warteliste.</p>
          <p className="small">
            {ahead > 0
              ? `Vor dir ${ahead === 1 ? "wartet 1 Person" : `warten ${ahead} Personen`}.`
              : "Wird ein Platz frei, rückst du nach."}
          </p>
        </div>
        <button type="button" className="btn btn--quiet btn--block" onClick={onLeaveWaitlist}>
          Von der Warteliste gehen
        </button>
      </>
    );
  } else {
    content = (
      <>
        {blockReason && (
          <div className="note">
            <Icon name="info" size={20} />
            <span>{blockReason}</span>
          </div>
        )}
        <p className="small mt-bar__context">
          {fmtWhen(start, now)} · {meetupPlacesText(m)}
        </p>
        {role === "frei" ? (
          <button type="button" className="btn btn--go btn--block" disabled={!!blockReason} onClick={onJoin}>
            Ich komm mit
          </button>
        ) : (
          <button type="button" className="btn btn--ink btn--block" disabled={!!blockReason} onClick={onJoin}>
            Auf die Warteliste
          </button>
        )}
      </>
    );
  }

  return (
    <>
      <div className="mt-bar">{content}</div>
      {cancel && (
        <Confirm
          title="Absagen?"
          text={m.waitlistIds.length > 0 ? "Dein Platz geht an die nächste Person auf der Warteliste." : "Dein Platz wird wieder frei."}
          confirmLabel="Ja, absagen"
          onConfirm={onCancel}
          onClose={closeCancel}
        />
      )}
    </>
  );
}

// ---------- Treffen im Detail ----------

export function MeetupScreen({ id }: { id: Id }) {
  const app = useApp();
  const state = useAppState();
  const world = useWorld();
  const now = useNow();
  const nav = useNav();
  const toast = useToast();
  const [menu, setMenu] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  const closeCheckIn = useCallback(() => setCheckInOpen(false), []);

  const m = world.meetups[id];
  if (!m) {
    return (
      <>
        <TopBar />
        <div className="scroll">
          <Empty
            title="Dieses Treffen gibt es nicht mehr."
            action={
              <button type="button" className="btn btn--ink" onClick={nav.pop}>
                Zurück
              </button>
            }
          >
            Andere Treffen findest du unter Entdecken.
          </Empty>
        </div>
      </>
    );
  }

  const start = new Date(m.start);
  const end = new Date(start.getTime() + m.durationMin * MIN);
  const role = meetupRole(m, ME);
  const host = world.users[m.hostId];
  const place = m.placeId ? world.places[m.placeId] : undefined;
  const group = m.groupId ? world.groups[m.groupId] : undefined;
  const reels = world.reels.filter((r) => r.meetupId === id);

  const known = (ids: Id[]): User[] => ids.map((uid) => world.users[uid]).filter((u): u is User => !!u);
  // Die Leitung steht zuoberst.
  const attendees = known([...m.attendeeIds].sort((a, b) => Number(b === m.hostId) - Number(a === m.hostId)));
  const waiting = known(m.waitlistIds);
  const others = [...m.attendeeIds, ...m.waitlistIds].filter((uid) => uid !== ME);
  const metNobody = others.length > 0 && !others.some((uid) => state.met.includes(uid));

  const openCompose = () => {
    setCheckInOpen(false);
    nav.push({ name: "compose", meetupId: id });
  };

  const onDelete = () => {
    deleteMeetup(app, id);
    nav.pop();
    toast("Treffen gelöscht.");
  };

  const copyRega = async () => {
    try {
      await navigator.clipboard.writeText("1414");
      toast("1414 kopiert.");
    } catch {
      toast("Kopieren geht hier nicht. Die Nummer der Rega ist 1414.");
    }
  };

  return (
    <>
      <TopBar right={role === "leitung" ? <IconButton icon="more" label="Mehr" onClick={() => setMenu(true)} /> : undefined} />
      <div className="scroll">
        {m.cover && (
          <div className="mt-cover">
            <MediaStill media={m.cover} />
          </div>
        )}
        <header className="mt-head">
          <p className="eyebrow">{interestLabel(m.interest)}</p>
          <h1 className="h1">{m.title}</h1>
        </header>

        <WhenBlock start={start} end={end} now={now} />

        <div className="rows mt-facts">
          <Fact icon={<span className="dot" />} label="Treffpunkt">
            {m.meetPoint}
          </Fact>
          <Fact icon={<Icon name="pin" />} label="Ort" onClick={place ? () => nav.push({ name: "place", id: place.id }) : undefined}>
            {m.placeName}
          </Fact>
          <Fact icon={<LevelGlyph level={m.level} />} label="Niveau">
            {LEVEL_LABEL[m.level]}
          </Fact>
          <Fact icon={<SeatsGlyph taken={m.attendeeIds.length} capacity={m.capacity} />} label="Plätze">
            {seatsText(m)}
          </Fact>
          {m.travel && (
            <Fact icon={<RouteGlyph />} label="Anreise">
              {m.travel}
            </Fact>
          )}
          {group && (
            <Fact icon={<Icon name="gruppen" />} label="Gruppe" onClick={() => nav.push({ name: "group", id: group.id })}>
              {group.name}
            </Fact>
          )}
        </div>

        {m.material.length > 0 && (
          <section className="section">
            <h2 className="h2 mt-h">Mitnehmen</h2>
            <ul className="chips mt-chips">
              {m.material.map((item, i) => (
                <li key={`${i}:${item}`} className="chip">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        )}

        {host && (m.note || host.id !== ME) && (
          <section className="section">
            <h2 className="vh">Leitung</h2>
            <div className="rows">
              {m.note && <p className="mt-note">{m.note}</p>}
              <Person
                user={host}
                sub={host.verifiedHost ? "Leitung · Ausweis geprüft" : "Leitung"}
                end={host.verifiedHost ? <Icon name="shield" size={20} /> : undefined}
              />
            </div>
          </section>
        )}

        <section className="section">
          <div className="section__head">
            <h2 className="h2">Wer kommt</h2>
            <span className="meta num">
              {m.attendeeIds.length} von {m.capacity}
            </span>
          </div>
          <div className="rows">
            {attendees.map((u) => (
              <Person key={u.id} user={u} sub={u.id === m.hostId ? "Leitung" : undefined} />
            ))}
          </div>
          {waiting.length > 0 && (
            <>
              <h3 className="eyebrow mt-sub">Warteliste</h3>
              <div className="rows">
                {waiting.map((u) => (
                  <Person key={u.id} user={u} />
                ))}
              </div>
            </>
          )}
          {metNobody && <p className="small mt-hint">Fotos siehst du nach dem Treffen.</p>}
        </section>

        {reels.length > 0 && (
          <section className="section">
            <h2 className="h2 mt-h">Reels vom Treffen</h2>
            <ReelGrid reels={reels} title={m.title} />
          </section>
        )}

        <div className="mt-rega">
          <p className="small">
            Notfall in den Bergen: Rega <span className="mt-rega__num">1414</span>
          </p>
          <IconButton icon="copy" label="Nummer 1414 kopieren" onClick={copyRega} />
        </div>
      </div>

      <ActionBar meetup={m} now={now} onCheckIn={() => setCheckInOpen(true)} onCompose={openCompose} />

      {checkInOpen && <CheckInSheet meetup={m} now={now} onClose={closeCheckIn} onCompose={openCompose} />}

      {menu && (
        <Sheet title="Dein Treffen" onClose={closeMenu}>
          <p className="meta">Löschst du das Treffen, fällt es für alle weg, die zugesagt haben. Das lässt sich nicht zurücknehmen.</p>
          <div className="mt-sheet__actions">
            <button type="button" className="btn btn--ink btn--block" onClick={onDelete}>
              <Icon name="trash" size={20} />
              Treffen löschen
            </button>
            <button type="button" className="btn btn--quiet btn--block" onClick={closeMenu}>
              Abbrechen
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}

// ---------- Neues Treffen ----------

/** Eigene Orte bekommen die Koordinaten von Chur. */
const CHUR = { lat: 46.8508, lon: 9.5306 };
const OWN_PLACE = "";
const DURATION_STEP = 30;
const DURATION_MIN = 30;
const DURATION_MAX = 600;

const LEVEL_OPTIONS: { value: Level; label: string }[] = [
  { value: 1, label: LEVEL_SHORT[1] },
  { value: 2, label: LEVEL_SHORT[2] },
  { value: 3, label: LEVEL_SHORT[3] },
];

const LEVEL_HINT: Record<Level, string> = {
  1: "Für alle, die es zum ersten Mal machen.",
  2: "Für alle, die es regelmässig machen.",
  3: "Für alle, die es anderen zeigen können.",
};

interface FormErrors {
  title?: string;
  start?: string;
  place?: string;
  meetPoint?: string;
}

function parseStart(date: string, time: string): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})/.exec(time);
  if (!d || !t) return null;
  const out = new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(t[1]), Number(t[2]));
  return Number.isNaN(out.getTime()) ? null : out;
}

/**
 * Wie `Field`, aber ohne `<label>`: Um mehrere Knöpfe gelegt, würde ein
 * Label jeden Tipp auf den Text an den ersten Knopf weitergeben.
 */
function FieldGroup({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="field">
      <span className="field__label">{label}</span>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </div>
  );
}

export function NewMeetupScreen({ groupId, placeId }: { groupId?: Id; placeId?: Id }) {
  const app = useApp();
  const state = useAppState();
  const world = useWorld();
  const now = useNow();
  const nav = useNav();
  const toast = useToast();

  const group = groupId ? world.groups[groupId] : undefined;
  const places = Object.values(world.places).sort((a, b) => a.name.localeCompare(b.name, "de"));
  const myInterests = INTERESTS.filter((i) => state.me.interests.includes(i.id));
  const otherInterests = INTERESTS.filter((i) => !state.me.interests.includes(i.id));

  const [title, setTitle] = useState("");
  const [interest, setInterest] = useState<InterestId>(() => group?.interest ?? myInterests[0]?.id ?? INTERESTS[0].id);
  const [date, setDate] = useState(() => dayKey(nextWeekday(app.clock(), 5, 9, 0)));
  const [time, setTime] = useState("09:00");
  const [durationMin, setDurationMin] = useState(120);
  const [placeChoice, setPlaceChoice] = useState<Id>(() => (placeId && world.places[placeId] ? placeId : OWN_PLACE));
  const [ownPlace, setOwnPlace] = useState("");
  const [meetPoint, setMeetPoint] = useState("");
  const [level, setLevel] = useState<Level>(1);
  const [capacity, setCapacity] = useState(6);
  const [material, setMaterial] = useState("");
  const [travel, setTravel] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const ownPlaceRef = useRef<HTMLInputElement>(null);
  const meetPointRef = useRef<HTMLInputElement>(null);

  const clear = (key: keyof FormErrors) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  const start = parseStart(date, time);
  const examples = INTERESTS.find((i) => i.id === interest)?.examples;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const place = placeChoice === OWN_PLACE ? undefined : world.places[placeChoice];
    const next: FormErrors = {};
    if (!title.trim()) next.title = "Gib dem Treffen einen Titel.";
    if (!start) next.start = "Wähle ein Datum und eine Uhrzeit.";
    else if (start.getTime() <= app.clock().getTime()) next.start = "Der Start liegt in der Vergangenheit.";
    if (!place && !ownPlace.trim()) next.place = "Gib dem Ort einen Namen.";
    if (!meetPoint.trim()) next.meetPoint = "Der Treffpunkt fehlt. Wo genau findet ihr euch?";
    setErrors(next);

    if (!start || next.title || next.start || next.place || next.meetPoint) {
      const first = next.title ? titleRef : next.start ? dateRef : next.place ? ownPlaceRef : meetPointRef;
      first.current?.focus();
      return;
    }

    const m = createMeetup(app, {
      title,
      interest,
      start,
      durationMin,
      placeId: place?.id,
      placeName: place ? place.name : ownPlace,
      meetPoint,
      lat: place ? place.lat : CHUR.lat,
      lon: place ? place.lon : CHUR.lon,
      level,
      material: material.split(","),
      capacity,
      travel,
      note,
      groupId: group?.id,
    });
    nav.replace({ name: "meetup", id: m.id });
    toast("Treffen angelegt. Du leitest es.");
  };

  return (
    <>
      <TopBar title="Neues Treffen" />
      <form className="mt-form" onSubmit={submit} noValidate>
        <div className="scroll">
          {group && <p className="meta mt-form__for">Für die Gruppe «{group.name}».</p>}

          <Field label="Titel" error={errors.title}>
            <input
              ref={titleRef}
              className="input"
              type="text"
              value={title}
              maxLength={60}
              placeholder="Feierabendrunde am Rhein"
              aria-invalid={errors.title ? true : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                clear("title");
              }}
            />
          </Field>

          <Field label="Interesse" hint={examples ? `Zum Beispiel: ${examples}` : undefined}>
            <select
              className="select"
              value={interest}
              onChange={(e) => {
                const picked = INTERESTS.find((i) => i.id === e.target.value);
                if (picked) setInterest(picked.id);
              }}
            >
              {myInterests.length > 0 ? (
                <>
                  <optgroup label="Deine Interessen">
                    {myInterests.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Weitere">
                    {otherInterests.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.label}
                      </option>
                    ))}
                  </optgroup>
                </>
              ) : (
                INTERESTS.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))
              )}
            </select>
          </Field>

          <div className="mt-form__when">
            <Field label="Datum">
              <input
                ref={dateRef}
                className="input"
                type="date"
                value={date}
                min={dayKey(now)}
                aria-invalid={errors.start ? true : undefined}
                onChange={(e) => {
                  setDate(e.target.value);
                  clear("start");
                }}
              />
            </Field>
            <Field label="Uhrzeit">
              <input
                className="input"
                type="time"
                value={time}
                aria-invalid={errors.start ? true : undefined}
                onChange={(e) => {
                  setTime(e.target.value);
                  clear("start");
                }}
              />
            </Field>
            {errors.start && (
              <p className="field__error mt-form__error" role="alert">
                {errors.start}
              </p>
            )}
          </div>

          <FieldGroup label="Dauer" hint={start ? `Bis ${fmtTime(new Date(start.getTime() + durationMin * MIN))} Uhr.` : undefined}>
            <div className="stepper" role="group" aria-label="Dauer">
              <IconButton
                icon="minus"
                label="Dauer: 30 Minuten kürzer"
                onClick={() => setDurationMin((v) => Math.max(DURATION_MIN, v - DURATION_STEP))}
              />
              <span className="stepper__value mt-form__dur" aria-live="polite">
                {fmtDuration(durationMin)}
              </span>
              <IconButton
                icon="plus"
                label="Dauer: 30 Minuten länger"
                onClick={() => setDurationMin((v) => Math.min(DURATION_MAX, v + DURATION_STEP))}
              />
            </div>
          </FieldGroup>

          <Field label="Ort">
            <select
              className="select"
              value={placeChoice}
              onChange={(e) => {
                setPlaceChoice(e.target.value);
                clear("place");
              }}
            >
              <option value={OWN_PLACE}>Eigener Ort</option>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>

          {placeChoice === OWN_PLACE && (
            <Field label="Name des Orts" error={errors.place}>
              <input
                ref={ownPlaceRef}
                className="input"
                type="text"
                value={ownPlace}
                maxLength={40}
                placeholder="Quaderwiese, Chur"
                aria-invalid={errors.place ? true : undefined}
                onChange={(e) => {
                  setOwnPlace(e.target.value);
                  clear("place");
                }}
              />
            </Field>
          )}

          <Field label="Treffpunkt" hint="Die Stelle, an der ihr euch findet." error={errors.meetPoint}>
            <input
              ref={meetPointRef}
              className="input"
              type="text"
              value={meetPoint}
              maxLength={80}
              placeholder="Bahnhof Chur, Gleis 1"
              aria-invalid={errors.meetPoint ? true : undefined}
              onChange={(e) => {
                setMeetPoint(e.target.value);
                clear("meetPoint");
              }}
            />
          </Field>

          <FieldGroup label="Niveau" hint={LEVEL_HINT[level]}>
            <Segmented<Level> label="Niveau" value={level} options={LEVEL_OPTIONS} onChange={setLevel} />
          </FieldGroup>

          <FieldGroup label="Plätze" hint={`Höchstens ${GROUP_MAX_MEMBERS}, damit alle miteinander reden können. Du zählst mit.`}>
            <Stepper label="Plätze" value={capacity} min={2} max={GROUP_MAX_MEMBERS} onChange={setCapacity} />
          </FieldGroup>

          <Field label="Mitnehmen" hint="Mehrere Dinge trennst du mit Komma.">
            <input
              className="input"
              type="text"
              value={material}
              maxLength={200}
              placeholder="Laufschuhe, Trinkflasche"
              onChange={(e) => setMaterial(e.target.value)}
            />
          </Field>

          <Field label="Anreise" hint="Freiwillig. Zug, Postauto oder Fahrgemeinschaft.">
            <input
              className="input"
              type="text"
              value={travel}
              maxLength={80}
              placeholder="Zug ab Chur 08:26"
              onChange={(e) => setTravel(e.target.value)}
            />
          </Field>

          <Field label="Notiz" hint="Freiwillig. Was die anderen vorher wissen sollten.">
            <textarea className="textarea" value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>

        <div className="mt-bar mt-bar--last">
          <button type="submit" className="btn btn--ink btn--block">
            Treffen anlegen
          </button>
        </div>
      </form>
    </>
  );
}
