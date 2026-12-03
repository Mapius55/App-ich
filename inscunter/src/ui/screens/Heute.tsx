// Heute: eine Einladung, die nächste Abmachung und das Wochenende.

import { useEffect, useMemo } from "react";
import type { Meetup } from "../../domain/types";
import { ME } from "../../domain/types";
import { LEVEL_SHORT, WEEKDAYS_LONG, WEEKDAYS_SHORT, interestLabel } from "../../domain/interests";
import { dailyInvitation, invitationFit, isUpcoming, meetupRole } from "../../domain/rules";
import { addDays, countdown, dayKey, fmtDate, fmtTime, fmtWhen, weekdayIndex, weekendDays } from "../../domain/time";
import { join, postponeInvitation, rememberInvitation, undoPostpone } from "../../app/actions";
import { myMeetups, unreadTotal, upcomingMeetups } from "../../app/world";
import { useApp, useAppState, useNav, useNow, useToast, useWorld } from "../context";
import { IconButton, MediaStill, MeetupRow, ScreenTime, Wordmark, meetupPlacesText } from "../kit";
import "../styles/heute.css";

function CountdownBig({ target, now }: { target: Date; now: Date }) {
  const c = countdown(target, now);
  if (c.past) return <span className="hx-count__word">Läuft gerade</span>;
  const parts: [number, string][] =
    c.days > 0
      ? [
          [c.days, c.days === 1 ? "Tag" : "Tage"],
          [c.hours, "Std."],
        ]
      : c.hours > 0
        ? [
            [c.hours, "Std."],
            [c.minutes, "Min."],
          ]
        : [[c.minutes, "Min."]];
  return (
    <>
      {parts.map(([n, unit]) => (
        <span key={unit} className="hx-count__part">
          <span className="hx-count__n num">{n}</span>
          <span className="hx-count__u">{unit}</span>
        </span>
      ))}
    </>
  );
}

