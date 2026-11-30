// The cue for the corner of the eye: a soft veil in the water colour over the whole screen that fades within 600 ms.
// One veil per change, low contrast, never more often than the steps change.
import { useCallback, useState } from "react";
import type { ReactNode } from "react";

/** [the veil to render somewhere in the screen, fire()] */
export function useFlash(): [ReactNode, (strong?: boolean) => void] {
  const [veil, setVeil] = useState<{ id: number; strong: boolean } | null>(null);
  const fire = useCallback((strong = false) => {
    setVeil((v) => ({ id: (v?.id ?? 0) + 1, strong }));
  }, []);
  const node = veil ? <div key={veil.id} className={veil.strong ? "kw-flash kw-flash--strong" : "kw-flash"} aria-hidden="true" onAnimationEnd={() => setVeil(null)} /> : null;
  return [node, fire];
}
