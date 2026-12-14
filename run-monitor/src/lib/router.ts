// Screens live in the address after the # sign, so the phone's back gesture works.

import { useSyncExternalStore } from "react";

export type Route =
  | { name: "runs" }
  | { name: "film" }
  | { name: "run"; id: string }
  | { name: "compare"; a: string; b: string }
  | { name: "group"; code?: string };

export function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case "film":
      return { name: "film" };
    case "lauf":
      return parts[1] ? { name: "run", id: parts[1] } : { name: "runs" };
    case "vergleich":
      return parts[1] && parts[2] ? { name: "compare", a: parts[1], b: parts[2] } : { name: "runs" };
    case "gruppe":
      return { name: "group", code: parts[1] };
    default:
      return { name: "runs" };
  }
}

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

let lastHash = "";
let lastRoute: Route = { name: "runs" };

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, () => {
    if (location.hash !== lastHash) {
      lastHash = location.hash;
      lastRoute = parse(lastHash);
    }
    return lastRoute;
  });
}

let depth = 0;

export function go(path: string, replace = false) {
  const target = `#${path}`;
  if (location.hash === target) return;
  if (replace) location.replace(target);
  else {
    depth++;
    location.hash = path;
  }
}

/** Back to where the person came from; to the list when the app was opened on this screen. */
export function back() {
  if (depth > 0) {
    depth--;
    history.back();
  } else go("/", true);
}

export const inviteLink = (code: string) => `${location.origin}${location.pathname}#/gruppe/${encodeURIComponent(code)}`;
