// Die Beispiel-Welt des Prototyps: erfundene Menschen, Gruppen und Treffen
// an echten Orten rund um Chur. Alle Zeiten werden beim Start relativ zu
// «jetzt» berechnet, damit immer etwas ansteht. Was zur Jahreszeit nicht
// passt (Kanu im Dezember), ist als ältere Erinnerung datiert.

import type { Group, Id, InterestId, Level, Media, Meetup, Message, Place, Reel, User, World } from "../domain/types";
import { HOUR, MIN, addDays, atTime, nextWeekday } from "../domain/time";
import rawCredits from "./media-credits.json";

export interface Credit {
  id: string;
  file: string;
  poster?: string;
  kind: "video" | "photo";
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  changes: string;
  place: string;
  seen: string;
}

export const CREDITS: Credit[] = rawCredits as unknown as Credit[];
const CREDIT_BY_ID = new Map(CREDITS.map((c) => [c.id, c]));

function media(id: string): Media | undefined {
  const c = CREDIT_BY_ID.get(id);
  if (!c) return undefined;
  return c.kind === "video"
    ? { kind: "video", url: c.file, poster: c.poster, credit: c.id }
    : { kind: "photo", url: c.file, credit: c.id };
}

// ---------- Jahreszeit ----------

type Season = "winter" | "sommer" | "immer";

function seasonNow(now: Date): "winter" | "sommer" | "zwischen" {
  const m = now.getMonth() + 1;
  if (m >= 11 || m <= 3) return "winter";
  if (m >= 5 && m <= 9) return "sommer";
  return "zwischen";
}

function inSeason(s: Season, now: Date): boolean {
  const current = seasonNow(now);
  return s === "immer" || current === "zwischen" || s === current;
}

/** Ein Tag in der letzten passenden Jahreszeit, für Erinnerungen. */
function lastSeasonDay(now: Date, s: Season, offsetDays: number, hour: number, minute: number): Date {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  let base: Date;
  if (s === "sommer") base = new Date(m >= 10 ? y : y - 1, 6, 12);
  else base = new Date(m >= 4 ? y : y - 1, 1, 7);
  return atTime(addDays(base, offsetDays), hour, minute);
}

/** Aufnahmezeit vor `hoursAgo` Stunden, aber nie mitten in der Nacht. */
function recently(now: Date, hoursAgo: number, minute: number): Date {
  const d = new Date(now.getTime() - hoursAgo * HOUR);
  d.setMinutes(minute, 0, 0);
  if (d.getTime() > now.getTime()) d.setTime(now.getTime() - 9 * MIN);
  const h = d.getHours();
  if (h < 7) return atTime(addDays(d, -1), 20, minute);
  if (h >= 22) return atTime(d, 21, minute);
  return d;
}

// ---------- Menschen ----------

function person(
  id: Id,
  name: string,
  handle: string,
  region: string,
  bio: string,
  interests: InterestId[],
  levels: Partial<Record<InterestId, Level>>,
  freeDays: number[],
  hue: number,
  followers: number,
  verifiedHost = false,
): User {
  return {
    id,
    name,
    handle,
    bio,
    region,
    ageGroup: "18-30",
    interests,
    levels,
    freeDays,
    hue,
    verifiedHost,
    followers,
    following: Math.round(followers * 0.7),
    met: Math.round(followers * 0.4),
  };
}

