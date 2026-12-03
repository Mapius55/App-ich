// Ein Reel hochladen: Fotos und Videos wählen, Text, Ort und Treffen dazu.

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import type { Id, InterestId } from "../../domain/types";
import { INTERESTS } from "../../domain/interests";
import { CAPTION_MAX, REEL_MAX_SECONDS, REEL_MAX_SLIDES } from "../../domain/rules";
import { fmtStamp, fmtWhen } from "../../domain/time";
import { postReel, type DraftSlide } from "../../app/actions";
import { myGroups, myMeetups } from "../../app/world";
import { isImage, isVideo, prepareImage, probeVideo } from "../../infra/media";
import { useApp, useAppState, useNav, useNow, useToast, useWorld } from "../context";
import { Field, Icon, IconButton, TopBar } from "../kit";
import "../styles/compose.css";

const MAX_VIDEO_BYTES = 150 * 1024 * 1024;
const OTHER_PLACE = "__other";

interface Slide extends DraftSlide {
  key: string;
  /** Vorschau: bei Fotos das Bild, bei Videos das Standbild oder das Video selbst */
  previewUrl: string;
  videoUrl?: string;
}

export function ComposeScreen({ meetupId, groupId, placeId }: { meetupId?: Id; groupId?: Id; placeId?: Id }) {
  const app = useApp();
  const world = useWorld();
  const state = useAppState();
  const nav = useNav();
  const toast = useToast();
  const now = useNow(30_000);
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  const meetups = useMemo(() => {
    const mine = myMeetups(world, now);
    const linked = meetupId ? world.meetups[meetupId] : undefined;
    return linked && !mine.some((m) => m.id === linked.id) ? [linked, ...mine] : mine;
  }, [world, now, meetupId]);
  const groups = useMemo(() => myGroups(world), [world]);
  const places = useMemo(() => Object.values(world.places), [world.places]);

  const startMeetup = meetupId ? world.meetups[meetupId] : undefined;
  const startGroup = groupId ? world.groups[groupId] : undefined;

  const [slides, setSlides] = useState<Slide[]>([]);
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [caption, setCaption] = useState("");
  const [interest, setInterest] = useState<InterestId>(startMeetup?.interest ?? startGroup?.interest ?? state.me.interests[0] ?? "berg");
  const [meetup, setMeetup] = useState<Id>(meetupId ?? "");
  const [group, setGroup] = useState<Id>(groupId ?? startMeetup?.groupId ?? "");
  const [place, setPlace] = useState<Id>(placeId ?? startMeetup?.placeId ?? OTHER_PLACE);
  const [placeText, setPlaceText] = useState(startMeetup && !startMeetup.placeId ? startMeetup.placeName : state.me.region);
  const [tried, setTried] = useState(false);

  useEffect(
    () => () => {
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );

  const makeUrl = (blob: Blob) => {
    const u = URL.createObjectURL(blob);
    urls.current.push(u);
    return u;
  };

  const addFiles = async (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    const room = REEL_MAX_SLIDES - slides.length;
    const notes: string[] = [];
    if (files.length > room) notes.push(`Ein Reel hat höchstens ${REEL_MAX_SLIDES} Bilder oder Videos. Die übrigen habe ich weggelassen.`);
    const added: Slide[] = [];
    let n = 0;
    for (const file of files.slice(0, Math.max(0, room))) {
      n += 1;
      setBusy(`${n} von ${Math.min(files.length, room)} wird vorbereitet`);
      const key = `${Date.now()}-${n}-${file.name}`;
      try {
        if (isVideo(file)) {
          if (file.size > MAX_VIDEO_BYTES) {
            notes.push(`«${file.name}» ist grösser als 150 MB. Kürze das Video und versuch es noch einmal.`);
            continue;
          }
          const info = await probeVideo(file);
          const videoUrl = makeUrl(file);
          added.push({
            key,
            kind: "video",
            blob: file,
            poster: info.poster,
            duration: info.duration || undefined,
            previewUrl: info.poster ? makeUrl(info.poster) : "",
            videoUrl,
          });
          if (info.duration > REEL_MAX_SECONDS) notes.push(`«${file.name}» ist länger als 30 Sekunden. Im Reel laufen die ersten 30.`);
        } else if (isImage(file)) {
          const { blob } = await prepareImage(file);
          added.push({ key, kind: "photo", blob, previewUrl: makeUrl(blob) });
        } else {
          notes.push(`«${file.name}» ist weder Foto noch Video.`);
        }
      } catch {
        notes.push(`«${file.name}» lässt sich nicht öffnen. Versuch es mit JPG, PNG oder MP4.`);
      }
    }
    setBusy(null);
    setProblems(notes);
    if (added.length > 0) {
      setSlides((s) => {
        setSelected(s.length);
        return [...s, ...added];
      });
    }
    if (input.current) input.current.value = "";
  };

  const remove = (key: string) => {
    setSlides((s) => {
      const next = s.filter((x) => x.key !== key);
      setSelected((i) => Math.max(0, Math.min(i, next.length - 1)));
      return next;
    });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void addFiles(e.dataTransfer.files);
  };

  const chosenMeetup = meetup ? world.meetups[meetup] : undefined;
  const placeName = place === OTHER_PLACE ? placeText.trim() : (world.places[place]?.name ?? "");
  const placeError = !placeName ? "Wo war das? Der Ort wird auf das Reel gestempelt." : null;
  const current = slides[Math.min(selected, slides.length - 1)];

  const onMeetup = (id: Id) => {
    setMeetup(id);
    const m = id ? world.meetups[id] : undefined;
    if (!m) return;
    setInterest(m.interest);
    if (m.groupId) setGroup(m.groupId);
    if (m.placeId) setPlace(m.placeId);
    else {
      setPlace(OTHER_PLACE);
      setPlaceText(m.placeName);
    }
  };

  const share = async () => {
    if (slides.length === 0 || busy) return;
    if (placeError) return setTried(true);
    setBusy("Reel wird gespeichert");
    try {
      const reel = await postReel(app, {
        slides: slides.map(({ kind, blob, poster, duration }) => ({ kind, blob, poster, duration })),
        caption,
        interest,
        placeId: place === OTHER_PLACE ? undefined : place,
        placeName,
        meetupId: chosenMeetup?.id,
        groupId: group || undefined,
      });
      toast("Dein Reel ist da.");
      nav.showReel(reel.id);
    } catch (e) {
      setBusy(null);
      setProblems([e instanceof Error ? e.message : "Das Reel liess sich nicht speichern. Versuch es noch einmal."]);
    }
  };

  const interests = useMemo(() => {
    const mine = INTERESTS.filter((i) => state.me.interests.includes(i.id));
    const rest = INTERESTS.filter((i) => !state.me.interests.includes(i.id));
    return [...mine, ...rest];
  }, [state.me.interests]);

  return (
    <>
      <TopBar title="Neues Reel" />
      <div className="scroll">
        <input
          ref={input}
          className="vh"
          type="file"
          accept="image/*,video/*"
          multiple
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void addFiles(e.target.files)}
        />

        {slides.length === 0 ? (
          <button
            type="button"
            className="cmp-drop"
            data-dragging={dragging}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            disabled={!!busy}
          >
            <Icon name="upload" size={32} />
            <span className="cmp-drop__title">{busy ?? "Fotos oder Videos wählen"}</span>
            <span className="cmp-drop__sub">
              Bis zu {REEL_MAX_SLIDES} pro Reel. Videos zeigen höchstens {REEL_MAX_SECONDS} Sekunden.
            </span>
          </button>
        ) : (
          <div className="cmp-stage" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
            <div className="cmp-preview">
              {current.kind === "video" && current.videoUrl ? (
                <video key={current.key} src={current.videoUrl} poster={current.previewUrl || undefined} muted playsInline loop autoPlay />
              ) : (
                <img key={current.key} src={current.previewUrl} alt={`Vorschau ${selected + 1} von ${slides.length}`} />
              )}
              <span className="stamp cmp-preview__stamp">
                {placeName || "Ort"} · {fmtStamp(now)}
              </span>
              {slides.length > 1 && (
                <span className="cmp-preview__count num">
                  {selected + 1}/{slides.length}
                </span>
              )}
            </div>
            <div className="cmp-strip" role="list" aria-label="Gewählte Bilder und Videos">
              {slides.map((s, i) => (
                <div key={s.key} className="cmp-tile" role="listitem" data-on={i === selected}>
                  <button type="button" className="cmp-tile__pick" onClick={() => setSelected(i)} aria-label={`${s.kind === "video" ? "Video" : "Foto"} ${i + 1} zeigen`} aria-pressed={i === selected}>
                    {s.previewUrl ? <img src={s.previewUrl} alt="" /> : <Icon name="play" />}
                    {s.kind === "video" && (
                      <span className="cmp-tile__len num">{s.duration ? `${Math.min(REEL_MAX_SECONDS, Math.round(s.duration))} s` : "Video"}</span>
                    )}
                  </button>
                  <button type="button" className="cmp-tile__x" onClick={() => remove(s.key)} aria-label={`${s.kind === "video" ? "Video" : "Foto"} ${i + 1} entfernen`}>
                    <Icon name="x" size={16} />
                  </button>
                </div>
              ))}
              {slides.length < REEL_MAX_SLIDES && (
                <button type="button" className="cmp-tile cmp-tile--add" onClick={() => input.current?.click()} disabled={!!busy} aria-label="Weitere Fotos oder Videos hinzufügen">
                  <Icon name="plus" />
                </button>
              )}
            </div>
            {busy && (
              <p className="small" role="status">
                {busy} …
              </p>
            )}
          </div>
        )}

        {problems.length > 0 && (
          <div className="note cmp-problems" role="alert">
            <Icon name="info" size={20} />
            <div>
              {problems.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <IconButton icon="x" label="Hinweis schliessen" onClick={() => setProblems([])} />
          </div>
        )}

        <Field label="Text" hint={<span className="num">{caption.length}/{CAPTION_MAX}</span>}>
          <textarea
            className="textarea"
            value={caption}
            maxLength={CAPTION_MAX}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Was war los? Wer mitkommen will, liest das zuerst."
            rows={3}
          />
        </Field>

        {meetups.length > 0 && (
          <Field label="Gehört zu einem Treffen" hint="Mit einem kommenden Treffen sehen andere «Ich komm mit» auf deinem Reel.">
            <select className="select" value={meetup} onChange={(e) => onMeetup(e.target.value)}>
              <option value="">Kein Treffen</option>
              {meetups.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({fmtWhen(new Date(m.start), now)})
                </option>
              ))}
            </select>
          </Field>
        )}

        <Field label="Ort" error={tried ? placeError : null}>
          <select className="select" value={place} onChange={(e) => setPlace(e.target.value)}>
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value={OTHER_PLACE}>Anderer Ort</option>
          </select>
        </Field>
        {place === OTHER_PLACE && (
          <label className="field cmp-place">
            <span className="vh">Name des Orts</span>
            <input className="input" value={placeText} onChange={(e) => setPlaceText(e.target.value)} placeholder="Zum Beispiel: Rheinufer Felsberg" maxLength={40} aria-invalid={tried && !!placeError} />
          </label>
        )}

        <div className="field">
          <span className="field__label" id="cmp-interest">
            Interesse
          </span>
          <div className="hscroll" role="radiogroup" aria-labelledby="cmp-interest">
            {interests.map((i) => (
              <button key={i.id} type="button" role="radio" aria-checked={interest === i.id} className="pick" onClick={() => setInterest(i.id)}>
                {i.label}
              </button>
            ))}
          </div>
        </div>

        {groups.length > 0 && (
          <Field label="Ins Album einer Gruppe">
            <select className="select" value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">Keine Gruppe</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </Field>
        )}

        <ul className="cmp-rules small">
          <li>Keine Filter. Dein Bild bleibt, wie es ist.</li>
          <li>Ort und Zeit werden auf das Reel gestempelt.</li>
          <li>Im Feed ist es einen Tag lang, auf deinem Profil bleibt es.</li>
        </ul>
      </div>

      <div className="cmp-foot">
        <button type="button" className="btn btn--ink btn--block" onClick={share} disabled={slides.length === 0 || !!busy}>
          {busy && slides.length > 0 ? `${busy} …` : "Teilen"}
        </button>
      </div>
    </>
  );
}
