// Two runs at once, lined up at the start (or at a split), on one clock.

import { useEffect, useMemo, useRef, useState } from "react";
import { Board } from "../components/Board";
import { Scrub } from "../components/Track";
import { IconBack, IconPause, IconPlay, IconStepBack, IconStepForward } from "../components/icons";
import { anchorLabel, deltas, pair, sharedAnchors, type Anchor } from "../lib/compare";
import { result } from "../lib/marks";
import { mendDuration, RATES, useClock } from "../lib/player";
import { back, go } from "../lib/router";
import { useApp } from "../lib/store";
import { fmtDelta, fmtSeconds } from "../lib/time";
import type { Run } from "../lib/types";
import { useVideo } from "../lib/useVideo";

type Layout = "stack" | "side" | "blend";

const LAYOUT_LABEL: Record<Layout, string> = { stack: "Übereinander", side: "Nebeneinander", blend: "Überlagert" };

const landscape = () => window.matchMedia("(orientation: landscape)").matches;

export function Compare({ a, b }: { a: string; b: string }) {
  const runs = useApp((s) => s.runs);
  const runA = runs.find((r) => r.id === a && !r.deleted);
  const runB = runs.find((r) => r.id === b && !r.deleted);
  if (!runA || !runB) {
    return (
      <div className="page">
        <header className="bar">
          <button className="icon-btn" onClick={back} aria-label="Zurück">
            <IconBack />
          </button>
          <h1>Vergleich</h1>
        </header>
        <p className="empty">Einer der beiden Läufe ist nicht mehr da.</p>
      </div>
    );
  }
  return <Both a={runA} b={runB} />;
}

