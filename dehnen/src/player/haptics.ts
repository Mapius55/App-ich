// Cues you can feel. Never a sound: nothing here touches the audio session, so music keeps playing.
// Android and others: navigator.vibrate. iOS has no vibration API; there, toggling a hidden
// <input type="checkbox" switch> through its label gives a light tick on newer versions and
// simply does nothing on older ones.
import type { Cue } from "./steps.ts";

/** milliseconds on, off, on, ... : short for a switch, double for the next exercise, long at the end */
const PATTERN: Record<Cue, number[]> = {
  start: [70],
  switch: [70],
  next: [70, 120, 70],
  end: [450],
};

/** the same idea in single ticks, for the switch trick */
const TICKS: Record<Cue, number> = { start: 1, switch: 1, next: 2, end: 3 };
const TICK_GAP_MS = 140;

export function canVibrate(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

function switchTick(): void {
  try {
    const label = document.createElement("label");
    label.setAttribute("aria-hidden", "true");
    label.style.display = "none";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.tabIndex = -1;
    label.appendChild(input);
    document.head.appendChild(label);
    label.click();
    document.head.removeChild(label);
  } catch {
    // no haptics on this device
  }
}

/** One cue for the hand or the floor next to the mat. Safe to call anywhere; does nothing where it cannot. */
export function buzz(cue: Cue): void {
  if (typeof document === "undefined" || document.visibilityState !== "visible") return;
  if (canVibrate()) {
    try {
      navigator.vibrate(PATTERN[cue]);
    } catch {
      // blocked (no touch yet, or switched off by the system)
    }
    return;
  }
  const n = TICKS[cue];
  for (let i = 0; i < n; i++) {
    if (i === 0) switchTick();
    else window.setTimeout(switchTick, i * TICK_GAP_MS);
  }
}
