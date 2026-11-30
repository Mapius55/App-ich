/** Joins class names, leaving out everything falsy: cx("kw-a", on && "is-on"). */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
