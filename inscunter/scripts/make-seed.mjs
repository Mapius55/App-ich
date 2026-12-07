// Macht aus `supabase/beispielwelt.json` die Datei `supabase/seed.sql`: die Beispiel-Welt für den Server.
// Vorher wird geprüft: Jedes Bild liegt in `public/media` und hat einen Bildnachweis,
// jede Kennung kommt nur einmal vor, und jeder Text passt in sein Feld.
//
// Aufruf:  node scripts/make-seed.mjs            prüft und schreibt supabase/seed.sql
//          node scripts/make-seed.mjs --pruefen  prüft nur
//
// Einspielen (lokal):  psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/seed.sql
// Die Datei darf beliebig oft eingespielt werden. Sie fasst nur Beispiel-Zeilen an (sample = true).

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nurPruefen = process.argv.includes("--pruefen");
const welt = JSON.parse(readFileSync(join(root, "supabase", "beispielwelt.json"), "utf8"));
const credits = JSON.parse(readFileSync(join(root, "src", "data", "beispiel-credits.json"), "utf8"));

// ---------- Prüfen ----------

const fehler = [];
const hinweise = [];
const muss = (ok, text) => { if (!ok) fehler.push(text); };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KENNUNG = /^[A-Za-z0-9_-]{3,60}$/;
const BENUTZER = /^[a-z0-9][a-z0-9._]{2,19}$/;
const UHR = /^([01]\d|2[0-3]):[0-5]\d$/;
/** So lang ist der Satz in der App höchstens (CAPTION_MAX in src/domain/rules.ts). Die Datenbank liesse 80 zu. */
const SATZ_APP = 44;
const WORT_MAX = 24;

const lang = (s) => [...String(s)].length;
const text = (s, max, was, min = 0) => {
  muss(typeof s === "string" && lang(s) >= min && lang(s) <= max, `${was}: ${typeof s === "string" ? lang(s) : "kein"} Zeichen, erlaubt ${min} bis ${max}`);
  // Schweizer Rechtschreibung: kein Eszett.
  muss(typeof s !== "string" || !s.includes("ß"), `${was}: enthält ein ß`);
};

const einmal = new Set();
const neu = (art, id) => { muss(!einmal.has(`${art}:${id}`), `${art} ${id} kommt doppelt vor`); einmal.add(`${art}:${id}`); };

const nachweis = new Map(credits.map((c) => [c.id, c]));
muss(nachweis.size === credits.length, "Bildnachweise: eine Kennung kommt doppelt vor");
let bytes = 0;
for (const c of credits) {
  for (const feld of ["id", "file", "kind", "title", "author", "license", "licenseUrl", "source", "changes", "seen"]) muss(typeof c[feld] === "string" && c[feld] !== "", `Bildnachweis ${c.id}: ${feld} fehlt`);
  const pfad = join(root, "public", "media", String(c.file));
  if (existsSync(pfad)) bytes += statSync(pfad).size;
  else muss(false, `Bildnachweis ${c.id}: Datei public/media/${c.file} fehlt`);
}

const benutzt = new Set();
/** Ein Bild der Beispiel-Welt, wie es in der Datenbank steht. */
const bild = (id, wo) => {
  const c = nachweis.get(id);
  muss(!!c, `${wo}: Bild ${id} hat keinen Bildnachweis`);
  benutzt.add(id);
  const m = { kind: "photo", url: c ? c.file : `${id}.jpg`, credit: id };
  muss(/^[A-Za-z0-9._-]{1,80}$/.test(m.url) && Buffer.byteLength(JSON.stringify(m)) <= 600, `${wo}: Bild ${id} passt nicht in die Datenbank`);
  return m;
};
const wort = (t, wo) => {
  if (t == null) return null;
  text(t, WORT_MAX, `${wo}: Wort`, 1);
  return { kind: "wort", at: 0, x: 24, y: 644, text: t, align: "links" };
};