const PEOPLE: User[] = [
  person("u_gian", "Gian Caduff", "gian.caduff", "Chur", "Paddelt seit zwölf Jahren auf dem Vorderrhein. Nimmt gern Neue mit.", ["wasser", "berg", "foto"], { wasser: 3, berg: 2, foto: 1 }, [5, 6], 205, 64, true),
  person("u_ladina", "Ladina Derungs", "ladina.d", "Flims", "Früh los, früh zurück. Skitouren im Winter, Trails im Sommer.", ["schnee", "berg", "laufen", "klettern"], { schnee: 3, berg: 3, laufen: 2, klettern: 2 }, [2, 5, 6], 340, 88, true),
  person("u_reto", "Reto Camenisch", "reto.cam", "Domat/Ems", "Schraubt an einem roten 356er. Fährt er, wird gefahren.", ["motor", "werken", "spiele"], { motor: 3, werken: 2, spiele: 1 }, [3, 5], 28, 41),
  person("u_seraina", "Seraina Cavegn", "seraina.kocht", "Ilanz", "Capuns nach dem Rezept der Nona. Mangold aus dem eigenen Beet.", ["kochen", "garten", "spiele"], { kochen: 3, garten: 2, spiele: 1 }, [4, 6], 12, 57, true),
  person("u_flurin", "Flurin Jenal", "flurin.j", "Chur", "Gitarre, Handorgel, drei Akkorde. Probe ist offen für alle.", ["musik", "spiele", "klettern", "ball"], { musik: 3, spiele: 2, klettern: 1, ball: 1 }, [3, 5], 262, 36),
  person("u_nina", "Nina Bezzola", "nina.bez", "Lenzerheide", "Bike im Sommer, Langlauf im Winter. Tempo so, dass alle reden können.", ["velo", "schnee", "ball"], { velo: 3, schnee: 2, ball: 2 }, [4, 5, 6], 158, 73, true),
  person("u_andri", "Andri Tuor", "andri.t", "Trin", "Klettert drinnen und draussen. Sichert geduldig.", ["klettern", "berg", "wasser", "schnee"], { klettern: 3, berg: 3, wasser: 2, schnee: 2 }, [1, 3, 5], 182, 52, true),
  person("u_mara", "Mara Lutz", "mara.lutz", "Chur", "Bringt immer ein Spiel zu viel mit. Tanzt donnerstags.", ["spiele", "tanz", "kochen", "werken", "klettern"], { spiele: 3, tanz: 2, kochen: 1, werken: 1, klettern: 1 }, [3, 4], 300, 45),
  person("u_jon", "Jon Pitschen", "jon.p", "Thusis", "Läuft am Rhein entlang, meist mit Hund Luna.", ["laufen", "tiere", "wasser", "garten"], { laufen: 2, tiere: 2, wasser: 1, garten: 1 }, [5, 6], 96, 33),
  person("u_elena", "Elena Giovanoli", "elena.gio", "Chur", "Fotografiert, wenn das Licht blau wird. Analog und digital.", ["foto", "kochen", "wasser", "werken"], { foto: 3, kochen: 2, wasser: 1, werken: 1 }, [4, 6], 232, 79),
  person("u_curdin", "Curdin Arpagaus", "curdin.a", "Laax", "Töpfert in der alten Schreinerei. Spielt Bass, wenn jemand fragt.", ["werken", "musik", "motor", "foto"], { werken: 3, musik: 2, motor: 1, foto: 1 }, [6], 44, 48),
  person("u_sina", "Sina Hartmann", "sina.h", "Landquart", "Töff, Rennvelo, Hauptsache Kurven.", ["motor", "velo", "schnee", "ball"], { motor: 2, velo: 2, schnee: 1, ball: 1 }, [5, 6], 4, 39),
  person("u_luca", "Luca Baselgia", "luca.bas", "Chur", "Volleyball am Dienstag, Laufen am Samstag.", ["ball", "laufen", "klettern", "velo", "schnee"], { ball: 3, laufen: 2, klettern: 1, velo: 2, schnee: 2 }, [1, 5], 120, 61),
  person("u_tabea", "Tabea Wieland", "tabea.w", "Felsberg", "Gemüse vom Beet 12 und ein Hund, der alle begrüsst.", ["garten", "tiere", "spiele", "laufen", "schnee"], { garten: 3, tiere: 2, spiele: 1, laufen: 1, schnee: 1 }, [2, 6], 138, 27),
];

// ---------- Orte ----------

function place(id: Id, name: string, region: string, about: string, lat: number, lon: number, cover?: string): Place {
  return { id, name, region, about, lat, lon, cover: cover ? media(cover) : undefined };
}

const PLACES: Place[] = [
  place("p_chur", "Chur Altstadt", "Chur", "Gassen, Brunnen und Plätze. Treffpunkt für fast alles, was in der Stadt beginnt.", 46.849, 9.532, "p01"),
  place("p_rheinschlucht", "Ruinaulta", "Rheinschlucht", "Die Schlucht des Vorderrheins zwischen Ilanz und Reichenau. Weisse Wände, grünes Wasser.", 46.804, 9.336, "p02"),
  place("p_heidsee", "Heidsee", "Lenzerheide", "See auf 1484 m. Im Sommer Baden und Bike, im Winter Loipe.", 46.745, 9.553, "p03"),
  place("p_brambruesch", "Brambrüesch", "Chur", "Der Hausberg von Chur. Von der Stadt aus mit der Bahn oder zu Fuss.", 46.823, 9.503, "r02"),
  place("p_calanda", "Calanda", "Haldenstein", "Der Berg über Chur. Lang, steil, mit Blick über das ganze Rheintal.", 46.9, 9.468),
  place("p_obereau", "Obere Au", "Chur", "Sportanlagen am Rhein: Laufstrecke, Felder, Bad.", 46.857, 9.503),
];

// ---------- Gruppen ----------

function group(id: Id, name: string, interest: InterestId, region: string, kind: Group["kind"], about: string, memberIds: Id[], cover?: string): Group {
  return { id, name, interest, region, kind, about, memberIds, cover: cover ? media(cover) : undefined };
}

