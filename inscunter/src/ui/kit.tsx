// Bausteine, die mehrere Bildschirme teilen.

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import type { Id, Media, Meetup, Reel, User } from "../domain/types";
import { ME } from "../domain/types";
import { interestLabel, LEVEL_SHORT, WEEKDAYS_SHORT } from "../domain/interests";
import { initials, placesLeft, showsPhoto } from "../domain/rules";
import { fmtMinutes, fmtTime, weekdayIndex } from "../domain/time";
import { screenSecondsToday } from "../app/actions";
import { useAppState, useMediaUrl, useNav, useNow, usePosterUrl, useWorld } from "./context";

// ---------- Icons: 24 px, Linie 1.8 ----------

import { BRUSH_ICONS } from "./icons.gen";
import { LOGO, SCHRIFTZUG } from "./brand";

/** Vorlage für die Pinsel-Icons: scripts/make-icons.cjs zeichnet diese Linien mit dem Pinsel nach. */
const ICONS = {
  heute: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
    </>
  ),
  entdecken: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M15.2 8.8l-1.9 4.5-4.5 1.9 1.9-4.5z" />
    </>
  ),
  reels: (
    <>
      <rect x="6" y="3.6" width="12" height="16.8" rx="3" />
      <path d="M10.6 9.2v5.6l4.4-2.8z" />
    </>
  ),
  gruppen: (
    <>
      <circle cx="9" cy="9" r="3" />
      <path d="M3.4 19c.5-3 2.7-4.8 5.6-4.8s5.1 1.8 5.6 4.8" />
      <circle cx="16.6" cy="8" r="2.4" />
      <path d="M16.2 13.2c2.3.1 3.9 1.6 4.4 4.3" />
    </>
  ),
  ich: (
    <>
      <circle cx="12" cy="8.4" r="3.5" />
      <path d="M5 20c.7-3.6 3.4-5.7 7-5.7s6.3 2.1 7 5.7" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  chat: <path d="M5 6.5A2.5 2.5 0 017.5 4h9A2.5 2.5 0 0119 6.5v6a2.5 2.5 0 01-2.5 2.5H11l-4.2 3.6V15A2.5 2.5 0 015 12.5z" />,
  heart: <path d="M12 19.6s-7.2-4.4-7.2-9.8A3.9 3.9 0 0112 7.7a3.9 3.9 0 017.2 2.1c0 5.4-7.2 9.8-7.2 9.8z" />,
  back: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  chevron: <path d="M9.5 5.5L16 12l-6.5 6.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  pin: (
    <>
      <path d="M12 21s6-5.6 6-10.5a6 6 0 10-12 0C6 15.4 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="2.4" />
      <circle cx="8" cy="17" r="2.4" />
    </>
  ),
  upload: <path d="M12 15.5V4.5M7.5 8.5L12 4l4.5 4.5M5 15.5v2A2.5 2.5 0 007.5 20h9a2.5 2.5 0 002.5-2.5v-2" />,
  photo: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M4 17l4.8-4.3 3.4 3 3-2.6L20 17" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  send: (
    <>
      <path d="M4.5 11.5L20 4.5 16 20l-4.2-5.8z" />
      <path d="M11.8 14.2L20 4.5" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
      <path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a7.6 7.6 0 010 11" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  shield: <path d="M12 3.5l7 2.5v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z" />,
  flag: <path d="M6 20.5V4.5M6 5h10.5l-2 3.8 2 3.7H6" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  bell: <path d="M6.5 16.5v-5a5.5 5.5 0 0111 0v5l1.5 2h-14zM10 20.5a2.2 2.2 0 004 0" />,
  edit: (
    <>
      <path d="M5 19l1-4L16.5 4.5l3 3L9 18z" />
      <path d="M14.5 6.5l3 3" />
    </>
  ),
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7" />,
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" />
    </>
  ),
  berg: <path d="M3 19l6-10 3.5 5.5L15 11l6 8z" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6.5a2 2 0 00-2-2h-7a2 2 0 00-2 2v7a2 2 0 002 2h2" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 11v5.5M12 7.6v.4" />
    </>
  ),
  layers: (
    <>
      <rect x="4" y="7.5" width="12" height="12" rx="2.5" />
      <path d="M8 4.5h9.5A2.5 2.5 0 0120 7v9.5" />
    </>
  ),
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  // Mit demselben Pinsel gezeichnet wie Logo und Schriftzug (scripts/make-icons.cjs).
  const brush = BRUSH_ICONS[name];
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {filled && brush.f && <path d={brush.f} />}
      <path d={brush.s} />
    </svg>
  );
}

