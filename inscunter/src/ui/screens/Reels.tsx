// Reels: ein Reel pro Bildschirm, von einem zum nächsten wischen.
// Der Feed zeigt, was heute war, und hört dann auf.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { Id, Media, Meetup, Reel } from "../../domain/types";
import { ME } from "../../domain/types";
import { LEVEL_SHORT, WEEKDAYS_SHORT } from "../../domain/interests";
import {
  FEED_SOURCE_LABEL,
  REEL_MAX_SECONDS,
  isQuietHour,
  isUpcoming,
  meetupRole,
  todaysFeed,
  type FeedSource,
} from "../../domain/rules";
import { DAY, fmtStamp, fmtTime, fmtWhen, weekdayIndex } from "../../domain/time";
import { comeWith, deleteReel, join, like, setSettings, toggleFollow, toggleLike } from "../../app/actions";
import { myGroups } from "../../app/world";
import { useApp, useAppState, useMediaUrl, useNav, useNow, usePosterUrl, useToast, useWorld } from "../context";
import { Avatar, Confirm, DayBlock, Icon, IconButton, Mark, Sheet, meetupPlacesText } from "../kit";
import "../styles/reels.css";

const PHOTO_SECONDS = 5;

interface PagerItem {
  reel: Reel;
  source?: FeedSource;
}

type SheetState = { kind: "join" | "more" | "delete"; reel: Reel } | null;

function stampTime(d: Date, now: Date): string {
  if (now.getTime() - d.getTime() < 6 * DAY) return fmtStamp(d);
  return `${d.getDate()}.${d.getMonth() + 1}.${String(d.getFullYear()).slice(2)}`;
}

function shortWhen(m: Meetup): string {
  const d = new Date(m.start);
  return `${WEEKDAYS_SHORT[weekdayIndex(d)]} ${fmtTime(d)}`;
}

// ---------- ein Bild oder Video ----------

function SlideMedia({
  media,
  shown,
  load,
  playing,
  muted,
  loop,
  onEnded,
}: {
  media: Media;
  shown: boolean;
  load: boolean;
  playing: boolean;
  muted: boolean;
  loop: boolean;
  onEnded: () => void;
}) {
  const url = useMediaUrl(load || media.kind === "photo" ? media : undefined);
  const poster = usePosterUrl(media);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = muted;
    if (playing && shown) {
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
  }, [playing, shown, muted, url]);

  useEffect(() => {
    const v = video.current;
    if (v && !shown) v.currentTime = 0;
  }, [shown]);

  if (media.kind === "photo") {
    return url ? <img className="reel__media" data-shown={shown} src={url} alt="" decoding="async" /> : <span className="reel__media" data-shown={shown} />;
  }
  return (
    <video
      ref={video}
      className="reel__media"
      data-shown={shown}
      src={load ? url : undefined}
      poster={poster}
      muted
      playsInline
      loop={loop}
      preload={load ? "auto" : "none"}
      onEnded={onEnded}
      onTimeUpdate={(e) => {
        // Ein Reel zeigt höchstens 30 Sekunden.
        const v = e.currentTarget;
        if (v.currentTime >= REEL_MAX_SECONDS) {
          if (loop) v.currentTime = 0;
          else onEnded();
        }
      }}
    />
  );
}

// ---------- ein Reel ----------

