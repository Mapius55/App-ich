// One run: the film, the bar with its marks, the result, and every mark as a
// line that can be jumped to, added at the current picture or deleted.

import { useEffect, useRef, useState } from "react";
import { Board } from "../components/Board";
import { Confirm } from "../components/Sheet";
import { Scrub } from "../components/Track";
import {
  IconBack,
  IconCompare,
  IconDownload,
  IconMute,
  IconPause,
  IconPlay,
  IconShare,
  IconSound,
  IconStepBack,
  IconStepForward,
  IconTrash,
} from "../components/icons";
import { MAX_UPLOAD_BYTES } from "../lib/config";
import { fileNameFor, handOver } from "../lib/files";
import { addMark, moments, penaltyWords, removeMark, result, setFinish, setGate, setStart } from "../lib/marks";
import { mendDuration, RATES, useClock } from "../lib/player";
import { back, go } from "../lib/router";
import {
  canEdit,
  downloadVideo,
  forgetLocalVideo,
  localVideo,
  ownerName,
  queueUpload,
  removeRun,
  setCompareSel,
  shareRun,
  toast,
  updateRun,
  useApp,
  visibleRuns,
} from "../lib/store";
import { fmtBytes, fmtClock, fmtDay, fmtHourMinute, fmtSeconds } from "../lib/time";
import type { MarkType, Run } from "../lib/types";
import { useVideo } from "../lib/useVideo";
import { AthleteSheet } from "./Record";

export function Review({ id }: { id: string }) {
  const runs = useApp((s) => s.runs);
  const session = useApp((s) => s.session);
  const groups = useApp((s) => s.groups);
  const run = runs.find((r) => r.id === id && !r.deleted);

  if (!run) {
    return (
      <div className="page">
        <header className="bar">
          <button className="icon-btn" onClick={back} aria-label="Zurück">
            <IconBack />
          </button>
          <h1>Lauf</h1>
        </header>
        <p className="empty">Diesen Lauf gibt es nicht mehr.</p>
      </div>
    );
  }
  return <ReviewRun run={run} mine={canEdit(run, session)} filmedBy={ownerName(run, { groups, session })} />;
}

