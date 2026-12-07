// Das Album eines Treffens, als Blatt über dem Treffen. Alle, die dabei waren, legen dazu;
// wer will, lädt herunter oder schneidet daraus einen Beitrag. Erst nach 24 Stunden sehen es alle mit Konto.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import type { Id, Media } from "../../domain/types";
import { ME } from "../../domain/types";
import { SLIDES_MAX, shortName } from "../../domain/rules";
import { MIN, fmtDay, fmtWhen } from "../../domain/time";
import { albumOf, type AlbumState } from "../../app/album";
import { aufnehmen } from "../bild";
import { Blatt, Szene, Tipp, useApp, useBlattHoehe, useBlobs, useNav, useSzene, useWorld } from "../basis";
import { AB, BR, INK3, M, R, RE, RED, WHITE, dot, kuerzen, srcOf, stillOf, wartet, wartetSatz } from "../z";

const TOP = 92;
const SP = 3, LUECKE = 4;
const KACHEL = Math.floor((BR - LUECKE * (SP - 1)) / SP);
const AUF_EINMAL = 30;

export function useAlbum(): AlbumState {
  const app = useApp();
  const a = albumOf(app);
  return useSyncExternalStore(a.subscribe, a.get, a.get);
}

/** Wann alle mit Konto das Album sehen: 24 Stunden nach dem Ende. */
export const albumOffenAb = (start: string, durationMin: number): Date => new Date(new Date(start).getTime() + durationMin * MIN + 24 * 60 * MIN);