const GROUPS: Group[] = [
  group("g_frueh", "Frühschicht", "schnee", "Chur und Umgebung", "offen", "Skitouren vor dem Mittag. Wir gehen so, dass die Langsamste das Tempo macht.", ["u_ladina", "u_nina", "u_andri", "u_luca", "u_sina"], "r02"),
  group("g_paddel", "Rheinpaddler", "wasser", "Ruinaulta", "crew", "Feste Crew für den Vorderrhein. Neue kommen über ein Schnuppertreffen dazu.", ["u_gian", "u_andri", "u_jon", "u_elena"], "r17"),
  group("g_garage", "Garage 7", "motor", "Domat/Ems", "crew", "Ein roter 356er, zwei weitere alte Autos, ein Töff und eine Hebebühne. Wer schrauben will, ist willkommen.", ["u_reto", "u_sina", "u_curdin"], "r03"),
  group("g_capuns", "Capuns & Co.", "kochen", "Ilanz und Chur", "offen", "Wir kochen Bündner Küche und essen sie gemeinsam auf.", ["u_seraina", "u_elena", "u_mara", "u_tabea", "u_jon"], "r04-1"),
  group("g_probe", "Offene Probe", "musik", "Chur", "offen", "Einmal pro Woche Musik ohne Noten und ohne Publikum.", ["u_flurin", "u_curdin", "u_mara"], "r05"),
  group("g_trail", "Trail-Treff", "velo", "Lenzerheide", "offen", "Feierabendrunden auf dem Bike. Niemand wird stehen gelassen.", ["u_nina", "u_sina", "u_luca", "u_jon"], "r06"),
  group("g_griff", "Griffbrett", "klettern", "Chur", "offen", "Bouldern nach Feierabend, im Sommer am Fels.", ["u_andri", "u_ladina", "u_luca", "u_mara", "u_flurin"], "r07"),
  group("g_jass", "Jass & Brett", "spiele", "Chur", "offen", "Brettspiele, Jass und Schach. Regeln erklären wir gern.", ["u_mara", "u_flurin", "u_tabea", "u_reto", "u_seraina"], "r08"),
  group("g_lauf", "Rheinlauf", "laufen", "Chur", "offen", "Samstag, 9 Uhr, Obere Au. Acht Kilometer im Plaudertempo.", ["u_jon", "u_luca", "u_ladina", "u_tabea"], "r09"),
  group("g_blau", "Blaue Stunde", "foto", "Chur", "offen", "Fotowalks bei Dämmerung. Handy reicht.", ["u_elena", "u_curdin", "u_gian"], "r11"),
  group("g_ton", "Ton in Ton", "werken", "Laax", "crew", "Töpfern in der alten Schreinerei. Vier Scheiben, ein Ofen.", ["u_curdin", "u_mara", "u_elena"], "r12"),
  group("g_netz", "Netz hoch", "ball", "Chur", "offen", "Volleyball ohne Liga. Im Winter in der Halle, im Sommer auf Sand.", ["u_luca", "u_nina", "u_flurin", "u_sina"], "r15"),
  group("g_beet", "Beet 12", "garten", "Felsberg", "offen", "Ein Gemeinschaftsgarten mit zwölf Beeten. Ernte wird geteilt.", ["u_tabea", "u_seraina", "u_jon"], "r16"),
];

// ---------- Treffen ----------

interface MeetupSeed {
  id: Id;
  season: Season;
  title: string;
  interest: InterestId;
  hostId: Id;
  groupId?: Id;
  /** 0 = Montag */
  weekday: number;
  hour: number;
  minute: number;
  durationMin: number;
  placeId?: Id;
  placeName: string;
  meetPoint: string;
  lat: number;
  lon: number;
  level: Level;
  material: string[];
  capacity: number;
  attendeeIds: Id[];
  waitlistIds?: Id[];
  travel?: string;
  note?: string;
  cover?: string;
}

