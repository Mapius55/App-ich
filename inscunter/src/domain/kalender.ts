/**
 * Ein Treffen als Kalendereintrag (iCalendar, RFC 5545): Der eigene Kalender erinnert eine Stunde vorher.
 * So kommt die Erinnerung ohne Push und ohne dass die App etwas im Hintergrund tut.
 */

export interface KalenderTreffen {
  id: string;
  title: string;
  start: string;
  durationMin: number;
  place: string;
  /** Wohin der Eintrag zurückführt, zum Beispiel der Einladungslink. */
  url?: string;
}

/** Text in einem Feld: Backslash, Strichpunkt, Komma und Zeilenumbrüche werden maskiert. */
export function icsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Zeit in UTC, wie iCalendar sie will: 20261208T173000Z. */
export function icsZeit(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Lange Zeilen werden nach 75 Bytes gefaltet: Umbruch, dann ein Leerzeichen. */
function falten(zeile: string): string {
  const bytes = new TextEncoder();
  const teile: string[] = [];
  let jetzt = "";
  for (const z of zeile) {
    if (bytes.encode(jetzt + z).length > (teile.length ? 74 : 75)) {
      teile.push(jetzt);
      jetzt = "";
    }
    jetzt += z;
  }
  teile.push(jetzt);
  return teile.join("\r\n ");
}

export function kalenderEintrag(m: KalenderTreffen, jetzt: Date = new Date()): string {
  const beginn = new Date(m.start);
  const ende = new Date(beginn.getTime() + Math.max(15, m.durationMin) * 60_000);
  const zeilen = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//inscunter//Treffen//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${m.id}@inscunter`,
    `DTSTAMP:${icsZeit(jetzt)}`,
    `DTSTART:${icsZeit(beginn)}`,
    `DTEND:${icsZeit(ende)}`,
    `SUMMARY:${icsText(m.title)}`,
    `LOCATION:${icsText(m.place)}`,
    ...(m.url ? [`URL:${m.url}`, `DESCRIPTION:${icsText(m.url)}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT1H",
    `DESCRIPTION:${icsText(`In einer Stunde: ${m.title}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return zeilen.map(falten).join("\r\n") + "\r\n";
}