function ReviewRun({ run, mine, filmedBy }: { run: Run; mine: boolean; filmedBy: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const video = useVideo(run);
  const [mediaMs, setMediaMs] = useState(0);
  const [muted, setMuted] = useState(false);
  const [naming, setNaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const allRuns = useApp((s) => s.runs);
  const groups = useApp((s) => s.groups);
  const duration = run.durationMs || mediaMs;
  const clock = useClock(() => [{ el: videoRef.current, off: 0, durationMs: duration }], 0, duration);
  const r = result(run);
  const list = moments(run);

  // a film without a stored length (picked from the library): take it from the file
  useEffect(() => {
    if (!run.durationMs && mediaMs) void updateRun(run.id, (x) => ({ ...x, durationMs: mediaMs }));
  }, [run.id, run.durationMs, mediaMs]);

  const names = (() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const n of [...visibleRuns(allRuns).map((x) => x.athlete), ...groups.flatMap((g) => g.members.map((m) => m.name))]) {
      const k = n.trim();
      if (k && !seen.has(k.toLowerCase())) {
        seen.add(k.toLowerCase());
        out.push(k);
      }
    }
    return out.slice(0, 24);
  })();

  const put = (type: MarkType | "start" | "finish") => {
    const t = clock.t;
    if (type === "start") void updateRun(run.id, (x) => setStart(x, t));
    else if (type === "finish") {
      if (run.startMs == null) toast("Zuerst den Start setzen.");
      else if (t <= run.startMs) toast("Das Ziel liegt nach dem Start. Fahre im Video weiter vor.");
      else void updateRun(run.id, (x) => setFinish(x, t));
    } else void updateRun(run.id, (x) => addMark(x, type, t));
  };

  const drop = (key: string, markId?: string) => {
    if (markId) void updateRun(run.id, (x) => removeMark(x, markId));
    else if (key === "start") void updateRun(run.id, (x) => setStart(x, null));
    else void updateRun(run.id, (x) => setFinish(x, null));
  };

  const sinceStart = run.startMs == null ? null : clock.t - run.startMs;

  return (
    <div className="page review">
      <header className="bar">
        <button className="icon-btn" onClick={back} aria-label="Zurück">
          <IconBack />
        </button>
        <button className="bar-title" onClick={() => mine && setNaming(true)} disabled={!mine}>
          <b>{run.athlete || (mine ? "Name eintragen" : "Ohne Namen")}</b>
          <small>
            {fmtDay(run.recordedAt)}, {fmtHourMinute(run.recordedAt)}
            {filmedBy && !mine ? ` · gefilmt von ${filmedBy}` : ""}
          </small>
        </button>
        <button
          className="icon-btn"
          onClick={() => {
            setCompareSel([run.id]);
            go("/");
          }}
          aria-label="Mit einem anderen Lauf vergleichen"
        >
          <IconCompare />
        </button>
      </header>

      <div className="review-player">
        <div className="film">
          {video.status === "ready" ? (
            <video
              ref={videoRef}
              src={video.url}
              playsInline
              preload="auto"
              muted={muted}
              onLoadedMetadata={(e) => {
                const el = e.currentTarget;
                mendDuration(el);
                if (Number.isFinite(el.duration)) setMediaMs(Math.round(el.duration * 1000));
              }}
              onDurationChange={(e) => {
                const d = e.currentTarget.duration;
                if (Number.isFinite(d) && d > 0) setMediaMs(Math.round(d * 1000));
              }}
              onClick={clock.toggle}
            />
          ) : (
            <div className="film-none">
              {video.status === "loading"
                ? "Video wird geladen …"
                : run.videoPath
                  ? "Das Video ist in der Cloud. Zum Ansehen anmelden und online sein."
                  : "Das Video ist noch nicht in der Cloud. Es liegt auf dem Gerät, das gefilmt hat."}
            </div>
          )}
          <div className="film-time">
            {sinceStart != null ? (
              <Board value={fmtSeconds(sinceStart)} size="m" label={`${fmtSeconds(sinceStart)} Sekunden seit dem Start`} />
            ) : (
              <span className="film-clock">{fmtClock(clock.t)}</span>
            )}
          </div>
        </div>

        <div className="transport">
          <button className="t-btn" onClick={() => clock.step(-1)} disabled={video.status !== "ready"} aria-label="Ein Bild zurück">
            <IconStepBack />
          </button>
          <button className="t-btn t-play" onClick={clock.toggle} disabled={video.status !== "ready"} aria-label={clock.playing ? "Pause" : "Abspielen"}>
            {clock.playing ? <IconPause /> : <IconPlay />}
          </button>
          <button className="t-btn" onClick={() => clock.step(1)} disabled={video.status !== "ready"} aria-label="Ein Bild vor">
            <IconStepForward />
          </button>
          <button
            className="t-btn t-rate"
            onClick={() => clock.setRate(RATES[(RATES.indexOf(clock.rate as (typeof RATES)[number]) + 1) % RATES.length])}
            aria-label={`Tempo ${clock.rate}-fach, ändern`}
          >
            {clock.rate === 1 ? "1×" : clock.rate === 0.5 ? "½×" : "¼×"}
          </button>
          <button className="t-btn" onClick={() => setMuted((m) => !m)} disabled={video.status !== "ready"} aria-label={muted ? "Ton ein" : "Ton aus"}>
            {muted ? <IconMute /> : <IconSound />}
          </button>
        </div>

        <Scrub from={0} to={Math.max(1, duration)} at={clock.t} onSeek={clock.seek} lanes={[{ offset: 0, run }]} />
      </div>

      <div className="review-body">
        <section className="result" aria-label="Ergebnis">
          <div>
            <small>Laufzeit</small>
            <b>{r.runMs != null ? fmtSeconds(r.runMs) : "–"}</b>
          </div>
          <div>
            <small>Strafen</small>
            <b className={r.penaltySec ? "result-pen" : ""}>{r.penaltySec ? `+${r.penaltySec}` : "0"}</b>
          </div>
          <div className="result-total">
            <small>Total</small>
            <Board value={r.totalMs != null ? fmtSeconds(r.totalMs) : "–.––"} size="l" empty={r.totalMs == null} />
          </div>
        </section>
        {(r.touches > 0 || r.misses > 0) && <p className="result-words">{penaltyWords(r)}</p>}

        {mine && (
          <section className="setter" aria-label="Marke an dieser Stelle setzen">
            <small>An dieser Stelle im Video setzen</small>
            <div className="setter-keys">
              <button className="set set-start" onClick={() => put("start")}>
                Start
              </button>
              <button className="set" onClick={() => put("split")} disabled={run.startMs == null}>
                Zwischenzeit
              </button>
              <button className="set set-2" onClick={() => put("pen2")}>
                +2
              </button>
              <button className="set set-50" onClick={() => put("pen50")}>
                +50
              </button>
              <button className="set set-finish" onClick={() => put("finish")}>
                Ziel
              </button>
            </div>
          </section>
        )}

        <section aria-label="Marken">
          {list.length === 0 ? (
            <p className="quiet">
              {mine
                ? "Noch keine Marken. Fahre im Video zur Startlinie und tippe auf Start."
                : "Zu diesem Lauf sind keine Zeiten gesetzt."}
            </p>
          ) : (
            <ul className="moments">
              {list.map((m) => (
                <li key={m.key} className={`moment moment-${m.kind}`}>
                  <button className="moment-go" onClick={() => clock.seek(m.t)}>
                    <span className="moment-time">{m.sinceStart != null ? fmtSeconds(m.sinceStart) : fmtClock(m.t)}</span>
                    <span className="moment-label">
                      {m.kind === "pen2" && <i className="pen-tag">+2</i>}
                      {m.kind === "pen50" && <i className="pen-tag pen-tag-50">+50</i>}
                      {m.label}
                      {m.gate ? `, Tor ${m.gate}` : ""}
                    </span>
                  </button>
                  {mine && m.markId && m.kind !== "split" && (
                    <label className="moment-gate" aria-label={`Tor-Nummer zu ${m.label}`}>
                      <input
                        key={m.gate ?? "none"}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={30}
                        defaultValue={m.gate ?? ""}
                        placeholder="Tor"
                        onBlur={(e) => {
                          const n = Math.round(Number(e.target.value));
                          const gate = n >= 1 && n <= 30 ? n : undefined;
                          if (gate !== m.gate) void updateRun(run.id, (x) => setGate(x, m.markId as string, gate));
                        }}
                      />
                    </label>
                  )}
                  {mine && (
                    <button className="icon-btn moment-del" onClick={() => drop(m.key, m.markId)} aria-label={`${m.label} löschen`}>
                      <IconTrash />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <CloudSection run={run} mine={mine} />

        {mine && (
          <button className="link-danger" onClick={() => setDeleting(true)}>
            <IconTrash /> Lauf löschen
          </button>
        )}
      </div>

      {naming && (
        <AthleteSheet
          value={run.athlete}
          names={names}
          onClose={() => setNaming(false)}
          onPick={(n) => {
            setNaming(false);
            void updateRun(run.id, (x) => (x.athlete === n ? x : { ...x, athlete: n }));
          }}
        />
      )}
      {deleting && (
        <Confirm
          title="Lauf löschen?"
          text={
            run.pushed
              ? "Video und Zeiten werden auf diesem Gerät und in der Cloud gelöscht, auch für die Gruppe."
              : "Video und Zeiten werden von diesem Gerät gelöscht."
          }
          action="Löschen"
          danger
          onClose={() => setDeleting(false)}
          onConfirm={() => {
            void removeRun(run.id);
            back();
          }}
        />
      )}
    </div>
  );
}

function CloudSection({ run, mine }: { run: Run; mine: boolean }) {
  const session = useApp((s) => s.session);
  const groups = useApp((s) => s.groups);
  const hasCloud = useApp((s) => s.hasCloud);
  const progress = useApp((s) => s.progress)[run.id];
  const autoUpload = useApp((s) => s.autoUpload);
  const [busy, setBusy] = useState(false);
  const group = groups.find((g) => g.id === run.groupId);

  const save = async () => {
    setBusy(true);
    try {
      const blob = run.hasVideo ? await localVideo(run.id) : await downloadVideo(run.id);
      if (blob) await handOver(blob, fileNameFor(run));
    } finally {
      setBusy(false);
    }
  };

  let status: string;
  if (!hasCloud) status = "Auf diesem Gerät.";
  else if (!session) status = mine ? "Nur auf diesem Gerät. Melde dich an, damit der Lauf in die Cloud kommt." : "Auf diesem Gerät.";
  else if (progress != null && run.upload === "uploading") status = `Wird hochgeladen, ${Math.round(progress * 100)} %`;
  else if (progress != null) status = `Wird heruntergeladen, ${Math.round(progress * 100)} %`;
  else if (run.videoPath) status = run.hasVideo ? "In der Cloud und auf diesem Gerät." : "In der Cloud.";
  else if (!mine) status = "Zeiten sind da, das Video wird noch hochgeladen.";
  else if (run.upload === "toobig")
    status = `Zu gross für die Cloud (${fmtBytes(run.sizeBytes)}, höchstens ${fmtBytes(MAX_UPLOAD_BYTES)}). Zeiten und Strafen sind gesichert.`;
  else if (run.upload === "error") status = "Das Hochladen hat nicht geklappt. Es wird wieder versucht.";
  else if (!autoUpload && run.upload !== "queued") status = "Zeiten sind in der Cloud, das Video noch nicht.";
  else status = "Wartet auf das Hochladen.";

  return (
    <section className="cloud" aria-label="Cloud">
      <p className="cloud-status">{status}</p>
      {progress != null && (
        <div className="meter" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${progress * 100}%` }} />
        </div>
      )}

      {mine && session && groups.length > 0 && (
        <label className="cloud-share">
          <span>Geteilt mit</span>
          <select value={run.groupId ?? ""} onChange={(e) => void shareRun(run.id, e.target.value || null)}>
            <option value="">niemandem</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {!mine && group && <p className="quiet">Geteilt in {group.name}.</p>}

      <div className="cloud-actions">
        {mine && session && run.hasVideo && !run.videoPath && run.upload !== "uploading" && run.upload !== "toobig" && (!autoUpload || run.upload === "error") && (
          <button className="btn" onClick={() => void queueUpload(run.id)}>
            Jetzt hochladen
          </button>
        )}
        {!run.hasVideo && run.videoPath && session && (
          <button className="btn" onClick={() => void downloadVideo(run.id)} disabled={progress != null}>
            <IconDownload /> Aufs Gerät laden
          </button>
        )}
        {(run.hasVideo || (run.videoPath && session)) && (
          <button className="btn" onClick={() => void save()} disabled={busy || progress != null}>
            <IconShare /> Video sichern
          </button>
        )}
        {run.hasVideo && run.videoPath && (
          <button className="btn" onClick={() => void forgetLocalVideo(run.id)}>
            Vom Gerät entfernen
          </button>
        )}
      </div>
      {!session && hasCloud && mine && (
        <button className="btn btn-ink" onClick={() => go("/gruppe")}>
          Anmelden
        </button>
      )}
    </section>
  );
}
