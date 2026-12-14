// Driving one or two <video> elements from a single clock, exact enough to step
// through a run picture by picture.

import { useCallback, useEffect, useRef, useState } from "react";
import { videoTime } from "./compare";

export const FRAME_MS = 1000 / 30;
export const RATES = [1, 0.5, 0.25] as const;

export interface Film {
  el: HTMLVideoElement | null;
  /** position in this film that corresponds to T = 0 */
  off: number;
  durationMs: number;
}

/** Sets the position, without piling seeks onto a film that is still seeking. */
function place(el: HTMLVideoElement & { _want?: number }, seconds: number) {
  if (el.seeking) {
    el._want = seconds;
    if (!el.onseeked)
      el.onseeked = () => {
        el.onseeked = null;
        const w = el._want;
        el._want = undefined;
        if (w != null && Math.abs(el.currentTime - w) > 0.01) place(el, w);
      };
    return;
  }
  el.currentTime = seconds;
}

/**
 * Films recorded by a browser often carry no length ("Infinity"), and then they
 * cannot be seeked. Jumping far past the end once makes the browser find it.
 */
export function mendDuration(el: HTMLVideoElement): void {
  if (Number.isFinite(el.duration) && el.duration > 0) return;
  const done = () => {
    el.removeEventListener("durationchange", check);
    el.removeEventListener("timeupdate", check);
    el.currentTime = 0;
  };
  const check = () => {
    if (Number.isFinite(el.duration) && el.duration > 0) done();
  };
  el.addEventListener("durationchange", check);
  el.addEventListener("timeupdate", check);
  el.currentTime = 1e7;
}

export interface Clock {
  /** shared time in milliseconds */
  t: number;
  playing: boolean;
  rate: number;
  play(): void;
  pause(): void;
  toggle(): void;
  seek(t: number): void;
  step(frames: number): void;
  setRate(rate: number): void;
}

/**
 * One clock for all films. The first film that is really playing leads; the
 * others are steered towards it by tiny speed changes, so nothing jumps.
 */
export function useClock(films: () => Film[], from: number, to: number): Clock {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRateState] = useState(1);
  const ref = useRef({ t: 0, playing: false, rate: 1, last: 0, from, to });
  ref.current.from = from;
  ref.current.to = to;
  const filmsRef = useRef(films);
  filmsRef.current = films;

  const settle = useCallback(() => {
    const s = ref.current;
    for (const f of filmsRef.current()) {
      if (!f.el) continue;
      if (!f.el.paused) f.el.pause();
      const { t: at } = videoTime(f.off, f.durationMs, s.t);
      if (Math.abs(f.el.currentTime * 1000 - at) > 8) place(f.el, at / 1000);
    }
  }, []);

  const pause = useCallback(() => {
    ref.current.playing = false;
    setPlaying(false);
    settle();
  }, [settle]);

  const seek = useCallback(
    (next: number) => {
      const s = ref.current;
      s.t = Math.max(s.from, Math.min(s.to, next));
      setT(s.t);
      if (s.playing) {
        for (const f of filmsRef.current()) {
          if (!f.el) continue;
          const { t: at } = videoTime(f.off, f.durationMs, s.t);
          place(f.el, at / 1000);
        }
      } else settle();
    },
    [settle],
  );

  const play = useCallback(() => {
    const s = ref.current;
    // at the end: begin again at the anchor (T = 0), or at the first picture
    if (s.t >= s.to - 20) s.t = Math.max(s.from, Math.min(0, s.to));
    s.playing = true;
    s.last = performance.now();
    setPlaying(true);
  }, []);

  const setRate = useCallback((r: number) => {
    ref.current.rate = r;
    setRateState(r);
  }, []);

  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const s = ref.current;
      if (!s.playing) return;
      const all = filmsRef.current().filter((f): f is Film & { el: HTMLVideoElement } => !!f.el);
      const dt = (now - s.last) * s.rate;
      s.last = now;

      // films that should be moving at this moment
      // (a film that has ended must not be played again: the browser would restart it from its first picture)
      const due = all.filter((f) => {
        const v = videoTime(f.off, f.durationMs, s.t);
        return v.inside && v.t < f.durationMs - 30 && !f.el.ended;
      });
      for (const f of all) {
        if (due.includes(f)) continue;
        if (!f.el.paused) f.el.pause();
      }
      for (const f of due) {
        if (f.el.paused && !f.el.seeking) {
          place(f.el, videoTime(f.off, f.durationMs, s.t).t / 1000);
          f.el.playbackRate = s.rate;
          void f.el.play().catch(() => undefined);
        }
      }
      const leader = due.find((f) => !f.el.paused && f.el.readyState >= 3 && !f.el.seeking);
      const stalled = due.some((f) => f.el.readyState < 3 || f.el.seeking);
      if (leader) s.t = leader.el.currentTime * 1000 - leader.off;
      else if (!stalled) s.t += dt;

      for (const f of due) {
        if (f === leader || f.el.paused) continue;
        const err = f.el.currentTime * 1000 - (f.off + s.t);
        if (Math.abs(err) > 180) place(f.el, (f.off + s.t) / 1000);
        else f.el.playbackRate = s.rate * (1 - Math.max(-0.12, Math.min(0.12, err / 400)));
      }
      if (leader) leader.el.playbackRate = s.rate;

      if (s.t >= s.to) {
        s.t = s.to;
        s.playing = false;
        setPlaying(false);
        settle();
      }
      setT(s.t);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [settle]);

  return {
    t,
    playing,
    rate,
    play,
    pause,
    toggle: () => (ref.current.playing ? pause() : play()),
    seek,
    step: (frames) => {
      if (ref.current.playing) pause();
      seek(ref.current.t + frames * FRAME_MS);
    },
    setRate,
  };
}