// Leute
const leute = new Map();
for (const p of welt.leute) {
  const wo = `Profil ${p.username}`;
  muss(UUID.test(p.id), `${wo}: id ist keine uuid`);
  muss(BENUTZER.test(p.username), `${wo}: Benutzername hat die falsche Form`);
  neu("Profil", p.id); neu("Benutzername", p.username);
  text(p.name, 40, `${wo}: name`, 1); text(p.region, 40, `${wo}: region`);
  if (p.about != null) text(p.about, 40, `${wo}: about`, 1);
  muss(Number.isInteger(p.followers) && p.followers >= 0 && p.followers <= 100000, `${wo}: followers`);
  leute.set(p.username, { ...p, avatar: p.avatar ? bild(p.avatar, wo) : null, photo: p.photo ? bild(p.photo, wo) : null });
}
const wer = (username, wo) => {
  const p = leute.get(username);
  muss(!!p, `${wo}: ${username} gibt es nicht`);
  return p ? p.id : "00000000-0000-4000-8000-000000000000";
};

// Treffen
const treffen = new Map();
const dabei = [];
for (const t of welt.treffen) {
  const wo = `Treffen ${t.id}`;
  muss(KENNUNG.test(t.id), `${wo}: Kennung hat die falsche Form`); neu("Treffen", t.id);
  text(t.title, 60, `${wo}: title`, 1); text(t.short, 40, `${wo}: short`); text(t.runde, 60, `${wo}: runde`);
  text(t.place, 80, `${wo}: place`); text(t.region, 40, `${wo}: region`); text(t.facts, 120, `${wo}: facts`);
  if (t.after != null) text(t.after, 60, `${wo}: after`, 1);
  muss(Number.isInteger(t.wochentag) && t.wochentag >= 1 && t.wochentag <= 7, `${wo}: wochentag 1 bis 7`);
  muss(UHR.test(t.uhr), `${wo}: uhr als HH:MM`);
  muss(Number.isInteger(t.vor_wochen) && t.vor_wochen >= 0 && t.vor_wochen <= 50, `${wo}: vor_wochen`);
  muss(Number.isInteger(t.dauer_min) && t.dauer_min >= 30 && t.dauer_min <= 1440, `${wo}: dauer_min 30 bis 1440`);
  muss(Number.isInteger(t.capacity) && t.capacity >= 2 && t.capacity <= 20, `${wo}: capacity 2 bis 20`);
  muss(["g", "w", "d", "h"].includes(t.form), `${wo}: form`);
  if (t.way != null) {
    muss(["line", "from", "to"].every((k) => typeof t.way[k] === "string") && Number.isFinite(t.way.wait), `${wo}: way braucht line, from, to, wait`);
    muss(Buffer.byteLength(JSON.stringify(t.way)) <= 400, `${wo}: way ist zu lang`);
  }
  const host = wer(t.host, wo);
  const gaeste = t.dabei.map((u) => wer(u, wo));
  muss(new Set([host, ...gaeste]).size === gaeste.length + 1, `${wo}: jemand steht doppelt in dabei (der Gastgeber ist immer dabei)`);
  muss(gaeste.length + 1 <= t.capacity, `${wo}: mehr Zusagen als Plätze`);
  [host, ...gaeste].forEach((id, nr) => dabei.push({ treffen: t.id, id, nr }));
  treffen.set(t.id, { ...t, host, cover: bild(t.cover, wo), mit: new Set([host, ...gaeste]) });
}