function ReelView({
  item,
  active,
  near,
  muted,
  held,
  onMuted,
  onSheet,
}: {
  item: PagerItem;
  active: boolean;
  near: boolean;
  muted: boolean;
  held: boolean;
  onMuted: (m: boolean) => void;
  onSheet: (s: SheetState) => void;
}) {
  const { reel, source } = item;
  const app = useApp();
  const world = useWorld();
  const state = useAppState();
  const nav = useNav();
  const toast = useToast();
  const now = useNow(60_000);

  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [burst, setBurst] = useState<{ x: number; y: number; key: number } | null>(null);
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const count = reel.slides.length;
  const multi = count > 1;
  const index = Math.min(slide, count - 1);
  const media = reel.slides[index];
  const isVideoSlide = media.kind === "video";
  const author = world.users[reel.authorId];
  const mine = reel.authorId === ME;
  const liked = state.liked.includes(reel.id);
  const following = state.following.includes(reel.authorId);
  const taken = new Date(reel.takenAt);

  const linked = reel.meetupId ? world.meetups[reel.meetupId] : undefined;
  const meetup = linked && isUpcoming(linked, now) ? linked : undefined;
  const role = meetup ? meetupRole(meetup, ME) : undefined;
  const asked = state.comeWith.includes(reel.id);

  const running = active && !held && !paused;

  useEffect(() => {
    if (!active) {
      setPaused(false);
      setSlide(0);
    }
  }, [active]);

  useEffect(() => () => clearTimeout(tapTimer.current), []);

  const prev = () => setSlide((s) => Math.max(0, Math.min(s, count - 1) - 1));
  const next = () => setSlide((s) => Math.min(count - 1, s + 1));

  // Fotos in einem mehrteiligen Reel laufen von selbst weiter, bis zum letzten.
  useEffect(() => {
    if (!running || !multi || isVideoSlide || index >= count - 1) return;
    const t = setTimeout(next, PHOTO_SECONDS * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, multi, isVideoSlide, index, count]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, count]);

  const onTap = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const t = performance.now();
    if (t - lastTap.current < 300) {
      // Doppeltipp: Herz
      clearTimeout(tapTimer.current);
      lastTap.current = 0;
      like(app, reel.id);
      setBurst({ x, y, key: t });
      return;
    }
    lastTap.current = t;
    const share = x / rect.width;
    tapTimer.current = setTimeout(() => {
      if (multi && share < 0.3) prev();
      else if (multi && share > 0.7) next();
      else if (isVideoSlide) setPaused((p) => !p);
    }, 300);
  };

  const onComeWith = () => {
    if (meetup) {
      if (role === "frei" || role === "voll") onSheet({ kind: "join", reel });
      else nav.push({ name: "meetup", id: meetup.id });
      return;
    }
    comeWith(app, reel.id);
    toast(`Deine Anfrage ist bei ${author?.name.split(" ")[0] ?? "der Leitung"}. Entsteht ein Treffen, erfährst du es.`);
  };

  let cta: ReactNode = null;
  if (meetup && (role === "frei" || role === "voll")) {
    cta = (
      <button type="button" className="btn btn--go btn--block reel__go" onClick={onComeWith}>
        <span>{role === "voll" ? "Auf die Warteliste" : "Ich komm mit"}</span>
        <span className="reel__go-when num">{shortWhen(meetup)}</span>
      </button>
    );
  } else if (meetup) {
    cta = (
      <button type="button" className="btn btn--onmedia btn--block reel__go" onClick={onComeWith}>
        <span className="dot" />
        <span>{role === "warteliste" ? "Auf der Warteliste" : role === "leitung" ? "Du leitest das Treffen" : "Du bist dabei"}</span>
        <span className="reel__go-when num">{shortWhen(meetup)}</span>
      </button>
    );
  } else if (!mine) {
    cta = (
      <button type="button" className="btn btn--onmedia btn--block reel__go" onClick={onComeWith} disabled={asked}>
        {asked ? (
          <>
            <Icon name="check" size={20} /> Angefragt
          </>
        ) : (
          "Ich komm mit"
        )}
      </button>
    );
  }

  return (
    <article className="reel" aria-label={`Reel von ${author?.name ?? "Unbekannt"}: ${reel.caption}`}>
      {reel.slides.map((m, i) =>
        near || i === 0 ? (
          <SlideMedia
            key={i}
            media={m}
            shown={i === index}
            load={near}
            playing={running}
            muted={muted}
            loop={!multi}
            onEnded={next}
          />
        ) : null,
      )}
      <div className="reel__scrim reel__scrim--top" />
      <div className="reel__scrim reel__scrim--bottom" />

      <div className="reel__tap" onClick={onTap} />

      {burst && (
        <span className="reel__burst" key={burst.key} style={{ left: burst.x, top: burst.y }} onAnimationEnd={() => setBurst(null)}>
          <Icon name="heart" size={96} filled />
        </span>
      )}

      {paused && isVideoSlide && (
        <span className="reel__paused" aria-hidden="true">
          <Icon name="play" size={56} filled />
        </span>
      )}

      {multi && (
        <div className="reel__segs" aria-hidden="true">
          {reel.slides.map((_, i) => (
            <span key={i} className="reel__seg" data-state={i < index ? "done" : i === index ? "now" : "todo"}>
              {i === index && (
                <i
                  key={`${index}:${running}`}
                  data-run={running && !isVideoSlide && index < count - 1}
                  data-full={isVideoSlide || index === count - 1}
                  style={{ animationDuration: `${PHOTO_SECONDS}s` }}
                />
              )}
            </span>
          ))}
        </div>
      )}

      <div className="reel__foot">
        <div className="reel__row">
          <div className="reel__info">
            {source && <p className="reel__source">{FEED_SOURCE_LABEL[source]}</p>}
            <div className="reel__author">
              <button
                type="button"
                className="reel__who"
                onClick={() => (mine ? nav.go("ich") : nav.push({ name: "user", id: reel.authorId }))}
              >
                <Avatar user={author} size={36} />
                <span>{mine ? "Du" : (author?.name ?? "Unbekannt")}</span>
              </button>
              {!mine && !following && (
                <button
                  type="button"
                  className="reel__follow"
                  onClick={() => {
                    toggleFollow(app, reel.authorId);
                    toast(`Du folgst ${author?.name.split(" ")[0] ?? ""}.`);
                  }}
                >
                  Folgen
                </button>
              )}
            </div>
            {reel.caption && <p className="reel__caption">{reel.caption}</p>}
            {reel.placeId ? (
              <button type="button" className="stamp reel__stamp" onClick={() => nav.push({ name: "place", id: reel.placeId as Id })}>
                <Icon name="pin" size={14} />
                {reel.placeName} · {stampTime(taken, now)}
              </button>
            ) : (
              <span className="stamp reel__stamp">
                {reel.placeName ? `${reel.placeName} · ` : ""}
                {stampTime(taken, now)}
              </span>
            )}
          </div>

          <div className="reel__rail">
            <button
              type="button"
              className="reel__act"
              aria-pressed={liked}
              aria-label={liked ? `Gefällt dir. ${reel.likes} Herzen` : `Herz geben. ${reel.likes} Herzen`}
              onClick={() => toggleLike(app, reel.id)}
            >
              <Icon name="heart" size={30} filled={liked} />
              <span className="num">{reel.likes}</span>
            </button>
            {isVideoSlide && (
              <button type="button" className="reel__act" aria-label={muted ? "Ton einschalten" : "Ton ausschalten"} onClick={() => onMuted(!muted)}>
                <Icon name={muted ? "mute" : "sound"} size={28} />
              </button>
            )}
            <button type="button" className="reel__act" aria-label="Mehr" onClick={() => onSheet({ kind: "more", reel })}>
              <Icon name="more" size={28} />
            </button>
          </div>
        </div>
        {cta}
      </div>

      {multi && (
        <span className="vh" aria-live="polite">
          Bild {index + 1} von {count}
        </span>
      )}
    </article>
  );
}

