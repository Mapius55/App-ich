// The list of runs. Every run is drawn along its time, on one scale for the
// whole list, so a look down the page shows who was fast and where the seconds went.

import { useMemo, useRef, useState } from "react";
import { Board } from "../components/Board";
import { RunLine } from "../components/Track";
import { IconCheck, IconCloud, IconCloudUp, IconCompare, IconDevice, IconPlus } from "../components/icons";
import { result } from "../lib/marks";
import { probeVideo } from "../lib/recorder";
import { go } from "../lib/router";
import { createRun, ownerName, setCompareSel, toast, useApp, visibleRuns } from "../lib/store";
import { fmtDay, fmtHourMinute, fmtSeconds, sameDay } from "../lib/time";
import type { Run } from "../lib/types";

/** How long a run is on the shared scale: its total when finished, else what was filmed after the start. */
function lengthOf(run: Run): number {
  const r = result(run);
  if (r.totalMs != null) return r.totalMs;
  if (run.startMs == null) return 0;
  return Math.max(run.durationMs, ...run.marks.map((m) => m.t), run.startMs) - run.startMs;
}

export function Runs() {
  const all = useApp((s) => s.runs);
  const session = useApp((s) => s.session);
  const groups = useApp((s) => s.groups);
  const progress = useApp((s) => s.progress);
  const sel = useApp((s) => s.compareSel);
  const hasCloud = useApp((s) => s.hasCloud);
  const syncing = useApp((s) => s.syncing);
  const online = useApp((s) => s.online);
  const [who, setWho] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const runs = useMemo(() => visibleRuns(all), [all]);
  const athletes = useMemo(() => {
    const names = new Map<string, string>();
    for (const r of runs) if (r.athlete) names.set(r.athlete.toLowerCase(), r.athlete);
    return [...names.values()].sort((x, y) => x.localeCompare(y, "de"));
  }, [runs]);
  const activeWho = who && athletes.includes(who) ? who : null;
  const shown = activeWho ? runs.filter((r) => r.athlete === activeWho) : runs;
  const scaleMs = Math.max(30_000, ...shown.map(lengthOf));

  const tap = (run: Run) => {
    if (!sel) return go(`/lauf/${run.id}`);
    if (sel.includes(run.id)) return setCompareSel(sel.filter((x) => x !== run.id));
    // a third pick replaces the older of the two
    setCompareSel([...sel, run.id].slice(-2));
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setImporting(true);
    try {
      const { durationMs, thumb } = await probeVideo(file);
      const run = await createRun(
        {
          athlete: "",
          recordedAt: new Date(file.lastModified || Date.now()).toISOString(),
          durationMs,
          startMs: null,
          finishMs: null,
          marks: [],
          mime: file.type || "video/mp4",
          thumb,
        },
        file,
      );
      go(`/lauf/${run.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Dieses Video lässt sich nicht lesen.", "error");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const waiting = runs.filter((r) => r.ownerId === session?.userId && r.hasVideo && !r.videoPath && r.upload !== "toobig").length;
  let state = "";
  if (!hasCloud) state = "";
  else if (!session) state = "Nicht angemeldet";
  else if (!online) state = "Offline";
  else if (waiting > 0) state = waiting === 1 ? "1 Video lädt hoch" : `${waiting} Videos laden hoch`;
  else if (syncing) state = "Gleicht ab …";
  else state = "In der Cloud";

  return (
    <div className="page runs">
      <header className="bar bar-home">
        <h1 className="wordmark">
          <i aria-hidden="true" />
          Run Monitor
        </h1>
        {state && (
          <button className="bar-state" onClick={() => go("/gruppe")}>
            {state}
          </button>
        )}
      </header>

      {runs.length > 0 && (
        <div className="runs-tools">
          <button
            className={`tool${sel ? " tool-on" : ""}`}
            onClick={() => setCompareSel(sel ? null : [])}
            aria-pressed={!!sel}
            disabled={runs.length < 2}
          >
            <IconCompare /> Vergleichen
          </button>
          <button className="tool" onClick={() => fileRef.current?.click()} disabled={importing}>
            <IconPlus /> {importing ? "Liest …" : "Video hinzufügen"}
          </button>
        </div>
      )}
      {athletes.length > 1 && (
        <div className="chips runs-names" role="group" aria-label="Nach Namen filtern">
          <button className={`chip${activeWho == null ? " chip-on" : ""}`} onClick={() => setWho(null)}>
            Alle
          </button>
          {athletes.map((n) => (
            <button key={n} className={`chip${activeWho === n ? " chip-on" : ""}`} onClick={() => setWho(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      <input ref={fileRef} type="file" accept="video/*" hidden onChange={(e) => void importFile(e.target.files?.[0])} />

      {sel && (
        <p className="runs-pick" role="status">
          {sel.length === 0 ? "Zwei Läufe antippen." : sel.length === 1 ? "Noch einen Lauf antippen." : "Zwei Läufe gewählt."}
        </p>
      )}

      {runs.length === 0 ? (
        <div className="first">
          <h2>Noch kein Lauf</h2>
          <p>Filme eine Fahrt und drücke dabei Start, Zwischenzeit und Ziel. Berührungen und ausgelassene Tore gibst du mit +2 und +50.</p>
          <button className="btn btn-ink btn-big" onClick={() => go("/film")}>
            Ersten Lauf filmen
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()} disabled={importing}>
            {importing ? "Video wird gelesen …" : "Video vom Gerät hinzufügen"}
          </button>
        </div>
      ) : (
        <ol className="runs-list">
          {shown.map((run, i) => {
            const r = result(run);
            const head = i === 0 || !sameDay(run.recordedAt, shown[i - 1].recordedAt);
            const by = run.ownerId && run.ownerId !== session?.userId ? ownerName(run, { groups, session }) : "";
            const picked = sel ? sel.indexOf(run.id) : -1;
            const p = progress[run.id];
            return (
              <li key={run.id}>
                {head && <h2 className="day">{fmtDay(run.recordedAt)}</h2>}
                <button className={`run${picked >= 0 ? " run-picked" : ""}`} onClick={() => tap(run)} aria-pressed={sel ? picked >= 0 : undefined}>
                  <span className="run-thumb">
                    {run.thumb ? <img src={run.thumb} alt="" loading="lazy" /> : <i />}
                    {sel && <span className={`run-tick${picked >= 0 ? " run-tick-on" : ""}`}>{picked >= 0 ? (picked === 0 ? "A" : "B") : ""}</span>}
                  </span>
                  <span className="run-who">
                    <b>{run.athlete || "Ohne Namen"}</b>
                    <small>
                      <span className="run-bits">
                        <span>{fmtHourMinute(run.recordedAt)}</span>
                        {by && <span>von {by}</span>}
                        <RunState run={run} mine={!by} progress={p} signedIn={!!session} />
                      </span>
                    </small>
                  </span>
                  <span className="run-time">
                    <Board value={r.totalMs != null ? fmtSeconds(r.totalMs) : "–.––"} size="l" empty={r.totalMs == null} />
                    {r.runMs != null && r.penaltySec > 0 && (
                      <small>
                        {fmtSeconds(r.runMs)} <i className="pen-tag">+{r.penaltySec}</i>
                      </small>
                    )}
                  </span>
                  <RunLine run={run} scaleMs={scaleMs} />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {sel && sel.length === 2 && (
        <div className="runs-go">
          <button
            className="btn btn-board btn-big"
            onClick={() => {
              const [x, y] = sel;
              setCompareSel(null);
              go(`/vergleich/${x}/${y}`);
            }}
          >
            <IconCheck /> Vergleich öffnen
          </button>
        </div>
      )}
    </div>
  );
}

function RunState({ run, mine, progress, signedIn }: { run: Run; mine: boolean; progress: number | undefined; signedIn: boolean }) {
  if (progress != null)
    return (
      <span className="run-state">
        <IconCloudUp width={15} height={15} /> {Math.round(progress * 100)} %
      </span>
    );
  if (run.videoPath)
    return (
      <span className="run-state" title={run.hasVideo ? "In der Cloud und auf diesem Gerät" : "In der Cloud"}>
        <IconCloud width={15} height={15} />
        {run.hasVideo && <IconDevice width={15} height={15} />}
      </span>
    );
  if (!mine) return <span className="run-state">Video folgt</span>;
  if (run.upload === "toobig") return <span className="run-state run-state-warn">zu gross für die Cloud</span>;
  if (run.upload === "error") return <span className="run-state run-state-warn">Hochladen offen</span>;
  if (!signedIn)
    return (
      <span className="run-state" title="Nur auf diesem Gerät">
        <IconDevice width={15} height={15} />
      </span>
    );
  return (
    <span className="run-state">
      <IconDevice width={15} height={15} /> wartet
    </span>
  );
}