// Beiträge und Kommentare
const beitraege = [];
const kommentare = [];
for (const r of welt.beitraege) {
  const wo = `Beitrag ${r.id}`;
  muss(KENNUNG.test(r.id), `${wo}: Kennung hat die falsche Form`); neu("Beitrag", r.id);
  const author = wer(r.von, wo);
  muss(Array.isArray(r.bilder) && r.bilder.length >= 1 && r.bilder.length <= 8, `${wo}: 1 bis 8 Bilder`);
  text(r.satz, 80, `${wo}: satz`, 1);
  if (typeof r.satz === "string" && lang(r.satz) > SATZ_APP) hinweise.push(`${wo}: Der Satz hat ${lang(r.satz)} Zeichen. Die App zeigt eine Zeile und lässt beim Schreiben ${SATZ_APP} zu.`);
  const slides = r.bilder.map((b) => bild(b, wo));
  const w = wort(r.wort, wo);
  const parts = w ? slides.map((_, i) => (i === 0 ? [w] : [])) : null;
  const t = r.treffen == null ? null : treffen.get(r.treffen);
  muss(r.treffen == null || !!t, `${wo}: Treffen ${r.treffen} gibt es nicht`);
  if (t) muss(t.mit.has(author), `${wo}: ${r.von} ist bei ${t.id} nicht dabei`);
  const z = r.wann ?? {};
  const art = ["vor_min", "vor_tagen", "nach_treffen_std"].filter((k) => z[k] != null);
  muss(art.length === 1, `${wo}: wann braucht genau eines von vor_min, vor_tagen, nach_treffen_std`);
  if (z.vor_min != null) muss(Number.isFinite(z.vor_min) && z.vor_min >= 5 && z.vor_min <= 60 * 24 * 40, `${wo}: vor_min`);
  if (z.vor_tagen != null) muss(Number.isInteger(z.vor_tagen) && z.vor_tagen >= 1 && z.vor_tagen <= 60 && UHR.test(z.uhr ?? ""), `${wo}: vor_tagen ab 1, mit uhr als HH:MM`);
  if (z.nach_treffen_std != null) muss(!!t && t.vor_wochen > 0 && z.nach_treffen_std > 0 && z.nach_treffen_std <= 72, `${wo}: nach_treffen_std braucht ein vergangenes Treffen`);
  beitraege.push({ id: r.id, author, slides, parts, caption: r.satz, vor_min: z.vor_min ?? null, vor_tagen: z.vor_tagen ?? null, uhr: z.uhr ?? null, treffen: r.treffen ?? null, nach_std: z.nach_treffen_std ?? null });
  let davor = 0;
  (r.kommentare ?? []).forEach((k, nr, alle) => {
    const kwo = `Kommentar ${k.id}`;
    muss(KENNUNG.test(k.id), `${kwo}: Kennung hat die falsche Form`); neu("Kommentar", k.id);
    text(k.text, 280, `${kwo}: text`, 1);
    muss(Number.isInteger(k.nach_min) && k.nach_min > davor, `${kwo}: nach_min muss steigen`);
    if (z.vor_min != null) muss(k.nach_min < z.vor_min, `${kwo}: steht nach «jetzt» (der Beitrag ist erst ${z.vor_min} Minuten alt)`);
    davor = k.nach_min;
    muss(k.treffen == null || treffen.has(k.treffen), `${kwo}: Treffen ${k.treffen} gibt es nicht`);
    kommentare.push({ id: k.id, reel: r.id, author: wer(k.von, kwo), body: k.text, nach_min: k.nach_min, nr, anzahl: alle.length, treffen: k.treffen ?? null });
  });
}

// Stories
const stories = [];
for (const s of welt.stories) {
  const wo = `Story ${s.id}`;
  muss(KENNUNG.test(s.id), `${wo}: Kennung hat die falsche Form`); neu("Story", s.id);
  muss(Number.isFinite(s.vor_std) && s.vor_std > 0 && s.vor_std <= 22, `${wo}: vor_std zwischen 0 und 22`);
  const w = wort(s.wort, wo);
  muss(s.treffen == null || treffen.has(s.treffen), `${wo}: Treffen ${s.treffen} gibt es nicht`);
  stories.push({ id: s.id, author: wer(s.von, wo), media: bild(s.bild, wo), parts: w ? [w] : null, vor_std: s.vor_std, treffen: s.treffen ?? null });
}

for (const c of credits) if (!benutzt.has(c.id)) hinweise.push(`Bild ${c.id} hat einen Nachweis, kommt in der Welt aber nicht vor.`);