const MEETUPS: MeetupSeed[] = [
  {
    id: "m_skitour", season: "winter", title: "Skitour Dreibündenstein", interest: "schnee", hostId: "u_ladina", groupId: "g_frueh",
    weekday: 5, hour: 6, minute: 42, durationMin: 360, placeId: "p_brambruesch", placeName: "Brambrüesch", meetPoint: "Talstation Brambrüesch, Chur", lat: 46.8437, lon: 9.5262,
    level: 2, material: ["LVS, Schaufel, Sonde", "Felle", "Stirnlampe"], capacity: 6, attendeeIds: ["u_ladina", "u_nina", "u_andri", "u_luca"],
    travel: "12 Minuten zu Fuss ab Bahnhof Chur", note: "Wir starten früh, damit wir vor dem Mittag wieder unten sind. Das Lawinenbulletin schaue ich am Vorabend an und schreibe in den Chat.", cover: "r02",
  },
  {
    id: "m_langlauf", season: "winter", title: "Langlauf für Einsteiger", interest: "schnee", hostId: "u_nina", weekday: 6, hour: 10, minute: 0, durationMin: 120,
    placeId: "p_heidsee", placeName: "Heidsee", meetPoint: "Loipeneinstieg beim Heidsee, Parkplatz", lat: 46.7462, lon: 9.5545, level: 1,
    material: ["Langlaufski (Miete im Dorf)", "Handschuhe"], capacity: 8, attendeeIds: ["u_nina", "u_sina", "u_tabea"],
    travel: "Postauto ab Chur, Haltestelle Lenzerheide See", note: "Klassisch, flach, mit Pause. Wer noch nie auf Langlaufski stand, ist hier richtig.", cover: "p03",
  },
  {
    id: "m_garage", season: "winter", title: "Schrauber-Abend in der Garage 7", interest: "motor", hostId: "u_reto", groupId: "g_garage", weekday: 3, hour: 19, minute: 0, durationMin: 150,
    placeName: "Domat/Ems", meetPoint: "Bahnhof Domat/Ems, Ausgang Dorf", lat: 46.8347, lon: 9.4507, level: 1, material: ["Alte Kleider"], capacity: 5,
    attendeeIds: ["u_reto", "u_sina", "u_curdin"], note: "Winterpause: Der rote 356er bekommt neue Bremsleitungen. Zuschauen, halten, fragen ist alles erlaubt.", cover: "r03",
  },
  {
    id: "m_klettern", season: "immer", title: "Bouldern nach Feierabend", interest: "klettern", hostId: "u_andri", groupId: "g_griff", weekday: 3, hour: 18, minute: 15, durationMin: 120,
    placeName: "Chur", meetPoint: "Eingang der Kletterhalle", lat: 46.8612, lon: 9.5117, level: 2, material: ["Kletterfinken (Miete vor Ort)"], capacity: 6,
    attendeeIds: ["u_andri", "u_ladina", "u_luca", "u_mara", "u_flurin", "u_jon"], waitlistIds: ["u_sina"], note: "Wir wärmen uns zusammen auf und zeigen uns gegenseitig die Züge.", cover: "r07",
  },
  {
    id: "m_spiele", season: "immer", title: "Brettspielabend am Arcas", interest: "spiele", hostId: "u_mara", groupId: "g_jass", weekday: 3, hour: 19, minute: 30, durationMin: 180,
    placeId: "p_chur", placeName: "Chur Altstadt", meetPoint: "Arcas, beim Brunnen", lat: 46.8478, lon: 9.5312, level: 1, material: ["Dein Lieblingsspiel, wenn du eines hast"], capacity: 8,
    attendeeIds: ["u_mara", "u_flurin", "u_tabea", "u_reto"], note: "Wir gehen vom Brunnen zusammen in den Spielraum um die Ecke. Regeln erklären wir am Tisch.", cover: "r08",
  },
  {
    id: "m_kochen", season: "immer", title: "Capuns wickeln", interest: "kochen", hostId: "u_seraina", groupId: "g_capuns", weekday: 4, hour: 18, minute: 30, durationMin: 150,
    placeName: "Ilanz", meetPoint: "Bahnhof Ilanz, beim Kiosk", lat: 46.7741, lon: 9.2046, level: 1, material: ["Schürze", "Dose für Reste"], capacity: 6,
    attendeeIds: ["u_seraina", "u_elena", "u_mara", "u_tabea", "u_jon"], travel: "Zug ab Chur 17:56, an Ilanz 18:25", note: "Jede Familie wickelt anders. Wir machen drei Varianten und essen alle.", cover: "r04-1",
  },
  {
    id: "m_foto", season: "immer", title: "Fotowalk zur blauen Stunde", interest: "foto", hostId: "u_elena", groupId: "g_blau", weekday: 4, hour: 16, minute: 30, durationMin: 90,
    placeId: "p_chur", placeName: "Chur Altstadt", meetPoint: "Martinsplatz, beim Brunnen", lat: 46.8482, lon: 9.5327, level: 1, material: ["Kamera oder Handy", "Warme Handschuhe"], capacity: 8,
    attendeeIds: ["u_elena", "u_curdin", "u_gian"], note: "Eine Stunde durch die Gassen, dann zeigen wir uns je drei Bilder.", cover: "r11",
  },
  {
    id: "m_lauf", season: "immer", title: "Rheinlauf: 8 km locker", interest: "laufen", hostId: "u_jon", groupId: "g_lauf", weekday: 5, hour: 9, minute: 0, durationMin: 60,
    placeId: "p_obereau", placeName: "Obere Au", meetPoint: "Obere Au, Eingang Sportanlage", lat: 46.8572, lon: 9.5031, level: 1, material: ["Laufschuhe"], capacity: 12,
    attendeeIds: ["u_jon", "u_luca", "u_ladina", "u_tabea"], note: "Plaudertempo. Wer nicht mehr reden kann, ist zu schnell.", cover: "r09",
  },
  {
    id: "m_musik", season: "immer", title: "Offene Probe: drei Akkorde reichen", interest: "musik", hostId: "u_flurin", groupId: "g_probe", weekday: 5, hour: 16, minute: 0, durationMin: 120,
    placeId: "p_chur", placeName: "Chur", meetPoint: "Postplatz Chur, bei der Uhr", lat: 46.8508, lon: 9.5306, level: 1, material: ["Instrument, wenn du eines hast"], capacity: 10,
    attendeeIds: ["u_flurin", "u_curdin", "u_mara"], note: "Vom Postplatz sind es fünf Minuten zum Proberaum. Zuhören ist auch mitmachen.", cover: "r05",
  },
  {
    id: "m_toepfern", season: "immer", title: "Töpfern: die erste Schale", interest: "werken", hostId: "u_curdin", groupId: "g_ton", weekday: 6, hour: 14, minute: 0, durationMin: 180,
    placeName: "Laax", meetPoint: "Haltestelle Laax Posta", lat: 46.8068, lon: 9.2578, level: 1, material: ["Kleider, die schmutzig werden dürfen"], capacity: 5,
    attendeeIds: ["u_curdin", "u_mara", "u_elena"], note: "Vier Scheiben, eine Person erklärt. Gebrannt wird in zwei Wochen.", cover: "r12",
  },
  {
    id: "m_hunde", season: "immer", title: "Hunderunde am Rhein", interest: "tiere", hostId: "u_tabea", weekday: 6, hour: 10, minute: 30, durationMin: 75,
    placeName: "Felsberg", meetPoint: "Rheinbrücke Felsberg, Nordseite", lat: 46.8478, lon: 9.4768, level: 1, material: ["Leine"], capacity: 6,
    attendeeIds: ["u_tabea", "u_jon"], note: "Auch ohne Hund willkommen. Luna und Balu freuen sich über jede Hand.",
  },
  {
    id: "m_volley", season: "immer", title: "Volleyball: offenes Spiel", interest: "ball", hostId: "u_luca", groupId: "g_netz", weekday: 1, hour: 19, minute: 0, durationMin: 105,
    placeName: "Chur", meetPoint: "Turnhalle, Eingang Nord", lat: 46.8533, lon: 9.5201, level: 1, material: ["Hallenschuhe"], capacity: 12,
    attendeeIds: ["u_luca", "u_nina", "u_flurin", "u_sina", "u_mara"], note: "Wir mischen die Teams jede Runde neu.", cover: "r15",
  },
  {
    id: "m_kanu", season: "sommer", title: "Kanu durch die Ruinaulta", interest: "wasser", hostId: "u_gian", groupId: "g_paddel", weekday: 5, hour: 9, minute: 15, durationMin: 240,
    placeId: "p_rheinschlucht", placeName: "Ruinaulta", meetPoint: "Bahnhof Ilanz, Gleis 1", lat: 46.7741, lon: 9.2046, level: 2,
    material: ["Badesachen", "Feste Schuhe", "Schwimmweste gibt es vor Ort"], capacity: 8, attendeeIds: ["u_gian", "u_andri", "u_jon", "u_elena", "u_luca"],
    travel: "Zug ab Chur 08:26, zurück ab Reichenau", note: "Von Ilanz bis Reichenau. Wer schon einmal in einem Kanu sass, kommt gut mit.", cover: "r17",
  },
  {
    id: "m_bike", season: "sommer", title: "Feierabendrunde auf dem Bike", interest: "velo", hostId: "u_nina", groupId: "g_trail", weekday: 4, hour: 17, minute: 30, durationMin: 150,
    placeId: "p_heidsee", placeName: "Heidsee", meetPoint: "Heidsee, Parkplatz Nord", lat: 46.7482, lon: 9.5538, level: 2, material: ["Helm", "Bike", "Flickzeug"], capacity: 8,
    attendeeIds: ["u_nina", "u_sina", "u_luca", "u_jon"], note: "Zwei Stunden, 600 Höhenmeter, am Schluss in den See.", cover: "r06",
  },
  {
    id: "m_schwimmen", season: "sommer", title: "Schwimmen im Heidsee", interest: "wasser", hostId: "u_elena", weekday: 6, hour: 14, minute: 0, durationMin: 150,
    placeId: "p_heidsee", placeName: "Heidsee", meetPoint: "Lenzerheide, Haltestelle See", lat: 46.7455, lon: 9.5551, level: 1, material: ["Badesachen", "Etwas zum Teilen"], capacity: 10,
    attendeeIds: ["u_elena", "u_mara", "u_tabea", "u_seraina"], note: "Zwei Minuten von der Haltestelle zum Steg. Das Wasser ist frisch, auch im August.", cover: "r10",
  },
  {
    id: "m_calanda", season: "sommer", title: "Calanda: früh hinauf", interest: "berg", hostId: "u_andri", weekday: 5, hour: 5, minute: 30, durationMin: 480,
    placeId: "p_calanda", placeName: "Calanda", meetPoint: "Haldenstein, Dorfplatz", lat: 46.8789, lon: 9.5262, level: 3, material: ["Bergschuhe", "2 Liter Wasser", "Stirnlampe"], capacity: 6,
    attendeeIds: ["u_andri", "u_ladina", "u_gian"], note: "Lang und steil. Wir drehen um, wenn jemand umdrehen will.", cover: "r13-1",
  },
  {
    id: "m_toeff", season: "sommer", title: "Töff-Ausfahrt nach Arosa", interest: "motor", hostId: "u_sina", weekday: 6, hour: 9, minute: 0, durationMin: 180,
    placeId: "p_obereau", placeName: "Chur", meetPoint: "Obere Au, Parkplatz", lat: 46.8566, lon: 9.5048, level: 2, material: ["Volle Schutzkleidung", "Voller Tank"], capacity: 8,
    attendeeIds: ["u_sina", "u_reto"], note: "360 Kurven hinauf, Kaffee oben, gemütlich zurück.", cover: "r14",
  },
  {
    id: "m_garten", season: "sommer", title: "Beet 12: setzen und giessen", interest: "garten", hostId: "u_tabea", groupId: "g_beet", weekday: 2, hour: 18, minute: 0, durationMin: 90,
    placeName: "Felsberg", meetPoint: "Rheinbrücke Felsberg, Nordseite", lat: 46.8478, lon: 9.4768, level: 1, material: ["Handschuhe"], capacity: 8,
    attendeeIds: ["u_tabea", "u_seraina", "u_jon"], note: "Wer mithilft, nimmt Gemüse mit.", cover: "r16",
  },
];

