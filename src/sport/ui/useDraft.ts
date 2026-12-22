import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { draftFor, dropDraft, keepDraft } from "../lib/hot";

/**
 * The values of a form while it is open. `dirty` says whether anything differs from what the form
 * opened with, so the sheet can ask before it throws that away. The values also survive a reload of
 * the page by a host (see lib/hot.ts).
 */
export function useDraft<T extends object>(key: string, fresh: () => T): [T, Dispatch<SetStateAction<T>>, boolean] {
  const base = useRef("");
  const [value, setValue] = useState<T>(() => {
    const start = fresh();
    base.current = JSON.stringify(start);
    return draftFor(key, () => start);
  });
  useEffect(() => {
    keepDraft(key, value);
    return () => dropDraft(key);
  }, [key, value]);
  const dirty = useMemo(() => JSON.stringify(value) !== base.current, [value]);
  return [value, setValue, dirty];
}