export function HeuteScreen() {
  const app = useApp();
  const world = useWorld();
  const state = useAppState();
  const nav = useNav();
  const toast = useToast();
  const now = useNow(30_000);

  const me = world.users[ME];
  const today = dayKey(now);
  const upcoming = useMemo(() => upcomingMeetups(world, now), [world, now]);
  const mine = useMemo(() => myMeetups(world, now), [world, now]);
  const unread = unreadTotal(world, state, now);

  // Die eine Einladung des Tages: einmal gewählt, bleibt sie bis morgen.
  const stored = state.invitation.day === today ? state.invitation.meetupId : undefined;
  const fresh = useMemo(
    () => (stored === undefined ? (dailyInvitation(upcoming, me, now)?.meetup ?? null) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stored, today],
  );
  useEffect(() => {
    if (stored === undefined) rememberInvitation(app, fresh?.id ?? null);
  }, [app, stored, fresh]);

  const invitedId = stored === undefined ? fresh?.id : stored;
  const candidate = invitedId ? world.meetups[invitedId] : undefined;
  const invited = candidate && isUpcoming(candidate, now) ? candidate : undefined;
  const invitedRole = invited ? meetupRole(invited, ME) : undefined;
  const postponed = !!invited && state.postponed.day === today && state.postponed.meetupIds.includes(invited.id);

  const next = mine[0];
  const [fr, sa, so] = weekendDays(now);
  const weekend = [fr, sa, so].map((day) => ({
    day,
    list: upcoming.filter((m) => dayKey(new Date(m.start)) === dayKey(day)),
  }));
  const before = upcoming.filter((m) => new Date(m.start).getTime() < fr.getTime());
  const after = upcoming.filter((m) => new Date(m.start).getTime() >= addDays(so, 1).getTime()).slice(0, 4);

  const open = (m: Meetup) => nav.push({ name: "meetup", id: m.id });

  const say = (m: Meetup) => {
    const result = join(app, m.id);
    if (!result.ok) return toast(result.reason);
    if (result.role === "warteliste") return toast("Du stehst auf der Warteliste. Wird ein Platz frei, rückst du nach.");
    toast("Du bist dabei. Bis dann.", { action: { label: "Ansehen", run: () => open(m) } });
  };

  return (
    <>
      <header className="topbar topbar--home">
        <Wordmark />
        <span className="topbar__spacer" />
        <ScreenTime />
        <IconButton icon="chat" label={unread > 0 ? `Nachrichten, ${unread} ungelesen` : "Nachrichten"} dot={unread > 0} onClick={() => nav.push({ name: "messages" })} />
      </header>

      <div className="scroll">
        <p className="eyebrow hx-date">
          {WEEKDAYS_LONG[weekdayIndex(now)]}, {fmtDate(now)}
        </p>
        <h1 className="h1">Hoi {me.name.split(" ")[0]}.</h1>

        {next && (
          <button type="button" className="hx-next" onClick={() => open(next)}>
            <span className="eyebrow hx-next__label">
              <span className="dot" /> {next.hostId === ME ? "Du leitest" : "Du bist dabei"}
            </span>
            <span className="hx-count" aria-label={`Beginnt ${fmtWhen(new Date(next.start), now)}`}>
              <CountdownBig target={new Date(next.start)} now={now} />
            </span>
            <span className="hx-next__title">{next.title}</span>
            <span className="meta">
              {fmtWhen(new Date(next.start), now)} · {next.meetPoint}
            </span>
          </button>
        )}
        {mine.length > 1 && (
          <div className="rows hx-more">
            {mine.slice(1, 4).map((m) => (
              <MeetupRow key={m.id} meetup={m} />
            ))}
          </div>
        )}

        <section className="section" aria-labelledby="hx-inv-title">
          <div className="section__head">
            <h2 className="h2" id="hx-inv-title">
              Deine Einladung für heute
            </h2>
          </div>

          {!invited && (
            <div className="card">
              <div className="card__body">
                <p className="h3">Heute passt nichts genau zu dir.</p>
                <p className="meta hx-gap">Schau auf die Karte oder schlag selbst etwas vor.</p>
                <div className="hx-inv__actions">
                  <button type="button" className="btn btn--ink" onClick={() => nav.go("entdecken")}>
                    Zur Karte
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={() => nav.push({ name: "newMeetup" })}>
                    Treffen vorschlagen
                  </button>
                </div>
              </div>
            </div>
          )}

          {invited && postponed && (
            <div className="card">
              <div className="card__body">
                <p className="h3">Auf später verschoben.</p>
                <p className="meta hx-gap">Morgen kommt eine neue Einladung. Es gibt immer nur eine pro Tag.</p>
                <button
                  type="button"
                  className="btn btn--quiet btn--small"
                  onClick={() => undoPostpone(app, invited.id)}
                >
                  Doch ansehen
                </button>
              </div>
            </div>
          )}

          {invited && !postponed && (invitedRole === "frei" || invitedRole === "voll") && (
            <article className="card hx-inv">
              <button type="button" className="hx-inv__open" onClick={() => open(invited)} aria-label={`${invited.title}, ${fmtWhen(new Date(invited.start), now)}. Alles zum Treffen`}>
                {invited.cover && (
                  <span className="hx-inv__cover">
                    <MediaStill media={invited.cover} />
                  </span>
                )}
                <span className="hx-inv__body">
                  <span className="hx-inv__when">
                    <span className="hx-inv__wd">{WEEKDAYS_SHORT[weekdayIndex(new Date(invited.start))]}</span>
                    <span className="hx-inv__date">
                      {fmtDate(new Date(invited.start))}
                      <br />
                      <span className="num">{fmtTime(new Date(invited.start))} Uhr</span>
                    </span>
                  </span>
                  <span className="hx-inv__title">{invited.title}</span>
                  <span className="meta">
                    {invited.placeName} · {LEVEL_SHORT[invited.level]} · mit {world.users[invited.hostId]?.name.split(" ")[0]}
                  </span>
                  <span className="chips hx-inv__why">
                    {invitationFit(invited, me).reasons.map((r) => (
                      <span key={r} className="chip chip--line">
                        {r}
                      </span>
                    ))}
                  </span>
                </span>
              </button>
              <div className="hx-inv__actions hx-inv__actions--card">
                <button type="button" className="btn btn--go" onClick={() => say(invited)}>
                  {invitedRole === "voll" ? "Auf die Warteliste" : "Ich komm mit"}
                </button>
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={() => {
                    postponeInvitation(app, invited.id);
                    toast("Verschoben. Morgen kommt eine neue Einladung.", { action: { label: "Rückgängig", run: () => undoPostpone(app, invited.id) } });
                  }}
                >
                  Später
                </button>
              </div>
            </article>
          )}

          {invited && !postponed && invitedRole !== "frei" && invitedRole !== "voll" && (
            <div className="card">
              <div className="card__body">
                <p className="h3">
                  {invitedRole === "warteliste" ? "Du stehst auf der Warteliste." : "Für heute ist alles abgemacht."}
                </p>
                <p className="meta hx-gap">
                  {invited.title}, {fmtWhen(new Date(invited.start), now)}. Morgen kommt eine neue Einladung.
                </p>
                <button type="button" className="btn btn--quiet btn--small" onClick={() => open(invited)}>
                  Zum Treffen
                </button>
              </div>
            </div>
          )}
        </section>

        {before.length > 0 && (
          <section className="section" aria-labelledby="hx-before">
            <div className="section__head">
              <h2 className="h2" id="hx-before">
                Vor dem Wochenende
              </h2>
            </div>
            <div className="rows">
              {before.map((m) => (
                <MeetupRow key={m.id} meetup={m} />
              ))}
            </div>
          </section>
        )}

        <section className="section" aria-labelledby="hx-weekend">
          <div className="section__head">
            <h2 className="h2" id="hx-weekend">
              Dieses Wochenende
            </h2>
            <button type="button" className="btn btn--plain btn--small" onClick={() => nav.go("entdecken")}>
              Karte
            </button>
          </div>
          <div className="hx-days">
            {weekend.map(({ day, list }) => (
              <div key={dayKey(day)} className="hx-day" data-today={dayKey(day) === today}>
                <div className="hx-day__head">
                  <span className="hx-day__wd" aria-hidden="true">
                    {WEEKDAYS_SHORT[weekdayIndex(day)]}
                  </span>
                  <span className="vh">{WEEKDAYS_LONG[weekdayIndex(day)]}</span>
                  <span className="hx-day__date num">
                    {day.getDate()}.{day.getMonth() + 1}.
                  </span>
                </div>
                <div className="hx-day__list">
                  {list.length === 0 && <p className="small hx-day__none">Noch nichts geplant.</p>}
                  {list.map((m) => {
                    const dabei = m.hostId === ME || m.attendeeIds.includes(ME);
                    return (
                      <button key={m.id} type="button" className="hx-item" onClick={() => open(m)}>
                        <span className="hx-item__time num">{fmtTime(new Date(m.start))}</span>
                        <span className="hx-item__main">
                          <span className="hx-item__title">{m.title}</span>
                          <span className="hx-item__sub">
                            {dabei ? (
                              <>
                                <span className="dot" /> Du bist dabei
                              </>
                            ) : (
                              `${interestLabel(m.interest)} · ${m.placeName} · ${meetupPlacesText(m)}`
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {after.length > 0 && (
          <section className="section" aria-labelledby="hx-after">
            <div className="section__head">
              <h2 className="h2" id="hx-after">
                Danach
              </h2>
            </div>
            <div className="rows">
              {after.map((m) => (
                <MeetupRow key={m.id} meetup={m} />
              ))}
            </div>
          </section>
        )}

        <div className="hx-end">
          <button type="button" className="btn btn--quiet btn--block" onClick={() => nav.push({ name: "newMeetup" })}>
            Selbst ein Treffen vorschlagen
          </button>
          <p className="small hx-end__line">Das ist alles für heute. Bis dann.</p>
        </div>
      </div>
    </>
  );
}