// ---------- Reels ----------

interface ReelSeed {
  id: Id;
  season: Season;
  media: string[];
  authorId: Id;
  caption: string;
  interest: InterestId;
  placeId?: Id;
  placeName: string;
  hoursAgo: number;
  minute: number;
  meetupId?: Id;
  groupId?: Id;
  likes: number;
}

const REELS: ReelSeed[] = [
  { id: "reel_skitour", season: "winter", media: ["r02"], authorId: "u_ladina", caption: "Erste Spur heute, der Schnee trägt. Am Samstag gehen wir wieder.", interest: "schnee", placeId: "p_brambruesch", placeName: "Brambrüesch", hoursAgo: 7, minute: 48, meetupId: "m_skitour", groupId: "g_frueh", likes: 41 },
  { id: "reel_kochen", season: "immer", media: ["r04-1", "r04-2", "r04-3"], authorId: "u_seraina", caption: "Probelauf für Freitag: gewickelt, überbacken. Und Maluns gab es auch noch.", interest: "kochen", placeName: "Ilanz", hoursAgo: 3, minute: 12, meetupId: "m_kochen", groupId: "g_capuns", likes: 28 },
  { id: "reel_musik", season: "immer", media: ["r05"], authorId: "u_flurin", caption: "Aus der Probe von gestern. Am Samstag ist sie wieder offen.", interest: "musik", placeName: "Chur", hoursAgo: 20, minute: 5, meetupId: "m_musik", groupId: "g_probe", likes: 19 },
  { id: "reel_klettern", season: "immer", media: ["r07"], authorId: "u_andri", caption: "Das neue Problem in der Ecke. Am Donnerstag versuchen wir es zusammen.", interest: "klettern", placeName: "Chur", hoursAgo: 5, minute: 31, meetupId: "m_klettern", groupId: "g_griff", likes: 33 },
  { id: "reel_spiele", season: "immer", media: ["r08"], authorId: "u_mara", caption: "Letzte Woche wurde es halb eins. Am Donnerstag wieder am Arcas.", interest: "spiele", placeId: "p_chur", placeName: "Chur Altstadt", hoursAgo: 2, minute: 44, meetupId: "m_spiele", groupId: "g_jass", likes: 15 },
  { id: "reel_foto", season: "winter", media: ["r11"], authorId: "u_elena", caption: "Der Arcas gestern, kurz nach der blauen Stunde. Am Freitag gehen wir zusammen los.", interest: "foto", placeId: "p_chur", placeName: "Chur Altstadt", hoursAgo: 22, minute: 2, meetupId: "m_foto", groupId: "g_blau", likes: 52 },
  { id: "reel_toepfern", season: "immer", media: ["r12"], authorId: "u_curdin", caption: "Zentrieren ist das Schwierigste. Am Sonntag zeige ich, wie es geht.", interest: "werken", placeName: "Laax", hoursAgo: 4, minute: 20, meetupId: "m_toepfern", groupId: "g_ton", likes: 24 },
  { id: "reel_oldtimer", season: "sommer", media: ["r03"], authorId: "u_reto", caption: "Der 356er hat es bis Arosa geschafft. Offen, die ganze Strecke.", interest: "motor", placeName: "Arosa", hoursAgo: 9, minute: 15, groupId: "g_garage", likes: 37 },
  { id: "reel_lauf", season: "sommer", media: ["r09"], authorId: "u_jon", caption: "Ferienlauf über Vitoria-Gasteiz. Am Samstag wieder am Rhein.", interest: "laufen", placeName: "Vitoria-Gasteiz", hoursAgo: 8, minute: 36, meetupId: "m_lauf", groupId: "g_lauf", likes: 12 },
  { id: "reel_kanu", season: "sommer", media: ["r17"], authorId: "u_gian", caption: "Fünf Boote unter den weissen Wänden. Samstags fahren wir ab Ilanz.", interest: "wasser", placeId: "p_rheinschlucht", placeName: "Ruinaulta", hoursAgo: 6, minute: 14, meetupId: "m_kanu", groupId: "g_paddel", likes: 63 },
  { id: "reel_koritnica", season: "sommer", media: ["r01"], authorId: "u_andri", caption: "Paddelwoche an der Koritnica. Die Helmkamera lief mit.", interest: "wasser", placeName: "Koritnica, Slowenien", hoursAgo: 12, minute: 9, groupId: "g_paddel", likes: 44 },
  { id: "reel_bike", season: "sommer", media: ["r06"], authorId: "u_nina", caption: "Feierabendrunde. Der Trail war trocken und leer.", interest: "velo", placeName: "Lenzerheide", hoursAgo: 18, minute: 40, meetupId: "m_bike", groupId: "g_trail", likes: 47 },
  { id: "reel_see", season: "sommer", media: ["r10"], authorId: "u_elena", caption: "Der Heidsee, bevor die Wolken kamen. Am Sonntag gehen wir schwimmen.", interest: "wasser", placeId: "p_heidsee", placeName: "Heidsee", hoursAgo: 5, minute: 3, meetupId: "m_schwimmen", likes: 58 },
  { id: "reel_wandern", season: "sommer", media: ["r13-1", "r13-2", "r13-3"], authorId: "u_andri", caption: "Drei Bilder aus dem Engadin: Weg, See, Hütte. Am Samstag gehen wir auf den Calanda.", interest: "berg", placeName: "Oberengadin", hoursAgo: 10, minute: 22, meetupId: "m_calanda", likes: 71 },
  { id: "reel_toeff", season: "sommer", media: ["r14"], authorId: "u_sina", caption: "Pause am Stilfserjoch. Die nächste Ausfahrt geht nach Arosa.", interest: "motor", placeName: "Stilfserjoch", hoursAgo: 11, minute: 8, meetupId: "m_toeff", likes: 22 },
  { id: "reel_volley", season: "sommer", media: ["r15"], authorId: "u_luca", caption: "Netz hoch auf Reisen: zwei gegen zwei am Strand von Barcelona.", interest: "ball", placeName: "Barcelona", hoursAgo: 21, minute: 27, groupId: "g_netz", likes: 17 },
  { id: "reel_garten", season: "sommer", media: ["r16"], authorId: "u_tabea", caption: "Die Setzlinge sind drin. Wer am Mittwoch giesst, nimmt später Gemüse mit.", interest: "garten", placeName: "Felsberg", hoursAgo: 4, minute: 51, meetupId: "m_garten", groupId: "g_beet", likes: 14 },
];