// ---------- von Reel zu Reel ----------

function ReelPager({
  items,
  active,
  startIndex = 0,
  focusId,
  onFocused,
  top,
  end,
}: {
  items: PagerItem[];
  active: boolean;
  startIndex?: number;
  focusId?: Id | null;
  onFocused?: () => void;
  top: (current: number) => ReactNode;
  end?: ReactNode;
}) {
  const app = useApp();
  const world = useWorld();
  const nav = useNav();
  const toast = useToast();
  const now = useNow(60_000);
  const pager = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [current, setCurrent] = useState(startIndex);
  const [muted, setMuted] = useState(true);
  const [sheet, setSheet] = useState<SheetState>(null);

  useLayoutEffect(() => {
    const el = pager.current;
    if (el && startIndex > 0) el.scrollTop = startIndex * el.clientHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!focusId) return;
    const i = items.findIndex((x) => x.reel.id === focusId);
    const el = pager.current;
    if (i >= 0 && el) {
      el.scrollTop = i * el.clientHeight;
      setCurrent(i);
    }
    onFocused?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = pager.current;
      if (!el || el.clientHeight === 0) return;
      setCurrent(Math.round(el.scrollTop / el.clientHeight));
    });
  };

  const step = (dir: 1 | -1) => {
    const el = pager.current;
    if (el) el.scrollBy({ top: dir * el.clientHeight, behavior: "smooth" });
  };

  // Pfeiltasten blättern, auch wenn der Feed den Fokus nicht hat.
  const sheetOpen = sheet !== null;
  useEffect(() => {
    if (!active || sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        step(1);
      }
      if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        step(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, sheetOpen]);

  const sheetMeetup = sheet?.kind === "join" && sheet.reel.meetupId ? world.meetups[sheet.reel.meetupId] : undefined;
  const sheetAuthor = sheet ? world.users[sheet.reel.authorId] : undefined;

  const doJoin = (m: Meetup) => {
    const result = join(app, m.id);
    setSheet(null);
    if (!result.ok) return toast(result.reason);
    if (result.role === "warteliste") {
      toast("Du stehst auf der Warteliste. Wird ein Platz frei, rückst du nach.");
    } else {
      toast("Du bist dabei. Bis dann.", { action: { label: "Ansehen", run: () => nav.push({ name: "meetup", id: m.id }) } });
    }
  };

  return (
    <div className="reels">
      <div
        className="reels__pager"
        ref={pager}
        onScroll={onScroll}
        tabIndex={0}
        role="feed"
        aria-label="Reels"
      >
        {items.map((item, i) => (
          <ReelView
            key={item.reel.id}
            item={item}
            active={active && i === current}
            near={Math.abs(i - current) <= 1}
            muted={muted}
            held={!!sheet}
            onMuted={setMuted}
            onSheet={setSheet}
          />
        ))}
        {end}
      </div>

      <div className="reels__top">{top(current)}</div>

      {sheet?.kind === "join" && sheetMeetup && (
        <Sheet title="Kommst du mit?" onClose={() => setSheet(null)}>
          <div className="reels__meet">
            <DayBlock date={new Date(sheetMeetup.start)} />
            <div>
              <p className="h3">{sheetMeetup.title}</p>
              <p className="meta">
                {fmtWhen(new Date(sheetMeetup.start), now)} · {sheetMeetup.placeName}
              </p>
              <p className="meta">
                {LEVEL_SHORT[sheetMeetup.level]} · {meetupPlacesText(sheetMeetup)} · mit {world.users[sheetMeetup.hostId]?.name.split(" ")[0]}
              </p>
            </div>
          </div>
          <p className="meta reels__meetpoint">
            <span className="dot" /> Treffpunkt: {sheetMeetup.meetPoint}
          </p>
          <div className="reels__sheet-actions">
            <button type="button" className="btn btn--go btn--block" onClick={() => doJoin(sheetMeetup)}>
              {meetupRole(sheetMeetup, ME) === "voll" ? "Auf die Warteliste" : "Ich komm mit"}
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--block"
              onClick={() => {
                setSheet(null);
                nav.push({ name: "meetup", id: sheetMeetup.id });
              }}
            >
              Alles zum Treffen
            </button>
          </div>
        </Sheet>
      )}

      {sheet?.kind === "more" && (
        <Sheet title={sheet.reel.authorId === ME ? "Dein Reel" : `Reel von ${sheetAuthor?.name ?? "Unbekannt"}`} onClose={() => setSheet(null)}>
          <div className="rows">
            {sheet.reel.authorId === ME ? (
              <button type="button" className="row" onClick={() => setSheet({ kind: "delete", reel: sheet.reel })}>
                <Icon name="trash" />
                <span className="row__main">
                  <span className="row__title">Reel löschen</span>
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="row"
                  onClick={() => {
                    const id = sheet.reel.authorId;
                    setSheet(null);
                    nav.push({ name: "user", id });
                  }}
                >
                  <Icon name="ich" />
                  <span className="row__main">
                    <span className="row__title">Profil ansehen</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="row"
                  onClick={() => {
                    setSheet(null);
                    toast("Danke. Wir schauen uns das Reel an.");
                  }}
                >
                  <Icon name="flag" />
                  <span className="row__main">
                    <span className="row__title">Melden</span>
                  </span>
                </button>
              </>
            )}
          </div>
          <p className="small reels__rule">Reels zeigen höchstens 30 Sekunden und haben keine Filter. Ort und Zeit sind gestempelt.</p>
        </Sheet>
      )}

      {sheet?.kind === "delete" && (
        <Confirm
          title="Reel löschen?"
          text="Das Reel verschwindet aus dem Feed und von deinem Profil."
          confirmLabel="Ja, löschen"
          onClose={() => setSheet(null)}
          onConfirm={() => {
            deleteReel(app, sheet.reel.id);
            toast("Reel gelöscht.");
          }}
        />
      )}
    </div>
  );
}

