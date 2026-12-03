// Entdecken: Suche, Karte mit Treffen und Orten, Treffen in der Nähe.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from "react";
import map from "../../data/map.json";
import type { Id, InterestId, Meetup, Place } from "../../domain/types";
import { ME } from "../../domain/types";
import { INTERESTS, interestLabel } from "../../domain/interests";
import { inFrame, project, type Point } from "../../domain/geo";
import { fmtStamp } from "../../domain/time";
import { upcomingMeetups } from "../../app/world";
import { MEDIA_BASE, useAppState, useNav, useNow, useWorld } from "../context";
import { Empty, Icon, IconButton, MeetupRow, PersonRow } from "../kit";
import { GroupRow } from "./Gruppen";
import { PlaceCover, PlaceRow } from "./Place";
import "../styles/entdecken.css";

const SCALES = [0.5, 0.75, 1] as const;
type Scale = (typeof SCALES)[number];

/** Treffen, die auf der Karte näher beieinanderliegen, teilen sich einen Pin. */
const CLUSTER_PX = 14;
/** Liegt ein Ort so nah an einem Treffen-Pin, rückt sein Etikett daneben. */
const BESIDE_PX = 18;
/** So viele Treffen zeigt «In der Nähe», bevor man aufklappt. */
const NEARBY = 6;

/** Postplatz Chur: die Mitte der Karte beim ersten Öffnen */
const START = project(46.8508, 9.5306, map);

interface Cluster {
  /** Id des ersten Treffens, bleibt beim Zoomen möglichst stabil */
  key: Id;
  x: number;
  y: number;
  meetups: Meetup[];
}

function clusterMeetups(meetups: Meetup[], scale: number): Cluster[] {
  const out: Cluster[] = [];
  for (const m of meetups) {
    const p = project(m.lat, m.lon, map);
    if (!inFrame(p, map)) continue;
    const x = p.x * scale;
    const y = p.y * scale;
    const hit = out.find((c) => Math.hypot(c.x - x, c.y - y) < CLUSTER_PX);
    if (hit) hit.meetups.push(m);
    else out.push({ key: m.id, x, y, meetups: [m] });
  }
  return out;
}

function pinLabel(c: Cluster): string {
  const parts = c.meetups.map((m) => `${m.title}, ${fmtStamp(new Date(m.start))}`);
  return c.meetups.length === 1 ? `Treffen: ${parts[0]}` : `${c.meetups.length} Treffen: ${parts.join("; ")}`;
}