// ---------- Chats ----------

interface ChatSeed {
  chatId: Id;
  lines: [from: Id, minutesAgo: number, text: string][];
}

const CHATS: ChatSeed[] = [
  { chatId: "meetup:m_skitour", lines: [["u_ladina", 190, "Lawinenbulletin schaue ich am Freitagabend an und schreibe es hier."], ["u_nina", 172, "Ich bringe Tee für alle."], ["u_luca", 95, "Hat jemand ein zweites Paar Harscheisen? Meine sind beim Service."], ["u_andri", 80, "Ja, ich nehme eines mit."]] },
  { chatId: "meetup:m_langlauf", lines: [["u_nina", 300, "Miete im Dorf macht um 9 Uhr auf. Wer Ski braucht: 9:15 dort."], ["u_tabea", 240, "Ich komme mit dem Postauto, 9:08 an."]] },
  { chatId: "meetup:m_garage", lines: [["u_reto", 400, "Bremsleitungen sind da. Wir brauchen vier Hände."], ["u_sina", 320, "Zwei davon bringe ich."]] },
  { chatId: "meetup:m_klettern", lines: [["u_andri", 260, "Wir sind voll. Wer nicht kann, bitte früh absagen, dann rückt jemand nach."]] },
  { chatId: "meetup:m_spiele", lines: [["u_mara", 380, "Ich bringe das Spiel mit den Zügen und etwas Kurzes zum Aufwärmen."], ["u_reto", 330, "Ich bringe Nussgipfel."], ["u_flurin", 120, "Komme zehn Minuten später, fangt ruhig an."]] },
  { chatId: "meetup:m_kochen", lines: [["u_seraina", 420, "Mangold ist geerntet. Wer mag Capuns mit Landjäger, wer ohne Fleisch?"], ["u_elena", 390, "Ohne, bitte."], ["u_jon", 200, "Mit. Und ich wasche ab."]] },
  { chatId: "meetup:m_foto", lines: [["u_elena", 500, "Blau wird es etwa um 17:10. Wir laufen zuerst hoch zum Hof."], ["u_gian", 450, "Stativ nehme ich mit, falls jemand eines braucht."]] },
  { chatId: "meetup:m_lauf", lines: [["u_jon", 600, "Bei Glatteis laufen wir die Runde auf dem Damm."], ["u_tabea", 520, "Luna kommt auch mit."]] },
  { chatId: "meetup:m_musik", lines: [["u_flurin", 700, "Der Proberaum hat ein Klavier und zwei Gitarren zum Ausleihen."]] },
  { chatId: "meetup:m_toepfern", lines: [["u_curdin", 610, "Der Ton ist vorbereitet. Fingernägel kurz hilft."]] },
  { chatId: "meetup:m_hunde", lines: [["u_tabea", 480, "Balu ist dabei. Er ist gross, aber er weiss es nicht."]] },
  { chatId: "meetup:m_volley", lines: [["u_luca", 900, "Halle ist bis 20:45 reserviert."]] },
  { chatId: "meetup:m_kanu", lines: [["u_gian", 240, "Pegel ist gut. Boote stehen ab 9 Uhr bereit."], ["u_andri", 200, "Ich fahre hinten im Zweier, wer will vorne?"]] },
  { chatId: "meetup:m_bike", lines: [["u_nina", 310, "Trail ist trocken. Licht mitnehmen, falls es später wird."]] },
  { chatId: "meetup:m_schwimmen", lines: [["u_elena", 280, "Ich bringe eine Melone."]] },
  { chatId: "meetup:m_calanda", lines: [["u_andri", 520, "Abmarsch pünktlich um halb sechs. Es wird heiss."]] },
  { chatId: "meetup:m_toeff", lines: [["u_sina", 460, "Wir fahren gestaffelt, niemand muss dranbleiben."]] },
  { chatId: "meetup:m_garten", lines: [["u_tabea", 350, "Giesskannen stehen im Schopf."]] },
  { chatId: "group:g_frueh", lines: [["u_ladina", 1500, "Wer hat am Wochenende Zeit? Ich schaue den Dreibündenstein an."], ["u_nina", 1440, "Samstag passt."], ["u_sina", 1300, "Ich bin erst im Januar wieder dabei."]] },
  { chatId: "group:g_paddel", lines: [["u_gian", 2000, "Boote sind eingewintert. Im Mai geht es wieder los."], ["u_jon", 1900, "Ich zähle die Wochen."]] },
  { chatId: "group:g_garage", lines: [["u_reto", 1700, "Hebebühne ist am Donnerstag frei."]] },
  { chatId: "group:g_capuns", lines: [["u_seraina", 1600, "Freitag Capuns. Nächstes Mal Maluns?"], ["u_mara", 1500, "Maluns, ja. Mit Apfelmus."]] },
  { chatId: "group:g_probe", lines: [["u_flurin", 1800, "Samstag 16 Uhr. Wer will, bringt ein Lied mit."]] },
  { chatId: "group:g_trail", lines: [["u_nina", 2400, "Winterpause auf dem Trail. Wer Lust auf Langlauf hat: Sonntag."]] },
  { chatId: "group:g_griff", lines: [["u_andri", 900, "Donnerstag ist voll. Nächste Woche mache ich zwei Termine."], ["u_luca", 850, "Danke fürs Organisieren."]] },
  { chatId: "group:g_jass", lines: [["u_mara", 1200, "Donnerstag am Arcas. Vier Plätze sind noch frei."], ["u_tabea", 1100, "Ich bringe eine Freundin mit, wenn das geht."], ["u_mara", 1090, "Klar. Sie soll über die App zusagen, dann stimmt die Zahl."]] },
  { chatId: "group:g_lauf", lines: [["u_jon", 1000, "Samstag 9 Uhr wie immer."]] },
  { chatId: "group:g_blau", lines: [["u_elena", 1300, "Freitag Altstadt. Handy reicht völlig."]] },
  { chatId: "group:g_ton", lines: [["u_curdin", 1400, "Ofen läuft am Montag. Wer hat noch Stücke zum Brennen?"]] },
  { chatId: "group:g_netz", lines: [["u_luca", 1250, "Dienstag Halle. Wir sind bisher fünf."]] },
  { chatId: "group:g_beet", lines: [["u_tabea", 2600, "Beete sind abgedeckt. Im März säen wir wieder."]] },
];

