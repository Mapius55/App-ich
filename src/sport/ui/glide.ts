/** How a scroll that the app starts may move: gliding, unless the person asked the system for less motion. */
export const glide = (): ScrollBehavior => (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
