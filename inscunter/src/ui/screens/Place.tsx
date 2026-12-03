// Ort-Seite. Dazu zwei Bausteine, die auch «Entdecken» braucht:
// das Titelbild eines Ortes und die Zeile für Listen.

import type { CSSProperties } from "react";
import map from "../../data/map.json";
import type { Id, Place } from "../../domain/types";
import { project } from "../../domain/geo";
import { reelsAt, upcomingMeetups } from "../../app/world";
import { MEDIA_BASE, useNav, useNow, useWorld } from "../context";
import { Empty, Icon, MediaStill, MeetupRow, ReelGrid, TopBar } from "../kit";
import "../styles/place.css";

/** Massstab des Kartenausschnitts, wenn ein Ort kein Foto hat. */
const CROP_SCALE = 0.5;

/**
 * Titelbild eines Ortes. Fehlt das Foto, zeigt es stattdessen den
 * Kartenausschnitt mit dem Ort in der Mitte. Füllt das Element darum herum.
 */
export function PlaceCover({ place }: { place: Place }) {
  if (place.cover) return <MediaStill media={place.cover} />;
  const p = project(place.lat, place.lon, map);
  const w = map.width * CROP_SCALE;
  const h = map.height * CROP_SCALE;
  const style: CSSProperties = {
    backgroundImage: `url("${MEDIA_BASE}${map.file}")`,
    backgroundSize: `${w}px ${h}px`,
    backgroundPosition: `calc(50% + ${Math.round(w / 2 - p.x * CROP_SCALE)}px) calc(50% + ${Math.round(h / 2 - p.y * CROP_SCALE)}px)`,
  };
  return (
    <span className="plc-crop">
      <span className="plc-crop__img" style={style} />
      <span className="plc-crop__pin" />
    </span>
  );
}

export function PlaceRow({ place }: { place: Place }) {
  const nav = useNav();
  return (
    <button type="button" className="row" onClick={() => nav.push({ name: "place", id: place.id })}>
      <span className="plc-thumb">
        <PlaceCover place={place} />
      </span>
      <span className="row__main">
        <span className="row__title">{place.name}</span>
        <span className="row__sub">{place.region}</span>
      </span>
      <span className="row__end">
        <Icon name="chevron" size={20} />
      </span>
    </button>
  );
}

export function PlaceScreen({ id }: { id: Id }) {
  const world = useWorld();
  const now = useNow();
  const nav = useNav();
  const place = world.places[id];

  if (!place) {
    return (
      <>
        <TopBar title="Ort" />
        <div className="scroll plc">
          <Empty
            title="Diesen Ort finden wir nicht."
            action={
              <button type="button" className="btn btn--quiet" onClick={() => nav.go("entdecken")}>
                Zur Karte
              </button>
            }
          >
            Auf der Karte unter «Entdecken» siehst du alle Orte.
          </Empty>
        </div>
      </>
    );
  }

  const meetups = upcomingMeetups(world, now).filter((m) => m.placeId === id);
  const reels = reelsAt(world, id);

  return (
    <>
      <TopBar title={place.name} />
      <div className="scroll scroll--flush plc">
        <div className="plc-cover">
          <PlaceCover place={place} />
        </div>

        <div className="gutter">
          <header className="plc-head">
            <p className="eyebrow">{place.region}</p>
            <h2 className="h1">{place.name}</h2>
            <p className="plc-about">{place.about}</p>
          </header>

          <section className="section">
            <div className="section__head">
              <h2 className="h2">Treffen hier</h2>
            </div>
            {meetups.length > 0 ? (
              <div className="rows">
                {meetups.map((m) => (
                  <MeetupRow key={m.id} meetup={m} />
                ))}
              </div>
            ) : (
              <p className="meta">Hier steht gerade nichts an.</p>
            )}
            <button type="button" className="btn btn--quiet plc-action" onClick={() => nav.push({ name: "newMeetup", placeId: id })}>
              Treffen hier anlegen
            </button>
          </section>

          <section className="section">
            <div className="section__head">
              <h2 className="h2">Reels von hier</h2>
            </div>
            {reels.length > 0 ? <ReelGrid reels={reels} title={place.name} /> : <p className="meta">Noch kein Reel von hier.</p>}
            <button type="button" className="btn btn--quiet plc-action" onClick={() => nav.push({ name: "compose", placeId: id })}>
              Reel hochladen
            </button>
          </section>

          {place.cover?.credit && (
            <p className="plc-credit">
              <button type="button" className="btn btn--plain btn--small" onClick={() => nav.push({ name: "credits" })}>
                Bild: siehe Bildnachweise
              </button>
            </p>
          )}
          {!place.cover && (
            <p className="plc-credit">
              <span className="small">Karte: {map.attribution}</span>
            </p>
          )}
        </div>
      </div>
    </>
  );
}