/** Eine Datei aus dem gemeinsamen Speicher auf das Gerät holen. */
async function herunterladen(m: Media, name: string): Promise<void> {
  const src = srcOf(m);
  if (!src) throw new Error("ohne Datei");
  const blob = await (await fetch(src)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const endung = (m: Media) => (m.kind === "video" ? (m.path?.split(".").pop() ?? "mp4") : (m.path?.split(".").pop() ?? "jpg"));

export function Album({ meetupId }: { meetupId: Id }) {
  const app = useApp();
  const nav = useNav();
  const w = useWorld();
  const blobs = useBlobs();
  const album = useAlbum();
  const h = useBlattHoehe(TOP);
  const m = w.meetups[meetupId];
  const [wahl, setWahl] = useState<Id[]>([]);
  const [laedt, setLaedt] = useState("");
  const feld = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void albumOf(app).load(meetupId);
    setWahl([]);
  }, [app, meetupId]);

  const offenAb = m ? albumOffenAb(m.start, m.durationMin) : null;
  const meine = album.list.filter((x) => x.from === ME).length;
  const LISTE = 100, UNTEN = 64, LISTE_H = h - LISTE - UNTEN;
  const reihen = Math.ceil(album.list.length / SP);
  const hoch = Math.max(LISTE_H, reihen * (KACHEL + LUECKE) + 8);
  const gewaehlt = album.list.filter((x) => wahl.includes(x.id));

  const zeile = (): string => {
    if (album.laedt) return "Einen Moment …";
    if (album.open) return `Alle mit Konto sehen es. ${album.count === 1 ? "1 Bild" : `${album.count} Bilder`}.`;
    if (album.inside) return offenAb ? `Nur ihr seht es, bis ${fmtWhen(offenAb)}.` : "Nur ihr seht es.";
    return offenAb ? `Zuerst sehen es die, die dabei waren. Ab ${fmtDay(offenAb)} alle.` : "";
  };

  const fest = useSzene(
    () => AB.t(M.B / 2, 54, m ? kuerzen(`Album · ${m.title}`, "titel", BR - 40) : "Album", "titel", { anchor: "middle" }) + AB.t(M.B / 2, 76, kuerzen(zeile(), "klein", BR), "klein", { fill: INK3, anchor: "middle" }),
    [m, album.laedt, album.open, album.inside, album.count, offenAb?.getTime()],
  );

  const kacheln = useSzene(() => {
    if (album.laedt) return wartet(M.B / 2 - 13, 44);
    if (album.list.length === 0) {
      if (!album.inside && !album.open) return AB.t(R, 28, album.count ? `${album.count} Bilder warten.` : "Noch leer.", "titel") + AB.t(R, 50, "Wer dabei war, sieht sie jetzt schon.", "klein", { fill: INK3 });
      return AB.t(R, 28, "Noch leer.", "titel") + AB.t(R, 50, album.inside ? "Leg deine Fotos und Videos dazu: Alle aus der Runde sehen sie." : "Hier hat noch niemand etwas dazugelegt.", "klein", { fill: INK3 });
    }
    return album.list
      .map((x, i) => {
        const col = i % SP, row = Math.floor(i / SP);
        const kx = R + col * (KACHEL + LUECKE), ky = 4 + row * (KACHEL + LUECKE);
        const an = wahl.includes(x.id);
        return (
          AB.bild(stillOf(x.media), kx, ky, KACHEL, KACHEL, { r: 6 }) +
          (x.media.kind === "video" ? AB.ikon("spiel", kx + 18, ky + KACHEL - 18, 18, { c: WHITE }) : "") +
          (an ? AB.rahmen(kx + 1.5, ky + 1.5, KACHEL - 3, KACHEL - 3, { r: 6, w: 3, c: RED, seed: "w" + x.id }) + dot(kx + KACHEL - 16, ky + 16, 10, RED, "d" + x.id) + AB.ikon("haken", kx + KACHEL - 16, ky + 16, 12, { c: WHITE, w: 2.4 }) : "")
        );
      })
      .join("");
  }, [album.list, album.laedt, album.inside, album.open, album.count, wahl, blobs]);

  const unten = useSzene(() => {
    const y = h - UNTEN / 2 - 6;
    if (album.hoch) return wartetSatz(R, y + 5, `Lädt hoch: ${album.hoch.fertig} von ${album.hoch.von} …`, "text", { fill: INK3 });
    if (laedt) return wartetSatz(R, y + 5, laedt);
    if (gewaehlt.length > 0)
      return (
        AB.haar(0, y - UNTEN / 2 + 6, M.B) +
        AB.t(R, y + 5, `Laden (${gewaehlt.length})`, "text", { stark: true }) +
        AB.ikon("stift", RE - 112, y, 20) +
        AB.t(RE, y + 5, `Schneiden (${Math.min(gewaehlt.length, SLIDES_MAX)})`, "text", { stark: true, anchor: "end" })
      );
    return (
      AB.haar(0, y - UNTEN / 2 + 6, M.B) +
      (album.inside ? AB.ikon("plus", R + 10, y, 20) + AB.t(R + 30, y + 5, "Dazulegen", "text", { stark: true }) : "") +
      (album.list.length ? AB.t(RE, y + 5, "Tipp Bilder an zum Auswählen", "klein", { fill: INK3, anchor: "end" }) : "")
    );
  }, [h, album.hoch, album.inside, album.list.length, gewaehlt.length, laedt]);

  const gewaehltDatei = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, AUF_EINMAL);
    e.target.value = "";
    if (files.length === 0) return;
    setLaedt("Einen Moment …");
    const slides: Media[] = [];
    let fehler = "";
    for (const f of files) {
      const x = await aufnehmen(app, f);
      if (typeof x === "string") fehler = x;
      else slides.push(x);
    }
    setLaedt("");
    if (fehler) app.notice.say(slides.length ? `Nicht alles kam mit. ${fehler}` : fehler);
    await albumOf(app).add(slides);
  };

  const laden = async () => {
    setLaedt("Lädt …");
    let n = 0;
    for (const x of gewaehlt) {
      try {
        await herunterladen(x.media, `${(m?.short ?? "album").replace(/[^A-Za-z0-9-]/g, "")}-${++n}.${endung(x.media)}`);
      } catch {
        app.notice.say("Ein Bild liess sich nicht laden.");
      }
    }
    setLaedt("");
    setWahl([]);
  };

  const wer = useMemo(() => (id: Id) => (id === ME ? "dir" : shortName(w.users[id]?.name ?? "jemandem")), [w.users]);

  return (
    <Blatt top={TOP} onClose={nav.close} label={m ? `Album: ${m.title}` : "Album"}>
      {(zu) => (
        <>
          <Szene html={fest} h={100} />
          <div className="rolle" style={{ left: 0, top: LISTE, width: M.B, height: LISTE_H }}>
            <div className="inhalt" style={{ height: hoch }}>
              <Szene html={kacheln} h={hoch} />
              {album.list.map((x, i) => {
                const an = wahl.includes(x.id);
                return (
                  <Tipp
                    key={x.id}
                    x={R + (i % SP) * (KACHEL + LUECKE)}
                    y={4 + Math.floor(i / SP) * (KACHEL + LUECKE)}
                    w={KACHEL}
                    h={KACHEL}
                    an={an}
                    label={`${x.media.kind === "video" ? "Video" : "Foto"} von ${wer(x.from)}, ${i + 1} von ${album.list.length}. ${an ? "Ausgewählt" : "Auswählen"}`}
                    onTap={() => setWahl(an ? wahl.filter((y) => y !== x.id) : [...wahl, x.id])}
                  />
                );
              })}
            </div>
          </div>
          <Szene html={unten} h={h} />
          {!album.hoch && !laedt && gewaehlt.length > 0 && (
            <>
              <Tipp x={R - 8} y={h - UNTEN} w={150} h={UNTEN - 8} label={`${gewaehlt.length === 1 ? "Das Bild" : `Die ${gewaehlt.length} Bilder`} auf dieses Gerät laden`} onTap={() => void laden()} />
              <Tipp
                x={RE - 130}
                y={h - UNTEN}
                w={138}
                h={UNTEN - 8}
                label={`Daraus einen Einblick schneiden${gewaehlt.length > SLIDES_MAX ? `: die ersten ${SLIDES_MAX}` : ""}`}
                onTap={() => zu(() => nav.bearbeite(gewaehlt.slice(0, SLIDES_MAX).map((x) => x.media)))}
              />
            </>
          )}
          {!album.hoch && !laedt && gewaehlt.length === 0 && album.inside && (
            <Tipp x={R - 8} y={h - UNTEN} w={160} h={UNTEN - 8} label={`Fotos und Videos dazulegen${meine ? `. Von dir sind ${meine} drin` : ""}`} onTap={() => feld.current?.click()} />
          )}
          <input ref={feld} className="datei" type="file" accept="image/*,video/*" multiple onChange={(e) => void gewaehltDatei(e)} tabIndex={-1} aria-hidden="true" />
        </>
      )}
    </Blatt>
  );
}