/** Kleinbuchstaben ohne Akzente und Umlautpunkte, damit «topfern» auch «Töpfern» findet. */
function fold(s: string): string {
  return s
    .toLocaleLowerCase("de-CH")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// ---------- Karte ----------

function MapBox({
  clusters,
  places,
  scale,
  onScale,
  selectedKey,
  onSelect,
  onPlace,
  center,
}: {
  clusters: Cluster[];
  places: Place[];
  scale: Scale;
  onScale: (s: Scale) => void;
  selectedKey: Id | undefined;
  onSelect: (c: Cluster) => void;
  onPlace: (id: Id) => void;
  /** Mitte des sichtbaren Ausschnitts in Bildpunkten. Bleibt erhalten, wenn die Karte kurz verschwindet. */
  center: RefObject<Point>;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const [grabbing, setGrabbing] = useState(false);
  const [broken, setBroken] = useState(false);

  // Beim ersten Anzeigen, nach jedem Zoom-Schritt und wenn sich die Breite ändert
  // (Gerät gedreht, Fenster gezogen) dieselbe Stelle in die Mitte holen.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const recenter = () => {
      box.scrollLeft = center.current.x * scale - box.clientWidth / 2;
      box.scrollTop = center.current.y * scale - box.clientHeight / 2;
    };
    recenter();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(recenter);
    observer.observe(box);
    return () => observer.disconnect();
  }, [scale, center]);

  const onScroll = () => {
    const box = boxRef.current;
    if (!box || box.clientWidth === 0) return;
    center.current = {
      x: (box.scrollLeft + box.clientWidth / 2) / scale,
      y: (box.scrollTop + box.clientHeight / 2) / scale,
    };
  };

  // Mit der Maus lässt sich die Karte ziehen; am Handy schiebt der Finger sie von selbst.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const box = e.currentTarget;
    drag.current = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      d.moved = true;
      // Ab hier gehört die Bewegung der Karte, auch wenn der Zeiger sie verlässt.
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ohne Zeiger-Bindung endet das Ziehen am Kartenrand; mehr passiert nicht.
      }
      setGrabbing(true);
    }
    e.currentTarget.scrollLeft = d.left - dx;
    e.currentTarget.scrollTop = d.top - dy;
  };

  const endDrag = () => {
    if (!drag.current) return;
    swallowClick.current = drag.current.moved;
    drag.current = null;
    setGrabbing(false);
  };

  const step = SCALES.indexOf(scale);

  return (
    <div className="ent-mapwrap">
      <div
        ref={boxRef}
        className="ent-map"
        role="region"
        aria-label="Karte von Chur und Umgebung"
        tabIndex={0}
        data-grabbing={grabbing}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          // Nach dem Ziehen soll das Loslassen keinen Pin auslösen.
          if (!swallowClick.current) return;
          swallowClick.current = false;
          e.stopPropagation();
          e.preventDefault();
        }}
      >
        <div className="ent-map__canvas" style={{ width: map.width * scale, height: map.height * scale }}>
          {!broken && (
            <img
              className="ent-map__img"
              src={MEDIA_BASE + "karte.jpg"}
              alt=""
              width={map.width}
              height={map.height}
              draggable={false}
              decoding="async"
              onError={() => setBroken(true)}
            />
          )}

          {places.map((p) => {
            const pt = project(p.lat, p.lon, map);
            if (!inFrame(pt, map)) return null;
            const x = pt.x * scale;
            const y = pt.y * scale;
            const beside = clusters.some((c) => Math.hypot(c.x - x, c.y - y) < BESIDE_PX);
            return (
              <button
                key={p.id}
                type="button"
                className={beside ? "ent-place ent-place--beside" : "ent-place"}
                style={{ left: x, top: y }}
                aria-label={`Ort: ${p.name}`}
                onClick={() => onPlace(p.id)}
              >
                <span className="ent-place__sq" />
                <span className="ent-place__label">{p.name}</span>
              </button>
            );
          })}

          {clusters.map((c) => (
            <button
              key={c.key}
              type="button"
              className="ent-pin"
              style={{ left: c.x, top: c.y }}
              aria-label={pinLabel(c)}
              aria-pressed={c.key === selectedKey}
              onClick={() => onSelect(c)}
            >
              <span className={c.meetups.length > 1 ? "ent-pin__dot ent-pin__dot--n" : "ent-pin__dot"}>
                {c.meetups.length > 1 && c.meetups.length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="ent-zoom">
        {/* `aria-disabled` statt `disabled`: Der Fokus bleibt auf dem Knopf, wenn die Grenze erreicht ist. */}
        <button
          type="button"
          className="iconbtn"
          aria-label="Karte vergrössern"
          aria-disabled={step === SCALES.length - 1}
          onClick={() => onScale(SCALES[Math.min(SCALES.length - 1, step + 1)])}
        >
          <Icon name="plus" />
        </button>
        <button
          type="button"
          className="iconbtn"
          aria-label="Karte verkleinern"
          aria-disabled={step === 0}
          onClick={() => onScale(SCALES[Math.max(0, step - 1)])}
        >
          <Icon name="minus" />
        </button>
      </div>

      {broken && <p className="ent-map__note">Das Kartenbild lädt gerade nicht. Die Punkte stimmen trotzdem.</p>}

      <p className="ent-legend" aria-hidden="true">
        <span className="ent-legend__item">
          <span className="dot" /> Treffen
        </span>
        <span className="ent-legend__item">
          <span className="ent-legend__sq" /> Ort
        </span>
      </p>
      <p className="ent-map__credit">{map.attribution}</p>
    </div>
  );
}

// ---------- Suche ----------

function SearchResults({ query, filter, onAllInterests }: { query: string; filter: InterestId | null; onAllInterests: () => void }) {
  const world = useWorld();
  const state = useAppState();
  const now = useNow();

  const tokens = fold(query).split(/\s+/).filter(Boolean);
  const hit = (...fields: string[]) => {
    const hay = fold(fields.join(" "));
    return tokens.every((t) => hay.includes(t));
  };

  const meetups = upcomingMeetups(world, now).filter(
    (m) => (!filter || m.interest === filter) && hit(m.title, m.placeName, interestLabel(m.interest)),
  );
  const people = Object.values(world.users)
    .filter(
      (u) =>
        u.id !== ME &&
        !state.blocked.includes(u.id) &&
        (!filter || u.interests.includes(filter)) &&
        hit(u.name, u.handle, u.region, ...u.interests.map(interestLabel)),
    )
    .sort((a, b) => a.name.localeCompare(b.name, "de-CH"));
  const groups = Object.values(world.groups).filter(
    (g) => (!filter || g.interest === filter) && hit(g.name, g.region, interestLabel(g.interest)),
  );
  const places = Object.values(world.places).filter((p) => hit(p.name, p.region));

  const total = meetups.length + people.length + groups.length + places.length;

  if (total === 0) {
    return (
      <Empty
        title={`Nichts gefunden für «${query.trim()}».`}
        action={
          filter ? (
            <button type="button" className="btn btn--quiet" onClick={onAllInterests}>
              In allen Interessen suchen
            </button>
          ) : undefined
        }
      >
        {filter
          ? `Der Filter «${interestLabel(filter)}» ist an.`
          : "Versuch es mit einem Ort, einem Hobby oder einem Namen."}
      </Empty>
    );
  }

  return (
    <>
      <p className="vh" role="status">
        {total === 1 ? "1 Treffer" : `${total} Treffer`}
      </p>
      {meetups.length > 0 && (
        <section className="section">
          <div className="section__head">
            <h2 className="h2">Treffen</h2>
          </div>
          <div className="rows">
            {meetups.map((m) => (
              <MeetupRow key={m.id} meetup={m} />
            ))}
          </div>
        </section>
      )}
      {people.length > 0 && (
        <section className="section">
          <div className="section__head">
            <h2 className="h2">Leute</h2>
          </div>
          <div className="rows">
            {people.map((u) => (
              <PersonRow key={u.id} user={u} />
            ))}
          </div>
        </section>
      )}
      {groups.length > 0 && (
        <section className="section">
          <div className="section__head">
            <h2 className="h2">Gruppen</h2>
          </div>
          <div className="rows">
            {groups.map((g) => (
              <GroupRow key={g.id} group={g} />
            ))}
          </div>
        </section>
      )}
      {places.length > 0 && (
        <section className="section">
          <div className="section__head">
            <h2 className="h2">Orte</h2>
          </div>
          <div className="rows">
            {places.map((p) => (
              <PlaceRow key={p.id} place={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

// ---------- Bildschirm ----------

export function EntdeckenScreen() {
  const world = useWorld();
  const state = useAppState();
  const now = useNow();
  const nav = useNav();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<InterestId | null>(null);
  const [scale, setScale] = useState<Scale>(0.5);
  const [selectedId, setSelectedId] = useState<Id | null>(null);
  const [showAll, setShowAll] = useState(false);
  const center = useRef<Point>(START);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hereRef = useRef<HTMLElement>(null);

  const myInterests = state.me.interests;
  const interests = useMemo(
    () => [...INTERESTS.filter((i) => myInterests.includes(i.id)), ...INTERESTS.filter((i) => !myInterests.includes(i.id))],
    [myInterests],
  );

  const upcoming = useMemo(
    () => upcomingMeetups(world, now).filter((m) => !filter || m.interest === filter),
    [world, now, filter],
  );
  const clusters = useMemo(() => clusterMeetups(upcoming, scale), [upcoming, scale]);
  const places = useMemo(() => Object.values(world.places), [world.places]);

  // Die Karte «Hier» zeigt den Pin, zu dem das gewählte Treffen im aktuellen Massstab gehört.
  const here = selectedId ? clusters.find((c) => c.meetups.some((m) => m.id === selectedId)) : undefined;
  const hereWhere = here ? [...new Set(here.meetups.map((m) => m.placeName))].join(", ") : "";

  // Nach dem Antippen eines Pins: Kopf und erste Zeile von «Hier» ins Bild holen,
  // aber nur so weit, dass die Karte darüber stehen bleibt.
  useEffect(() => {
    const card = hereRef.current;
    const scroller = scrollRef.current;
    if (!selectedId || !card || !scroller) return;
    const peek = Math.min(card.offsetHeight, 132);
    const below = card.getBoundingClientRect().top + peek - scroller.getBoundingClientRect().bottom;
    if (below > 0) scroller.scrollTop += below;
  }, [selectedId]);

  const pickFilter = (id: InterestId | null) => {
    setFilter(id);
    setSelectedId(null);
    setShowAll(false);
  };

  const searching = query.trim() !== "";
  const nearby = showAll ? upcoming : upcoming.slice(0, NEARBY);

  return (
    <>
      <header className="topbar topbar--home">
        <h1 className="h1">Entdecken</h1>
      </header>
      <div className="scroll ent" ref={scrollRef}>
        <div className="input-wrap ent-search">
          <span className="input-wrap__icon">
            <Icon name="search" />
          </span>
          <input
            className="input"
            type="search"
            placeholder="Leute, Gruppen, Orte"
            aria-label="Suchen"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query !== "" && <IconButton icon="x" label="Suche leeren" className="ent-search__clear" onClick={() => setQuery("")} />}
        </div>

        <div className="hscroll ent-filter" role="group" aria-label="Nach Interesse filtern">
          <button type="button" className="pick" aria-pressed={filter === null} onClick={() => pickFilter(null)}>
            Alle
          </button>
          {interests.map((i) => (
            <button key={i.id} type="button" className="pick" aria-pressed={filter === i.id} onClick={() => pickFilter(i.id)}>
              {i.label}
            </button>
          ))}
        </div>

        {searching ? (
          <SearchResults query={query} filter={filter} onAllInterests={() => pickFilter(null)} />
        ) : (
          <>
            <MapBox
              clusters={clusters}
              places={places}
              scale={scale}
              onScale={setScale}
              selectedKey={here?.key}
              onSelect={(c) => setSelectedId(here?.key === c.key ? null : c.meetups[0].id)}
              onPlace={(id) => nav.push({ name: "place", id })}
              center={center}
            />

            <div aria-live="polite">
              {here && (
                <section className="rows ent-here" ref={hereRef} aria-label="Treffen an diesem Punkt">
                  <div className="ent-here__head">
                    <span className="dot" aria-hidden="true" />
                    <h2 className="eyebrow">Hier</h2>
                    <span className="small ent-here__where">{hereWhere}</span>
                    <IconButton icon="x" label="Auswahl aufheben" onClick={() => setSelectedId(null)} />
                  </div>
                  {here.meetups.map((m) => (
                    <MeetupRow key={m.id} meetup={m} />
                  ))}
                </section>
              )}
            </div>

            <section className="section">
              <div className="section__head">
                <h2 className="h2">In der Nähe</h2>
              </div>
              {upcoming.length > 0 ? (
                <>
                  <div className="rows">
                    {nearby.map((m) => (
                      <MeetupRow key={m.id} meetup={m} />
                    ))}
                  </div>
                  {upcoming.length > NEARBY && !showAll && (
                    <button type="button" className="btn btn--plain btn--small ent-more" onClick={() => setShowAll(true)}>
                      Alle {upcoming.length} zeigen
                    </button>
                  )}
                </>
              ) : (
                <Empty
                  title={filter ? "Für dieses Interesse steht gerade nichts an." : "Gerade steht kein Treffen an."}
                  action={
                    <button type="button" className="btn btn--ink" onClick={() => nav.push({ name: "newMeetup" })}>
                      Treffen anlegen
                    </button>
                  }
                >
                  Leg eines an, dann sehen es die anderen hier.
                </Empty>
              )}
            </section>

            {places.length > 0 && (
              <section className="section">
                <div className="section__head">
                  <h2 className="h2">Orte</h2>
                </div>
                <div className="hscroll ent-places">
                  {places.map((p) => (
                    <button key={p.id} type="button" className="card ent-placecard" onClick={() => nav.push({ name: "place", id: p.id })}>
                      <span className="ent-placecard__img">
                        <PlaceCover place={p} />
                      </span>
                      <span className="ent-placecard__body">
                        <span className="h3">{p.name}</span>
                        <span className="meta">{p.region}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