// ---------- Marke ----------

/**
 * Das Zeichen aus dem Logo-Handbuch: Ein Mensch lehnt sich an einen Berg.
 * Grat und Begleiter in der Linienfarbe, der Mensch als roter Punkt.
 * Mit `animate` kommt der Punkt den Grat hoch und bleibt stehen (Handbuch, Seite 29).
 */
export function Mark({ size = 64, animate = false, onDark = false, mono = false }: { size?: number; animate?: boolean; onDark?: boolean; mono?: boolean }) {
  const line = onDark ? "var(--logo-line-neg)" : "var(--logo-line)";
  const dot = mono ? line : onDark ? "var(--logo-dot-neg)" : "var(--logo-dot)";
  return (
    <svg
      className={animate ? "mark mark--draw" : "mark"}
      width={size}
      height={(size * LOGO.height) / LOGO.width}
      viewBox={`0 0 ${LOGO.width} ${LOGO.height}`}
      aria-hidden="true"
      focusable="false"
    >
      <path className="mark__grat" d={LOGO.grat} fill={line} />
      <path className="mark__begleiter" d={LOGO.begleiter} fill={line} />
      <path className="mark__dot" d={LOGO.punkt} fill={dot} />
    </svg>
  );
}

/** Der Schriftzug «inscunter», von Hand gezeichnet. Der i-Punkt ist derselbe Mensch wie im Zeichen. */
export function Wordmark({ size = 22, onDark = false }: { size?: number; onDark?: boolean }) {
  // size = Höhe der Kleinbuchstaben (x-Höhe) in px, wie früher die Schriftgrösse ungefähr.
  const h = size * 1.05;
  return (
    <svg
      className="wordmark"
      role="img"
      aria-label="inscunter"
      height={h}
      width={(h * SCHRIFTZUG.width) / SCHRIFTZUG.height}
      viewBox={`0 0 ${SCHRIFTZUG.width} ${SCHRIFTZUG.height}`}
    >
      <path d={SCHRIFTZUG.buchstaben} fill={onDark ? "var(--logo-line-neg)" : "var(--logo-line)"} />
      <path d={SCHRIFTZUG.punkt} fill={onDark ? "var(--logo-dot-neg)" : "var(--logo-dot)"} />
    </svg>
  );
}

// ---------- Leisten ----------

export function IconButton({
  icon,
  label,
  onClick,
  dot = false,
  filled = false,
  className = "",
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  dot?: boolean;
  filled?: boolean;
  className?: string;
}) {
  return (
    <button type="button" className={`iconbtn ${className}`} aria-label={label} onClick={onClick}>
      <Icon name={icon} filled={filled} />
      {dot && <span className="iconbtn__dot" aria-hidden="true" />}
    </button>
  );
}

/** Leiste für Bildschirme, die über einem Tab liegen: Zurück links, Titel, Aktionen rechts. */
export function TopBar({ title, right, onBack }: { title?: string; right?: ReactNode; onBack?: () => void }) {
  const nav = useNav();
  return (
    <header className="topbar">
      <IconButton icon="back" label="Zurück" onClick={onBack ?? nav.pop} />
      {title ? <h1 className="topbar__title">{title}</h1> : <span className="topbar__title" />}
      {right}
    </header>
  );
}

