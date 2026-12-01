// Small hooks shared by the screens.
import { useEffect, useState } from "react";
import { dayKey } from "../logic/stats.ts";

/** Today's local day as YYYY-MM-DD. Follows the calendar: the value changes after midnight and when the app comes back to the front. */
export function useToday(): string {
  const [day, setDay] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const check = () => setDay(dayKey(new Date()));
    const id = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  return day;
}