// ---------- Zusammenbau ----------

export function buildSeed(now: Date): World {
  const users: Record<Id, User> = {};
  for (const u of PEOPLE) users[u.id] = u;

  const places: Record<Id, Place> = {};
  for (const p of PLACES) places[p.id] = p;

  const groups: Record<Id, Group> = {};
  for (const g of GROUPS) groups[g.id] = g;

  const meetups: Record<Id, Meetup> = {};
  for (const m of MEETUPS) {
    if (!inSeason(m.season, now)) continue;
    const { season: _season, weekday, hour, minute, cover, waitlistIds, ...rest } = m;
    meetups[m.id] = {
      ...rest,
      start: nextWeekday(now, weekday, hour, minute).toISOString(),
      waitlistIds: waitlistIds ?? [],
      cover: cover ? media(cover) : undefined,
    };
  }

  const reels: Reel[] = [];
  REELS.forEach((r, i) => {
    const slides = r.media.map(media).filter((m): m is Media => !!m);
    if (slides.length === 0) return;
    const current = inSeason(r.season, now);
    const takenAt = current
      ? recently(now, r.hoursAgo, r.minute)
      : lastSeasonDay(now, r.season, i * 3, 8 + (r.hoursAgo % 10), r.minute);
    reels.push({
      id: r.id,
      authorId: r.authorId,
      slides,
      caption: r.caption,
      interest: r.interest,
      placeId: r.placeId,
      placeName: r.placeName,
      takenAt: takenAt.toISOString(),
      meetupId: r.meetupId && meetups[r.meetupId] ? r.meetupId : undefined,
      groupId: r.groupId,
      likes: r.likes,
    });
  });

  const messages: Message[] = [];
  for (const c of CHATS) {
    c.lines.forEach(([fromId, minutesAgo, text], i) => {
      messages.push({ id: `${c.chatId}#${i}`, chatId: c.chatId, fromId, text, at: new Date(now.getTime() - minutesAgo * MIN).toISOString() });
    });
  }

  return { users, places, groups, meetups, reels, stories: [], chats: {}, messages };
}

export const REGIONS = ["Chur", "Domat/Ems", "Felsberg", "Flims", "Ilanz", "Laax", "Landquart", "Lenzerheide", "Thusis", "Trin", "Arosa"];