console.log(`Beispiel-Welt: ${leute.size} Profile, ${beitraege.length} Beiträge, ${stories.length} Stories, ${treffen.size} Treffen (${[...treffen.values()].filter((t) => t.vor_wochen === 0).length} stehen an), ${dabei.length} Zusagen, ${kommentare.length} Kommentare.`);
console.log(`Bilder: ${credits.length} Dateien mit Nachweis, ${benutzt.size} verwendet, zusammen ${(bytes / 1e6).toFixed(1)} MB.`);
hinweise.forEach((h) => console.log(`Hinweis: ${h}`));
if (fehler.length) {
  console.error(`\n${fehler.length} Fehler:`);
  fehler.forEach((f) => console.error(` - ${f}`));
  process.exit(1);
}
if (nurPruefen) process.exit(0);

// ---------- SQL ----------

const q = (v) => (v == null ? "null" : `'${String(v).replaceAll("'", "''")}'`);
const j = (v) => (v == null ? "null" : `${q(JSON.stringify(v))}::jsonb`);
const n = (v) => (v == null ? "null" : String(v));
const zeilen = (liste, zeile) => liste.map((x) => `  (${zeile(x).join(", ")})`).join(",\n");

const sql = `-- Die Beispiel-Welt von inscunter: erfundene Menschen, Treffen, Beiträge, Stories und Kommentare.
-- Erzeugt von scripts/make-seed.mjs aus supabase/beispielwelt.json. Nicht von Hand ändern: dort ändern und neu erzeugen.
--
-- Die Datei darf beliebig oft eingespielt werden. Sie fasst nur Beispiel-Zeilen an (sample = true):
--   * Was im Satz steht, wird eingefügt oder auf den Stand der Datei gebracht. Echte Herzen, Kommentare und Zusagen daran bleiben.
--   * Die Zeiten rechnen ab «jetzt»: Nach dem Einspielen stehen die Treffen wieder an und die Beiträge sind wieder frisch.
--   * Beispiel-Zeilen, die nicht mehr im Satz stehen, fallen weg, samt dem, was daran hängt.
--   * Wiederholungen von Beispiel-Treffen (Kennung mit «~»), die noch anstehen, fallen weg, wenn kein echter Mensch zugesagt hat.
--     Hat einer zugesagt, bleibt die Wiederholung stehen, und das Treffen selbst steht eine Woche davor.

begin;

-- Die Auslöser der App (Urheber, Zeit, Grenzen) gelten für Beispiel-Inhalte nicht.
select set_config('inscunter.pflege', '1', true);

-- ---------- Menschen ----------

create temp table bw_leute (id uuid primary key, username text, name text, about text, region text, avatar jsonb, photo jsonb, followers integer) on commit drop;
insert into bw_leute values
${zeilen([...leute.values()], (p) => [q(p.id), q(p.username), q(p.name), q(p.about), q(p.region), j(p.avatar), j(p.photo), n(p.followers)])};

-- Hat ein echtes Konto schon denselben Benutzernamen, bekommt der Beispiel-Mensch ein «.b» dahinter.
insert into public.profiles (id, username, name, about, region, avatar, photo, followers_base, sample)
select l.id, case when exists (select 1 from public.profiles p where p.username = l.username and p.id <> l.id) then left(l.username, 18) || '.b' else l.username end,
       l.name, l.about, l.region, l.avatar, l.photo, l.followers, true
from bw_leute l
on conflict (id) do update set username = excluded.username, name = excluded.name, about = excluded.about, region = excluded.region,
  avatar = excluded.avatar, photo = excluded.photo, followers_base = excluded.followers_base
  where public.profiles.sample;

-- ---------- Treffen ----------
-- wtag: 1 = Montag bis 7 = Sonntag, Uhrzeit in Zürcher Zeit.
-- wochen = 0: der nächste solche Wochentag, frühestens in 3 Stunden; er kommt jede Woche wieder (weekly).
-- wochen > 0: der letzte solche Wochentag, der vorbei ist, und von dort so viele Wochen zurück, minus eine.

create temp table bw_treffen (id text primary key, host uuid, title text, short text, runde text, wtag integer, uhr time, wochen integer, dauer integer,
  place text, region text, facts text, capacity integer, cover jsonb, form text, after text, way jsonb, fuer text, start timestamptz, weekly boolean) on commit drop;
insert into bw_treffen (id, host, title, short, runde, wtag, uhr, wochen, dauer, place, region, facts, capacity, cover, form, after, way, fuer) values
${zeilen([...treffen.values()], (t) => [q(t.id), q(t.host), q(t.title), q(t.short), q(t.runde), n(t.wochentag), q(t.uhr), n(t.vor_wochen), n(t.dauer_min), q(t.place), q(t.region), q(t.facts), n(t.capacity), j(t.cover), q(t.form), q(t.after), j(t.way), q(t.fuer ?? "alle")])};

update bw_treffen t set weekly = (t.wochen = 0), start = (
  select (case
    when t.wochen = 0 then case when k.tag <= z.jetzt + interval '3 hours' then k.tag + interval '7 days' else k.tag end
    else (case when k.tag - interval '7 days' + make_interval(mins => t.dauer) > z.jetzt - interval '2 hours' then k.tag - interval '14 days' else k.tag - interval '7 days' end)
         - make_interval(days => 7 * (t.wochen - 1))
  end) at time zone 'Europe/Zurich'
  from (select now() at time zone 'Europe/Zurich' as jetzt) z,
       lateral (select date_trunc('day', z.jetzt) + make_interval(days => (t.wtag - extract(isodow from z.jetzt)::integer + 7) % 7) + t.uhr as tag) k);

-- Wiederholungen (Kennung mit «~»), die noch anstehen, fallen weg: Das Treffen selbst steht gleich wieder an.
delete from public.meetups m
where m.sample and m.id like '%~%' and m.start > now()
  and not exists (select 1 from public.attendance a join public.profiles p on p.id = a.user_id where a.meetup_id = m.id and not p.sample);

-- Hat ein echter Mensch für eine Wiederholung zugesagt, bleibt sie stehen und kommt weiter jede Woche wieder.
-- Das Treffen selbst steht dann eine Woche davor und ist vorbei, sonst stünde derselbe Abend zweimal an.
update bw_treffen t set weekly = false, start = c.start - interval '7 days'
from (select split_part(id, '~', 1) as basis, min(start) as start from public.meetups where sample and id like '%~%' and start > now() group by 1) c
where c.basis = t.id and t.wochen = 0;

-- Sonst kommt nur das Treffen selbst wieder, nicht auch noch eine ältere Wiederholung.
update public.meetups m set weekly = false
where m.sample and m.weekly and m.id like '%~%' and m.start <= now()
  and exists (select 1 from bw_treffen t where t.id = split_part(m.id, '~', 1));

insert into public.meetups (id, host, title, short, runde, start, duration_min, place, region, facts, capacity, cover, form, after, way, fuer, sample, weekly)
select id, host, title, short, runde, start, dauer, place, region, facts, capacity, cover, form, after, way, fuer, true, weekly from bw_treffen
on conflict (id) do update set host = excluded.host, title = excluded.title, short = excluded.short, runde = excluded.runde, start = excluded.start,
  duration_min = excluded.duration_min, place = excluded.place, region = excluded.region, facts = excluded.facts, capacity = excluded.capacity,
  cover = excluded.cover, form = excluded.form, after = excluded.after, way = excluded.way, fuer = excluded.fuer, weekly = excluded.weekly
  where public.meetups.sample;

-- Zusagen: Wer einlädt, steht zuerst (nr 0).
create temp table bw_dabei (meetup_id text, user_id uuid, nr integer, primary key (meetup_id, user_id)) on commit drop;
insert into bw_dabei values
${zeilen(dabei, (d) => [q(d.treffen), q(d.id), n(d.nr)])};

delete from public.attendance a using public.profiles p
where p.id = a.user_id and p.sample and a.meetup_id in (select id from bw_treffen)
  and not exists (select 1 from bw_dabei d where d.meetup_id = a.meetup_id and d.user_id = a.user_id);

insert into public.attendance (meetup_id, user_id, missed, created_at)
select d.meetup_id, d.user_id, false, least(t.start, now()) - interval '9 days' + make_interval(hours => d.nr * 7)
from bw_dabei d join bw_treffen t on t.id = d.meetup_id
on conflict (meetup_id, user_id) do update set missed = false, created_at = excluded.created_at;

-- ---------- Beiträge ----------
-- Genau eine Zeitangabe je Beitrag: vor_min (Minuten vor jetzt), vor_tagen + uhr (Zürcher Zeit) oder nach_std (Stunden nach dem Beginn des Treffens).

create temp table bw_reels (id text primary key, author uuid, slides jsonb, parts jsonb, caption text, vor_min integer, vor_tagen integer, uhr time, treffen text, nach_std numeric) on commit drop;
insert into bw_reels values
${zeilen(beitraege, (r) => [q(r.id), q(r.author), j(r.slides), j(r.parts), q(r.caption), n(r.vor_min), n(r.vor_tagen), q(r.uhr), q(r.treffen), n(r.nach_std)])};

insert into public.reels (id, author, slides, parts, caption, taken_at, meetup_id, sample)
select r.id, r.author, r.slides, r.parts, r.caption,
  least(now() - interval '5 minutes', case
    when r.vor_min is not null then now() - make_interval(mins => r.vor_min)
    when r.vor_tagen is not null then (date_trunc('day', now() at time zone 'Europe/Zurich') - make_interval(days => r.vor_tagen) + r.uhr) at time zone 'Europe/Zurich'
    else (select t.start from bw_treffen t where t.id = r.treffen) + make_interval(mins => (r.nach_std * 60)::integer)
  end),
  r.treffen, true
from bw_reels r
on conflict (id) do update set author = excluded.author, slides = excluded.slides, parts = excluded.parts, caption = excluded.caption,
  taken_at = excluded.taken_at, meetup_id = excluded.meetup_id
  where public.reels.sample;

-- ---------- Kommentare ----------
-- nach_min: Minuten nach dem Beitrag. Nie nach «jetzt», und in der Reihenfolge der Datei.

create temp table bw_komm (id text primary key, reel_id text, author uuid, body text, nach_min integer, nr integer, anzahl integer, treffen text) on commit drop;
insert into bw_komm values
${zeilen(kommentare, (k) => [q(k.id), q(k.reel), q(k.author), q(k.body), n(k.nach_min), n(k.nr), n(k.anzahl), q(k.treffen)])};

insert into public.comments (id, reel_id, author, body, at, meetup_id, sample)
select k.id, k.reel_id, k.author, k.body, least(r.taken_at + make_interval(mins => k.nach_min), now() - make_interval(secs => 20 * (k.anzahl - k.nr))), k.treffen, true
from bw_komm k join public.reels r on r.id = k.reel_id
on conflict (id) do update set reel_id = excluded.reel_id, author = excluded.author, body = excluded.body, at = excluded.at, meetup_id = excluded.meetup_id
  where public.comments.sample;

-- ---------- Stories ----------
-- An Beispiel-Stories hängt nichts: alle weg und neu, so bleibt keine umbenannte (Kennung mit «~») doppelt stehen.

delete from public.stories where sample;
insert into public.stories (id, author, media, parts, at, meetup_id, sample) values
${zeilen(stories, (s) => [q(s.id), q(s.author), j(s.media), j(s.parts), `now() - make_interval(mins => ${Math.round(s.vor_std * 60)})`, q(s.treffen), "true"])};

-- ---------- Was nicht mehr im Satz steht ----------

delete from public.comments c where c.sample and not exists (select 1 from bw_komm k where k.id = c.id);
delete from public.reels r where r.sample and not exists (select 1 from bw_reels b where b.id = r.id);
delete from public.meetups m where m.sample and not exists (select 1 from bw_treffen t where t.id = split_part(m.id, '~', 1));
delete from public.profiles p where p.sample and not exists (select 1 from bw_leute l where l.id = p.id);

commit;
`;

writeFileSync(join(root, "supabase", "seed.sql"), sql);
console.log(`Geschrieben: supabase/seed.sql (${(Buffer.byteLength(sql) / 1000).toFixed(0)} KB).`);
