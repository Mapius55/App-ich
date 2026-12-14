// Times the way slalom result lists print them: seconds with hundredths
// ("94.31"), penalties as whole seconds ("2", "52").

/** "94.31", or "94.3" with digits = 1. Negative values get a real minus sign. */
export function fmtSeconds(ms: number, digits: 1 | 2 = 2): string {
  const neg = ms < 0;
  const abs = Math.abs(ms);
  // cut, never round up: a running clock must not show a time it has not reached
  const unit = digits === 2 ? 10 : 100;
  const whole = Math.floor(abs / unit);
  const s = Math.floor(whole / (1000 / unit));
  const frac = whole % (1000 / unit);
  return `${neg ? "−" : ""}${s}.${String(frac).padStart(digits, "0")}`;
}

/** A difference between two runs: "+0.61", "−1.20", "0.00". */
export function fmtDelta(ms: number): string {
  const r = Math.round(ms / 10) * 10;
  if (r === 0) return "0.00";
  return `${r > 0 ? "+" : "−"}${fmtSeconds(Math.abs(r))}`;
}

/** Length of a film: "0:07", "1:42". */
export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function fmtBytes(n: number): string {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Heading for a day in the list: "Heute", "Gestern", "Sa, 12. Dez." */
export function fmtDay(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (dayKey(d) === dayKey(now)) return "Heute";
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  if (dayKey(d) === dayKey(y)) return "Gestern";
  const year = d.getFullYear() === now.getFullYear() ? "" : ` ${d.getFullYear()}`;
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}${year}`;
}

export function fmtHourMinute(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export const sameDay = (a: string, b: string) => dayKey(new Date(a)) === dayKey(new Date(b));