// ---------- Tab «Reels» ----------

export function ReelsScreen({ active }: { active: boolean }) {
  const app = useApp();
  const world = useWorld();
  const state = useAppState();
  const nav = useNav();
  const now = useNow(60_000);
  const [openAnyway, setOpenAnyway] = useState(false);

  const groupIds = useMemo(() => myGroups(world).map((g) => g.id), [world]);
  const items = useMemo<PagerItem[]>(
    () =>
      todaysFeed(world.reels, {
        now: app.clock(),
        meId: ME,
        myGroupIds: groupIds,
        followingIds: state.following,
        myInterests: state.me.interests,
        blockedIds: state.blocked,
      }),
    // Der Feed wird neu gebaut, wenn sich die Welt ändert, nicht jede Minute.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [world.reels, groupIds, state.following, state.me.interests, state.blocked],
  );

  const upload = () => nav.push({ name: "compose" });

  if (state.settings.outsideMode) {
    return (
      <div className="reels reels--closed">
        <div className="reels__closed">
          <Mark size={72} onDark />
          <h1 className="reels__big">Modus Draussen ist an.</h1>
          <p>Der Feed bleibt zu, bis du zurück bist. Hochladen geht trotzdem.</p>
          <div className="reels__closed-actions">
            <button type="button" className="btn btn--block reels__light" onClick={upload}>
              <Icon name="upload" size={20} /> Reel hochladen
            </button>
            <button type="button" className="btn btn--onmedia btn--block" onClick={() => setSettings(app, { outsideMode: false })}>
              Modus Draussen beenden
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (state.settings.quietHours && isQuietHour(now) && !openAnyway) {
    return (
      <div className="reels reels--closed">
        <div className="reels__closed">
          <Icon name="clock" size={40} />
          <h1 className="reels__big">Ruhe bis 7 Uhr.</h1>
          <p>Von 22 bis 7 Uhr ist der Feed zu. Morgen ist alles noch da.</p>
          <div className="reels__closed-actions">
            <button type="button" className="btn btn--onmedia btn--block" onClick={() => setOpenAnyway(true)}>
              Im Prototyp trotzdem öffnen
            </button>
          </div>
        </div>
      </div>
    );
  }

  const end = (
    <section className="reel reel--end" aria-label="Ende des Feeds">
      <div className="reels__closed">
        <span className="dot reels__enddot" />
        <h2 className="reels__big">{items.length === 0 ? "Heute hat noch niemand gepostet." : "Das war alles von heute."}</h2>
        <p>Der Feed hört hier auf. Draussen geht es weiter.</p>
        <div className="reels__closed-actions">
          <button type="button" className="btn btn--block reels__light" onClick={() => nav.go("heute")}>
            Was läuft am Wochenende?
          </button>
          <button type="button" className="btn btn--onmedia btn--block" onClick={upload}>
            <Icon name="upload" size={20} /> Selbst etwas hochladen
          </button>
          <button type="button" className="btn btn--plain reels__older" onClick={() => nav.go("entdecken")}>
            Ältere Reels findest du bei den Orten
          </button>
        </div>
      </div>
    </section>
  );

  return (
    <ReelPager
      items={items}
      active={active}
      focusId={nav.focusReel}
      onFocused={nav.clearFocusReel}
      end={end}
      top={(current) => (
        <>
          <p className="reels__count num" aria-live="polite">
            {current < items.length ? (
              <>
                <b>{current + 1}</b> von {items.length} · heute
              </>
            ) : (
              "Ende"
            )}
          </p>
          <IconButton icon="plus" label="Reel hochladen" onClick={upload} className="reels__iconbtn" />
        </>
      )}
    />
  );
}

// ---------- Reels von einem Profil, einem Ort oder einer Gruppe ----------

export function ReelListScreen({ ids, index, title, active }: { ids: Id[]; index: number; title: string; active: boolean }) {
  const world = useWorld();
  const nav = useNav();
  const items = useMemo<PagerItem[]>(() => {
    const byId = new Map(world.reels.map((r) => [r.id, r]));
    return ids.map((id) => byId.get(id)).filter((r): r is Reel => !!r).map((reel) => ({ reel }));
  }, [world.reels, ids]);

  // Wurde das letzte Reel gelöscht, gibt es hier nichts mehr zu zeigen.
  useEffect(() => {
    if (items.length === 0) nav.pop();
  }, [items.length, nav]);

  return (
    <ReelPager
      items={items}
      active={active}
      startIndex={Math.min(index, Math.max(0, items.length - 1))}
      top={(current) => (
        <>
          <IconButton icon="back" label="Zurück" onClick={nav.pop} className="reels__iconbtn" />
          <p className="reels__count reels__count--title">
            {title}
            <span className="num">
              {" "}
              · {Math.min(current + 1, items.length)}/{items.length}
            </span>
          </p>
        </>
      )}
    />
  );
}