function Both({ a, b }: { a: Run; b: Run }) {
  const refA = useRef<HTMLVideoElement>(null);
  const refB = useRef<HTMLVideoElement>(null);
  const videoA = useVideo(a);
  const videoB = useVideo(b);
  const [anchor, setAnchor] = useState<Anchor>("start");
  const [nudge, setNudge] = useState(0);
  const [layout, setLayout] = useState<Layout>(() => (landscape() ? "side" : "stack"));
  const chosen = useRef(false);
  const [blend, setBlend] = useState(0.5);

  const anchors = useMemo(() => sharedAnchors(a, b), [a, b]);
  const safeAnchor = anchors.includes(anchor) ? anchor : "start";
  const p = useMemo(() => pair(a, b, safeAnchor, nudge), [a, b, safeAnchor, nudge]);

  const clock = useClock(
    () => [
      { el: refA.current, off: p.offA, durationMs: a.durationMs },
      { el: refB.current, off: p.offB, durationMs: b.durationMs },
    ],
    p.from,
    p.to,
  );

  // turning the phone switches between above and beside, until a layout is picked by hand
  useEffect(() => {
    const mq = window.matchMedia("(orientation: landscape)");
    const on = () => {
      if (!chosen.current) setLayout(mq.matches ? "side" : "stack");
    };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // a new anchor or a nudge moves the films under the clock: put them back in place
  const seek = clock.seek;
  useEffect(() => {
    seek(0);
  }, [safeAnchor, seek]);
  useEffect(() => {
    seek(clock.t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nudge]);

  const rows = deltas(a, b);
  const noStart = a.startMs == null || b.startMs == null;
  const nextLayout = () => {
    chosen.current = true;
    setLayout((l) => (l === "stack" ? "side" : l === "side" ? "blend" : "stack"));
  };

  const film = (run: Run, video: ReturnType<typeof useVideo>, ref: React.RefObject<HTMLVideoElement | null>, tag: "A" | "B") => {
    const r = result(run);
    return (
      <div className={`cmp-film cmp-film-${tag}`} style={tag === "B" && layout === "blend" ? { opacity: blend } : undefined}>
        {video.status === "ready" ? (
          <video
            ref={ref}
            src={video.url}
            playsInline
            muted
            preload="auto"
            onLoadedMetadata={(e) => {
              mendDuration(e.currentTarget);
              seek(clock.t);
            }}
            onClick={clock.toggle}
          />
        ) : (
          <div className="film-none">{video.status === "loading" ? "Video wird geladen …" : "Zu diesem Lauf ist kein Video da."}</div>
        )}
        <div className={`cmp-tag cmp-tag-${tag}`}>
          <b>{tag}</b>
          <span>{run.athlete || "Ohne Namen"}</span>
          {r.totalMs != null && <em>{fmtSeconds(r.totalMs)}</em>}
        </div>
      </div>
    );
  };

  return (
    <div className={`cmp cmp-${layout}`}>
      <header className="cmp-bar">
        <button className="rec-round" onClick={back} aria-label="Zurück">
          <IconBack />
        </button>
        <div className="cmp-now">
          <Board value={fmtSeconds(clock.t)} size="m" label={`${fmtSeconds(clock.t)} Sekunden`} />
          <small>
            {clock.t < 0 ? "vor" : "nach"} {anchorLabel(safeAnchor)}
          </small>
        </div>
        <button className="cmp-pill" onClick={nextLayout} aria-label={`Anordnung: ${LAYOUT_LABEL[layout]}. Ändern`}>
          {LAYOUT_LABEL[layout]}
        </button>
      </header>

      <div className="cmp-films">
        {film(a, videoA, refA, "A")}
        {film(b, videoB, refB, "B")}
      </div>

      <div className="cmp-panel">
        {layout === "blend" && (
          <label className="cmp-mix">
            <span>A</span>
            <input type="range" min={0} max={1} step={0.05} value={blend} onChange={(e) => setBlend(Number(e.target.value))} aria-label="Durchsicht von B" />
            <span>B</span>
          </label>
        )}

        <Scrub
          from={p.from}
          to={p.to}
          at={clock.t}
          onSeek={clock.seek}
          lanes={[
            { offset: p.offA, run: a, label: "A" },
            { offset: p.offB, run: b, label: "B" },
          ]}
        />

        <div className="transport transport-dark">
          <button className="t-btn" onClick={() => clock.step(-1)} aria-label="Ein Bild zurück">
            <IconStepBack />
          </button>
          <button className="t-btn t-play" onClick={clock.toggle} aria-label={clock.playing ? "Pause" : "Abspielen"}>
            {clock.playing ? <IconPause /> : <IconPlay />}
          </button>
          <button className="t-btn" onClick={() => clock.step(1)} aria-label="Ein Bild vor">
            <IconStepForward />
          </button>
          <button
            className="t-btn t-rate"
            onClick={() => clock.setRate(RATES[(RATES.indexOf(clock.rate as (typeof RATES)[number]) + 1) % RATES.length])}
            aria-label={`Tempo ${clock.rate}-fach, ändern`}
          >
            {clock.rate === 1 ? "1×" : clock.rate === 0.5 ? "½×" : "¼×"}
          </button>
          <button className="t-btn t-swap" onClick={() => go(`/vergleich/${b.id}/${a.id}`, true)} aria-label="A und B tauschen">
            A⇄B
          </button>
        </div>

        <div className="cmp-sync">
          <span>Gleich ab</span>
          <div className="chips">
            {anchors.map((x) => (
              <button key={String(x)} className={`chip chip-dark${x === safeAnchor ? " chip-on" : ""}`} onClick={() => setAnchor(x)}>
                {anchorLabel(x)}
              </button>
            ))}
          </div>
        </div>

        <div className="cmp-nudge">
          <span>B verschieben</span>
          <button className="chip chip-dark" onClick={() => setNudge((n) => n - 33)} aria-label="B ein Bild früher">
            −1 Bild
          </button>
          <output>{nudge === 0 ? "0" : fmtDelta(nudge)}</output>
          <button className="chip chip-dark" onClick={() => setNudge((n) => n + 33)} aria-label="B ein Bild später">
            +1 Bild
          </button>
        </div>

        {noStart && <p className="cmp-note">Bei einem Lauf fehlt der Start. Er beginnt mit dem ersten Bild; setze den Start im Lauf, dann stimmen beide überein.</p>}

        <table className="cmp-table">
          <thead>
            <tr>
              <th />
              <th>A</th>
              <th>B</th>
              <th>B − A</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th>{row.label}</th>
                <td>{row.a != null ? fmtSeconds(row.a) : "–"}</td>
                <td>{row.b != null ? fmtSeconds(row.b) : "–"}</td>
                <td className={row.delta == null || Math.round(row.delta / 10) === 0 ? "" : row.delta < 0 ? "faster" : "slower"}>
                  {row.delta != null ? fmtDelta(row.delta) : "–"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
