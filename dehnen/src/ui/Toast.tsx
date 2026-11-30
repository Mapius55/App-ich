// Toast: a short confirmation at the bottom, optionally with one action (undo). One at a time; never a sound.
//   toast("Aus Favoriten entfernt", { actionLabel: "Rückgängig", onAction: () => toggleFavorite(id) })
// <ToastHost /> is rendered once by the app shell.
import { useSyncExternalStore } from "react";
import { Icon } from "./icons.tsx";
import type { IconName } from "./icons.tsx";

export interface ToastOptions {
  /** label of the one action, e.g. "Rückgängig" */
  actionLabel?: string;
  /** runs when the action is tapped; the toast closes */
  onAction?: () => void;
  /** milliseconds until it goes away; default 3200, with an action 5600 */
  duration?: number;
  /** a small icon before the text */
  icon?: IconName;
}

interface ToastState extends ToastOptions {
  id: number;
  message: string;
}

let current: ToastState | null = null;
let counter = 0;
let timer: number | undefined;
const listeners = new Set<() => void>();

function emit(): void {
  for (const l of listeners) l();
}

/** Shows a toast; a toast that is still up is replaced. */
export function toast(message: string, options: ToastOptions = {}): void {
  if (typeof window === "undefined") return;
  window.clearTimeout(timer);
  counter += 1;
  current = { ...options, id: counter, message };
  const ms = options.duration ?? (options.actionLabel ? 5600 : 3200);
  timer = window.setTimeout(dismissToast, ms);
  emit();
}

/** Takes the current toast away. */
export function dismissToast(): void {
  if (typeof window !== "undefined") window.clearTimeout(timer);
  if (!current) return;
  current = null;
  emit();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

const get = (): ToastState | null => current;

/** The place where toasts appear (a polite live region). Render it once, inside .kw-app. */
export function ToastHost() {
  const t = useSyncExternalStore(subscribe, get, get);
  return (
    <div className="kw-toasts" role="status" aria-live="polite" aria-atomic="true">
      {t && (
        <div key={t.id} className="kw-toast">
          {t.icon && <Icon name={t.icon} size={18} className="kw-toast__icon" />}
          <span className="kw-toast__text">{t.message}</span>
          {t.actionLabel && (
            <button
              type="button"
              className="kw-toast__action"
              onClick={() => {
                const run = t.onAction;
                dismissToast();
                run?.();
              }}
            >
              {t.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