/** «Heute 6 Min. hier»: Die Zeit in der App ist immer sichtbar. */
export function ScreenTime() {
  const state = useAppState();
  const nav = useNav();
  const now = useNow(20_000);
  const seconds = screenSecondsToday(state, now);
  const goal = state.settings.dailyGoalMin * 60;
  const share = Math.min(1, seconds / goal);
  const over = seconds >= goal;
  const c = 2 * Math.PI * 6.2;
  return (
    <button
      type="button"
      className="screentime"
      onClick={() => nav.push({ name: "settings" })}
      aria-label={`Heute ${fmtMinutes(seconds)} in der App. Tagesziel ${state.settings.dailyGoalMin} Minuten. Einstellungen öffnen`}
    >
      <svg className="screentime__ring" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.2" fill="none" stroke="var(--line)" strokeWidth="2.4" />
        <circle
          cx="8"
          cy="8"
          r="6.2"
          fill="none"
          stroke={over ? "var(--red)" : "var(--ink)"}
          strokeWidth="2.4"
          strokeDasharray={`${c * share} ${c}`}
          transform="rotate(-90 8 8)"
        />
      </svg>
      <span>Heute {fmtMinutes(seconds)}</span>
    </button>
  );
}

// ---------- Auswahl ----------

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className="seg__opt"
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)} />;
}

export function Stepper({
  value,
  min,
  max,
  step = 1,
  unit = "",
  label,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  label: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <IconButton icon="minus" label={`${label}: weniger`} onClick={() => onChange(Math.max(min, value - step))} />
      <span className="stepper__value" aria-live="polite">
        {value}
        {unit && ` ${unit}`}
      </span>
      <IconButton icon="plus" label={`${label}: mehr`} onClick={() => onChange(Math.min(max, value + step))} />
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  group = false,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  /** Für Felder aus mehreren Knöpfen (Zähler, Auswahl): kein <label>, sonst löst ein Tipp auf den Text den ersten Knopf aus. */
  group?: boolean;
  children: ReactNode;
}) {
  const labelId = useId();
  const foot = error ? (
    <span className="field__error" role="alert">
      {error}
    </span>
  ) : (
    hint && <span className="field__hint">{hint}</span>
  );
  if (group) {
    return (
      <div className="field" role="group" aria-labelledby={labelId}>
        <span className="field__label" id={labelId}>
          {label}
        </span>
        {children}
        {foot}
      </div>
    );
  }
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
      {foot}
    </label>
  );
}

// ---------- Blatt von unten ----------

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Der Fokus soll nur beim Öffnen aufs Blatt springen, nicht bei jedem Neuzeichnen.
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, []);
  return (
    <div className="sheet-zone">
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={ref}>
        <div className="sheet__head">
          <h2 className="sheet__title" id={titleId}>
            {title}
          </h2>
          <IconButton icon="x" label="Schliessen" onClick={onClose} />
        </div>
        <div className="sheet__body">{children}</div>
      </div>
    </div>
  );
}

// ---------- Menschen ----------

export function Avatar({ user, size = 44 }: { user: User | undefined; size?: number }) {
  const state = useAppState();
  const canSee = !!user && showsPhoto(ME, user, state.met);
  const url = useMediaUrl(canSee ? user?.avatar : undefined);
  const style = { "--size": `${size}px`, "--hue": user?.hue ?? 210 } as CSSProperties;
  return (
    <span className="avatar" style={style} aria-hidden="true">
      {url ? <img src={url} alt="" /> : initials(user?.name ?? "?")}
    </span>
  );
}

export function AvatarStack({ ids, max = 5, size = 32 }: { ids: Id[]; max?: number; size?: number }) {
  const world = useWorld();
  const shown = ids.slice(0, max);
  return (
    <span className="avatars">
      {shown.map((id) => (
        <Avatar key={id} user={world.users[id]} size={size} />
      ))}
    </span>
  );
}

