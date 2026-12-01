// The texts describe one-sided exercises for the LEFT side. On the right side the player swaps
// the words: links ↔ rechts, linke ↔ rechte and so on. Whole words only ("aufrecht" and
// "senkrecht" stay), and a "rechter Winkel" stays a right angle.
import type { Side } from "../types.ts";

const LETTER = "A-Za-zÄÖÜäöü";
// no lookbehind: older Safari cannot parse it
const WORD = new RegExp(`(^|[^${LETTER}])(link|recht)(e[nrsm]?|s)(?![${LETTER}])`, "gi");

export function mirrorText(text: string): string {
  return text.replace(WORD, (match: string, pre: string, stem: string, ending: string, offset: number, whole: string) => {
    if (/^\s+Winkel/.test(whole.slice(offset + match.length))) return match;
    const swapped = stem.toLowerCase() === "link" ? "recht" : "link";
    const first = stem[0] === stem[0].toUpperCase() ? swapped[0].toUpperCase() : swapped[0];
    return pre + first + swapped.slice(1) + ending;
  });
}

/** The text as it is for the left side, mirrored for the right one. */
export function forSide(text: string, side: Side | null | undefined): string {
  return side === "R" ? mirrorText(text) : text;
}
