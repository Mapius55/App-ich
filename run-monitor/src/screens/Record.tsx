// Filming. The picture stays free; what the thumbs need sits beside or below it.
// The order of the big button follows the run: Aufnahme, Start, Zwischenzeit / Ziel, Speichern.

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Board } from "../components/Board";
import { Confirm, Sheet } from "../components/Sheet";
import { Tap } from "../components/Tap";
import { IconClose, IconUndo } from "../components/icons";
import { MAX_RECORDING_MS } from "../lib/config";
import { result } from "../lib/marks";
import { canRecord, keepAwake, openCamera, snapshot, startRecording, type Camera, type Recording } from "../lib/recorder";
import { back, go } from "../lib/router";
import { createRun, getState, toast, useApp, visibleRuns } from "../lib/store";
import { emptyTake, takeReducer, undoLabel } from "../lib/take";
import { fmtClock, fmtSeconds } from "../lib/time";
import type { MarkType, Run } from "../lib/types";

type Phase = "opening" | "ready" | "recording" | "saving" | "denied" | "unsupported";

interface Flash {
  id: number;
  text: string;
  tone: "go" | "pen" | "plain";
}

export function Record() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camRef = useRef<Camera | null>(null);
  const recRef = useRef<Recording | null>(null);
  const thumbRef = useRef<string | null>(null);
  const startedAtRef = useRef("");
  const [phase, setPhase] = useState<Phase>(canRecord() ? "opening" : "unsupported");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [take, dispatch] = useReducer(takeReducer, emptyTake);
  const takeRef = useRef(take);
  takeRef.current = take;
  const [now, setNow] = useState(0);
  const [athlete, setAthlete] = useState(() => getState().lastAthlete);
  const athleteRef = useRef(athlete);
  athleteRef.current = athlete;
  const [picking, setPicking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [saved, setSaved] = useState<Run | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [zoom, setZoom] = useState<Camera["zoom"]>(null);
  const [sound, setSound] = useState(true);

  const show = useCallback((text: string, tone: Flash["tone"] = "plain") => {
    const f = { id: Date.now() + Math.random(), text, tone };
    setFlash(f);
    setTimeout(() => setFlash((cur) => (cur?.id === f.id ? null : cur)), 1100);
  }, []);

  const open = useCallback(async () => {
    try {
      const cam = await openCamera(true);
      camRef.current?.close();
      camRef.current = cam;
      setZoom(cam.zoom);
      setSound(cam.sound);
      const v = videoRef.current;
      if (v) {
        v.srcObject = cam.stream;
        void v.play().catch(() => undefined);
      }
      setPhase("ready");
    } catch {
      setPhase("denied");
    }
  }, []);

  const save = useCallback(
    async (why?: string) => {
      const rec = recRef.current;
      if (!rec || phaseRef.current !== "recording") return;
      recRef.current = null;
      setPhase("saving");
      try {
        const v = videoRef.current;
        const thumb = thumbRef.current ?? (v ? snapshot(v) : null);
        const t = await rec.stop();
        if (t.blob.size === 0) throw new Error("Die Aufnahme ist leer.");
        const tk = takeRef.current;
        const run = await createRun(
          {
            athlete: athleteRef.current.trim(),
            recordedAt: startedAtRef.current,
            durationMs: t.durationMs,
            startMs: tk.startMs,
            finishMs: tk.finishMs,
            marks: [...tk.marks].sort((a, b) => a.t - b.t),
            mime: t.mime,
            thumb,
          },
          t.blob,
        );
        setSaved(run);
        if (why) toast(why);
      } catch (e) {
        toast(`Die Aufnahme liess sich nicht speichern: ${e instanceof Error ? e.message : String(e)}`, "error");
      }
      dispatch({ type: "reset" });
      thumbRef.current = null;
      setNow(0);
      setPhase("ready");
    },
    [],
  );

  // camera on while this screen is open
  useEffect(() => {
    if (phaseRef.current === "unsupported") return;
    void open();
    const awake = keepAwake();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        // the phone takes the camera away in the background: keep what was filmed
        if (phaseRef.current === "recording") void save("Aufnahme gespeichert, weil die App in den Hintergrund ging.");
      } else if (phaseRef.current === "ready" || phaseRef.current === "denied") {
        const dead = camRef.current?.stream.getVideoTracks().every((t) => t.readyState === "ended") ?? true;
        if (dead) void open();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      awake();
      recRef.current?.cancel();
      recRef.current = null;
      camRef.current?.close();
      camRef.current = null;
    };
  }, [open, save]);

  // the running clock
  useEffect(() => {
    if (phase !== "recording") return;
    let raf = 0;
    let lastShown = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const rec = recRef.current;
      if (!rec) return;
      const t = rec.now();
      if (t >= MAX_RECORDING_MS) {
        void save(`Aufnahme nach ${fmtClock(MAX_RECORDING_MS)} gestoppt, damit sie in die Cloud passt.`);
        return;
      }
      // tenths are all a person can read
      const shown = Math.floor(t / 100);
      if (shown !== lastShown) {
        lastShown = shown;
        setNow(t);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, save]);

  const record = async () => {
    const cam = camRef.current;
    if (!cam || phase !== "ready") return;
    setSaved(null);
    dispatch({ type: "reset" });
    try {
      startedAtRef.current = new Date().toISOString();
      recRef.current = await startRecording(cam.stream);
      setNow(0);
      setPhase("recording");
    } catch {
      toast("Die Aufnahme lässt sich auf diesem Gerät nicht starten.", "error");
    }
  };

  const at = () => recRef.current?.now() ?? 0;

  const tapStart = () => {
    if (phase !== "recording" || take.startMs != null) return;
    dispatch({ type: "start", t: at() });
    const v = videoRef.current;
    if (v) thumbRef.current = snapshot(v);
    show("Start", "go");
  };
  const tapMark = (mark: MarkType) => {
    if (phase !== "recording" || take.startMs == null) return;
    const t = at();
    dispatch({ type: "mark", mark, t });
    if (mark === "split") {
      const n = takeRef.current.marks.filter((m) => m.type === "split").length + 1;
      show(`Zwischenzeit ${n}  ${fmtSeconds(t - take.startMs)}`);
    } else show(mark === "pen2" ? "+2" : "+50", "pen");
  };
  const tapFinish = () => {
    if (phase !== "recording" || take.startMs == null || take.finishMs != null) return;
    const t = at();
    dispatch({ type: "finish", t });
    show(`Ziel  ${fmtSeconds(t - take.startMs)}`, "go");
  };

  const res = result(take);
  const started = take.startMs != null;
  const finished = take.finishMs != null;
  const runMs = started ? (take.finishMs ?? now) - (take.startMs as number) : 0;
  const undo = undoLabel(take);

  const runs = useApp((s) => s.runs);
  const groups = useApp((s) => s.groups);
  const names = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    const add = (n: string) => {
      const k = n.trim();
      if (k && !seen.has(k.toLowerCase())) {
        seen.add(k.toLowerCase());
        out.push(k);
      }
    };
    for (const r of visibleRuns(runs)) add(r.athlete);
    for (const g of groups) for (const m of g.members) add(m.name);
    return out.slice(0, 24);
  }, [runs, groups]);

  const close = () => {
    if (phase === "recording") setLeaving(true);
    else back();
  };

  if (phase === "unsupported" || phase === "denied") {
    return (
      <div className="rec rec-blocked">
        <div className="rec-message">
          <h1>{phase === "denied" ? "Die Kamera ist gesperrt" : "Filmen geht in diesem Browser nicht"}</h1>
          <p>
            {phase === "denied"
              ? "Erlaube den Zugriff auf Kamera und Mikrofon: auf dem iPhone unter Einstellungen → Apps → Safari → Kamera, auf Android über das Schloss neben der Adresse. Danach hier nochmals versuchen."
              : "Öffne Run Monitor in Safari (iPhone) oder Chrome (Android). Du kannst auch ein Video hinzufügen, das du mit der Kamera-App gefilmt hast."}
          </p>
          <div className="rec-message-actions">
            {phase === "denied" && (
              <button className="btn btn-board" onClick={() => void open()}>
                Nochmals versuchen
              </button>
            )}
            <button className="btn btn-light" onClick={() => go("/", true)}>
              Zur Liste
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`rec rec-${phase}`}>
      <div className="rec-stage">
        <video ref={videoRef} className="rec-video" playsInline muted autoPlay />

        <div className="rec-top">
          <button className="rec-round" onClick={close} aria-label="Schliessen">
            <IconClose />
          </button>
          <div className="rec-clock" aria-live="off">
            {phase === "recording" && (
              <span className="rec-live">
                <i />
                {fmtClock(now)}
              </span>
            )}
            {started && <Board value={fmtSeconds(runMs, finished ? 2 : 1)} size="xl" label={`Laufzeit ${fmtSeconds(runMs)}`} />}
            {started && res.penaltySec > 0 && <span className="pen-tag pen-tag-l">+{res.penaltySec}</span>}
            {finished && res.penaltySec > 0 && res.totalMs != null && (
              <span className="rec-total">= {fmtSeconds(res.totalMs)}</span>
            )}
          </div>
          <button className="rec-who" onClick={() => setPicking(true)} disabled={phase === "saving"}>
            <small>Wer fährt?</small>
            <b>{athlete || "Name"}</b>
          </button>
        </div>

        {phase === "opening" && <div className="rec-hint">Kamera wird geöffnet …</div>}
        {phase === "ready" && !saved && (
          <div className="rec-hint">
            Aufnahme starten, bevor das Boot losfährt.{!sound && " Ohne Ton: das Mikrofon ist nicht erlaubt."}
          </div>
        )}
        {phase === "recording" && !started && <div className="rec-hint">START, wenn das Boot die Startlinie quert.</div>}
        {phase === "saving" && <div className="rec-hint">Wird gespeichert …</div>}

        {flash && (
          <div key={flash.id} className={`rec-flash rec-flash-${flash.tone}`} role="status">
            {flash.text}
          </div>
        )}

        {phase === "ready" && saved && <SavedCard run={saved} onOpen={() => go(`/lauf/${saved.id}`)} />}

        {take.marks.length + (finished ? 1 : 0) > 0 && (
          <ul className="rec-log" aria-label="Gesetzte Marken">
            {take.marks.map((m, i) => (
              <li key={m.id} className={m.type === "split" ? "" : "rec-log-pen"}>
                <span>
                  {m.type === "split"
                    ? `Z${take.marks.slice(0, i + 1).filter((x) => x.type === "split").length}`
                    : m.type === "pen2"
                      ? "+2"
                      : "+50"}
                </span>
                {fmtSeconds(m.t - (take.startMs ?? 0), 1)}
                <button onClick={() => dispatch({ type: "remove", id: m.id })} aria-label="Diese Marke löschen">
                  <IconClose width={16} height={16} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {zoom && (
          <label className="rec-zoom">
            <span>Zoom</span>
            <input
              type="range"
              min={zoom.min}
              max={Math.min(zoom.max, 8)}
              step={zoom.step}
              defaultValue={zoom.value}
              onChange={(e) => camRef.current?.setZoom(Number(e.target.value))}
            />
          </label>
        )}
      </div>

      <div className="rec-pen">
        <Tap className="key key-50" onTap={() => tapMark("pen50")} disabled={!started || phase !== "recording"}>
          <b>+50</b>
          <small>Tor ausgelassen</small>
        </Tap>
        <Tap className="key key-2" onTap={() => tapMark("pen2")} disabled={!started || phase !== "recording"}>
          <b>+2</b>
          <small>Berührung</small>
        </Tap>
        <button className="key key-undo" onClick={() => dispatch({ type: "undo" })} disabled={!undo || phase !== "recording"}>
          <IconUndo />
          <small>{undo ? `${undo} zurück` : "Zurück"}</small>
        </button>
      </div>

      <div className="rec-go">
        {(phase === "ready" || phase === "opening") && (
          <button className="key key-rec" onClick={() => void record()} disabled={phase !== "ready"}>
            <i />
            <b>Aufnahme</b>
          </button>
        )}
        {phase === "recording" && !started && (
          <Tap className="key key-start" onTap={tapStart}>
            <b>Start</b>
          </Tap>
        )}
        {phase === "recording" && started && !finished && (
          <>
            <Tap className="key key-finish" onTap={tapFinish}>
              <b>Ziel</b>
            </Tap>
            <Tap className="key key-split" onTap={() => tapMark("split")}>
              <b>Zwischenzeit</b>
            </Tap>
          </>
        )}
        {phase === "recording" && finished && (
          <button className="key key-save" onClick={() => void save()}>
            <b>Speichern</b>
          </button>
        )}
        {phase === "recording" && !finished && (
          <button className="key key-stop" onClick={() => void save()} aria-label="Aufnahme beenden und speichern">
            <i />
            <small>Stopp</small>
          </button>
        )}
        {phase === "saving" && (
          <button className="key key-save" disabled>
            <b>Speichert …</b>
          </button>
        )}
      </div>

      {picking && (
        <AthleteSheet
          value={athlete}
          names={names}
          onClose={() => setPicking(false)}
          onPick={(n) => {
            setAthlete(n);
            setPicking(false);
          }}
        />
      )}
      {leaving && (
        <Confirm
          title="Aufnahme verwerfen?"
          text="Die laufende Aufnahme wird nicht gespeichert."
          action="Verwerfen"
          danger
          onClose={() => setLeaving(false)}
          onConfirm={() => {
            recRef.current?.cancel();
            recRef.current = null;
            back();
          }}
        />
      )}
    </div>
  );
}

function SavedCard({ run, onOpen }: { run: Run; onOpen: () => void }) {
  const r = result(run);
  return (
    <div className="rec-saved" role="status">
      <div>
        <small>Gespeichert{run.athlete ? ` · ${run.athlete}` : ""}</small>
        <div className="rec-saved-time">
          {r.totalMs != null ? (
            <>
              <Board value={fmtSeconds(r.totalMs)} size="l" />
              {r.penaltySec > 0 && r.runMs != null && (
                <span>
                  {fmtSeconds(r.runMs)} + {r.penaltySec}
                </span>
              )}
            </>
          ) : (
            <span>{run.startMs == null ? "Ohne Zeit" : "Ohne Ziel"}</span>
          )}
        </div>
      </div>
      <button className="btn btn-light" onClick={onOpen}>
        Ansehen
      </button>
    </div>
  );
}

export function AthleteSheet({
  value,
  names,
  onPick,
  onClose,
}: {
  value: string;
  names: string[];
  onPick: (name: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(value);
  return (
    <Sheet title="Wer fährt?" onClose={onClose}>
      <form
        className="field-row"
        onSubmit={(e) => {
          e.preventDefault();
          onPick(text.trim());
        }}
      >
        <input
          className="field"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Name"
          maxLength={40}
          autoCapitalize="words"
          autoComplete="off"
          aria-label="Name"
        />
        <button className="btn btn-ink" type="submit">
          OK
        </button>
      </form>
      {names.length > 0 && (
        <div className="chips chips-wrap">
          {names.map((n) => (
            <button key={n} className={`chip${n === value ? " chip-on" : ""}`} onClick={() => onPick(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}