export function PersonRow({ user, sub, end }: { user: User; sub?: string; end?: ReactNode }) {
  const nav = useNav();
  return (
    <button type="button" className="row" onClick={() => (user.id === ME ? nav.go("ich") : nav.push({ name: "user", id: user.id }))}>
      <Avatar user={user} />
      <span className="row__main">
        <span className="row__title">{user.name}</span>
        <span className="row__sub">{sub ?? `@${user.handle} · ${user.region}`}</span>
      </span>
      {end && <span className="row__end">{end}</span>}
    </button>
  );
}

// ---------- Treffen ----------

export function DayBlock({ date }: { date: Date }) {
  return (
    <span className="dayblock" aria-hidden="true">
      <span className="dayblock__wd">{WEEKDAYS_SHORT[weekdayIndex(date)]}</span>
      <span className="dayblock__date">
        {date.getDate()}.{date.getMonth() + 1}.
      </span>
    </span>
  );
}

export function meetupPlacesText(m: Meetup): string {
  const left = placesLeft(m);
  if (left === 0) return m.waitlistIds.length > 0 ? `Voll · ${m.waitlistIds.length} warten` : "Voll";
  return left === 1 ? "Noch 1 Platz" : `Noch ${left} Plätze`;
}

export function MeetupRow({ meetup }: { meetup: Meetup }) {
  const nav = useNav();
  const start = new Date(meetup.start);
  const mine = meetup.hostId === ME || meetup.attendeeIds.includes(ME);
  return (
    <button type="button" className="row" onClick={() => nav.push({ name: "meetup", id: meetup.id })}>
      <DayBlock date={start} />
      <span className="row__main">
        <span className="row__title">{meetup.title}</span>
        <span className="row__sub">
          {fmtTime(start)} · {meetup.placeName} · {LEVEL_SHORT[meetup.level]}
        </span>
        <span className="row__sub">
          {mine ? (
            <>
              <span className="dot" /> Du bist dabei
            </>
          ) : (
            `${interestLabel(meetup.interest)} · ${meetupPlacesText(meetup)}`
          )}
        </span>
      </span>
      <span className="row__end">
        <Icon name="chevron" size={20} />
      </span>
    </button>
  );
}

// ---------- Medien ----------

/** Standbild eines Reels oder Fotos. */
export function MediaStill({ media, alt = "" }: { media: Media | undefined; alt?: string }) {
  const poster = usePosterUrl(media);
  const videoUrl = useMediaUrl(media?.kind === "video" && !poster ? media : undefined);
  if (poster) return <img className="media" src={poster} alt={alt} loading="lazy" decoding="async" />;
  if (videoUrl) return <video className="media" src={`${videoUrl}#t=0.1`} muted playsInline preload="metadata" aria-label={alt} />;
  return <span className="media" role={alt ? "img" : undefined} aria-label={alt || undefined} />;
}

export function ReelThumb({ reel, onOpen, badge }: { reel: Reel; onOpen: () => void; badge?: string }) {
  const first = reel.slides[0];
  return (
    <button type="button" className="thumb" onClick={onOpen} aria-label={`Reel öffnen: ${reel.caption || reel.placeName}`}>
      <MediaStill media={first} />
      {(badge || reel.slides.length > 1) && (
        <span className="thumb__badge">{badge ?? `1/${reel.slides.length}`}</span>
      )}
    </button>
  );
}

export function ReelGrid({ reels, title }: { reels: Reel[]; title: string }) {
  const nav = useNav();
  const ids = reels.map((r) => r.id);
  return (
    <div className="thumbgrid">
      {reels.map((r, index) => (
        <ReelThumb key={r.id} reel={r} onOpen={() => nav.push({ name: "reelList", ids, index, title })} />
      ))}
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty__title">{title}</p>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Rückfrage vor etwas, das sich nicht zurücknehmen lässt. */
export function Confirm({
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="meta">{text}</p>
      <div style={{ display: "grid", gap: 8, marginTop: 18 }}>
        <button
          type="button"
          className="btn btn--ink btn--block"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
        <button type="button" className="btn btn--quiet btn--block" onClick={onClose}>
          Abbrechen
        </button>
      </div>
    </Sheet>
  );
}
