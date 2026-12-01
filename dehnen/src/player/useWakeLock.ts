// Keeps the screen awake while `active` is true (Screen Wake Lock API, where the device has it).
// The lock is lost whenever the page is hidden, so it is taken again on return. No video trick:
// nothing here may touch the audio session.
import { useEffect } from "react";

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let pending = false;
    let ended = false;

    const acquire = (): void => {
      if (ended || pending || sentinel || document.visibilityState !== "visible") return;
      pending = true;
      navigator.wakeLock
        .request("screen")
        .then((lock) => {
          pending = false;
          if (ended) {
            lock.release().catch(() => undefined);
            return;
          }
          sentinel = lock;
          lock.addEventListener("release", () => {
            if (sentinel === lock) sentinel = null;
          });
        })
        .catch(() => {
          // low battery or not allowed: the session goes on without it
          pending = false;
        });
    };

    const onVisible = (): void => {
      if (document.visibilityState === "visible") acquire();
    };

    acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", onVisible);
      const lock = sentinel;
      sentinel = null;
      if (lock) lock.release().catch(() => undefined);
    };
  }, [active]);
}
