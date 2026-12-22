// Linie's own icon set (SF Symbols are not available on the web). 24 × 24, round joins, one stroke
// weight; the four tab icons are solid shapes. Every icon is decorative by default: the control that
// carries it has the label.
import type { ReactNode, SVGProps } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const F = { fill: "currentColor", stroke: "none" } as const;

const ICONS = {
  // ---- tabs (solid) ----
  /** a kayak seen from above with its paddle: "today" is where the boat is */
  boat: (
    <g transform="rotate(38 12 12)">
      <path {...F} fillRule="evenodd" d="M12 1.2c2.7 3.3 4 7 4 10.8s-1.3 7.5-4 10.8c-2.7-3.3-4-7-4-10.8S9.3 4.500 12 1.2Zm0 7.9c-1.050 0-1.9 1.200-1.9 2.700s.85 2.700 1.9 2.700 1.9-1.200 1.9-2.700-.85-2.700-1.9-2.700Z" />
      <path {...S} strokeWidth={1.7} d="M3.2 14.6 20.8 9.4" />
      <path {...F} d="M1.3 13.9c.5-1.300 1.600-1.900 2.900-1.600l.9 3.200c-1.200.9-2.600.7-3.500-.300-.3-.4-.4-.8-.3-1.300ZM22.700 10.100c-.5 1.300-1.600 1.900-2.900 1.600l-.9-3.200c1.200-.9 2.600-.7 3.500.3.3.4.4.8.3 1.300Z" />
    </g>
  ),
  week: (
    <path
      {...F}
      fillRule="evenodd"
      d="M6.200 3.300h11.600a3.900 3.900 0 0 1 3.900 3.900v9.600a3.900 3.900 0 0 1-3.900 3.900H6.200a3.900 3.900 0 0 1-3.900-3.900V7.200a3.900 3.900 0 0 1 3.900-3.900ZM6 8.300h2.900v2.900H6Zm4.550 0h2.900v2.900h-2.900Zm4.550 0H18v2.900h-2.900ZM6 12.900h2.900v2.900H6Zm4.550 0h2.900v2.900h-2.900Zm4.550 0H18v2.900h-2.900Z"
    />
  ),
  /** the line through a gate */
  line: (
    <>
      <path {...S} strokeWidth={2.7} d="M5 3C5 10 19 14 19 21" />
      <circle {...F} cx="8.5" cy="16.3" r="2.2" />
      <circle {...F} cx="15.500" cy="7.700" r="2.2" />
    </>
  ),
  form: <path {...F} d="M2.500 20.500V15.200c2.900 0 3.400-8.900 7.400-8.900 3.300 0 3.300 5.600 6 5.600 2.600 0 3.200-5.900 5.600-5.900v14.500a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1Z" />,

  // ---- sport categories ----
  wave: <path {...S} d="M2.500 9c2.200 0 2.200-2 4.700-2s2.600 2 4.800 2 2.300-2 4.800-2 2.500 2 4.700 2M2.500 15.500c2.200 0 2.200-2 4.700-2s2.600 2 4.800 2 2.300-2 4.800-2 2.500 2 4.700 2" />,
  dumbbell: <path {...S} d="M6.500 6.800v10.400M17.500 6.800v10.400M3.300 9.500v5M20.700 9.500v5M6.500 12h11" />,
  pulse: <path {...S} d="M2.500 12.500h4l2.300-6 3.900 11.500 2.600-7.800 1.500 2.300h4.700" />,
  dots: (
    <>
      <circle {...F} cx="5.500" cy="12" r="1.9" />
      <circle {...F} cx="12" cy="12" r="1.9" />
      <circle {...F} cx="18.500" cy="12" r="1.9" />
    </>
  ),

  // ---- season ----
  /** two striped poles hanging from a wire */
  gate: (
    <>
      <path {...S} d="M3.500 4.500h17" />
      <path fill="none" stroke="currentColor" strokeWidth={3.4} strokeDasharray="3 2.400" d="M8 5.800v14.400M16 5.800v14.400" />
    </>
  ),
  tent: <path {...S} d="M3.500 19.500 12 4.800l8.500 14.700ZM12 4.800V3M9.300 19.500 12 14.300l2.700 5.200" />,
  stretch: <path {...S} strokeWidth={2.300} d="M4.500 6.500h8M4.500 12h15M4.500 17.500h11" />,
  flag: <path {...S} d="M5.500 21V4.200M5.500 4.900c4.300-2.300 6.400 2.300 13 0v8.800c-6.600 2.300-8.700-2.300-13 0" />,
  target: (
    <>
      <circle {...S} cx="12" cy="12" r="8.6" />
      <circle {...S} cx="12" cy="12" r="4.300" />
      <circle {...F} cx="12" cy="12" r="1.300" />
    </>
  ),
  stopwatch: (
    <>
      <circle {...S} cx="12" cy="13.600" r="7.300" />
      <path {...S} d="M12 13.600V9.800M9.800 3h4.400M12 3v3.300" />
    </>
  ),

  // ---- actions ----
  plus: <path {...S} strokeWidth={2.300} d="M12 5v14M5 12h14" />,
  check: <path {...S} strokeWidth={2.300} d="m5 12.700 4.500 4.500L19 7.500" />,
  close: <path {...S} strokeWidth={2.200} d="m6.500 6.500 11 11m0-11-11 11" />,
  "chevron-left": <path {...S} strokeWidth={2.300} d="M14.500 5.500 8 12l6.500 6.500" />,
  "chevron-right": <path {...S} strokeWidth={2.300} d="M9.500 5.500 16 12l-6.500 6.500" />,
  "chevron-down": <path {...S} strokeWidth={2.300} d="m5.500 9.300 6.500 6.400 6.500-6.400" />,
  pencil: <path {...S} d="m4.500 19.500.9-4.100L16.100 4.700a1.900 1.900 0 0 1 2.700 0l.5.5a1.900 1.900 0 0 1 0 2.700L8.600 18.600ZM14.300 6.500l3.200 3.200" />,
  trash: <path {...S} d="M4.500 7h15M9.500 7V4.700h5V7M6.300 7l.9 12.300h9.600L17.700 7M10 10.700v5.300M14 10.700v5.300" />,
  refresh: <path {...S} d="M19.600 12a7.600 7.600 0 1 1-2.200-5.400M19.700 4.300v4.400h-4.400" />,
  list: (
    <>
      <path {...S} d="M9 7h10.500M9 12h10.500M9 17h10.500" />
      <circle {...F} cx="4.900" cy="7" r="1.250" />
      <circle {...F} cx="4.900" cy="12" r="1.250" />
      <circle {...F} cx="4.900" cy="17" r="1.250" />
    </>
  ),
  locate: (
    <>
      <circle {...S} cx="12" cy="12" r="5.800" />
      <circle {...F} cx="12" cy="12" r="1.700" />
      <path {...S} d="M12 2.500v3.200M12 18.300v3.200M2.500 12h3.200M18.300 12h3.200" />
    </>
  ),
  logout: <path {...S} d="M14 4.500h4.300a1.200 1.200 0 0 1 1.200 1.200v12.600a1.200 1.200 0 0 1-1.200 1.200H14M10.300 8l-4 4 4 4M6.500 12h9" />,

  // ---- misc ----
  person: (
    <>
      <circle {...S} cx="12" cy="8.200" r="3.700" />
      <path {...S} d="M4.700 20c.9-3.700 3.700-5.500 7.300-5.500s6.400 1.800 7.300 5.500" />
    </>
  ),
  clock: (
    <>
      <circle {...S} cx="12" cy="12" r="8.600" />
      <path {...S} d="M12 7.300V12l3.200 2" />
    </>
  ),
  pin: (
    <>
      <path {...S} d="M12 21.200s6.600-5.700 6.600-11.200a6.600 6.600 0 0 0-13.200 0c0 5.500 6.600 11.200 6.600 11.200Z" />
      <circle {...S} cx="12" cy="10" r="2.300" />
    </>
  ),
  moon: <path {...S} d="M19.700 14.300A8.200 8.200 0 1 1 9.700 4.300a6.400 6.400 0 0 0 10 10Z" />,
  bolt: <path {...S} d="M13 2.700 5.200 13.500h5.900l-1 7.800 7.700-10.800h-5.900Z" />,
  info: (
    <>
      <circle {...S} cx="12" cy="12" r="8.600" />
      <path {...S} strokeWidth={2.100} d="M12 11.200v5.300" />
      <circle {...F} cx="12" cy="7.900" r="1.200" />
    </>
  ),
  cloud: <path {...S} d="M7.200 18.500a4.300 4.300 0 0 1-.6-8.500 5.700 5.700 0 0 1 11 1.100 3.700 3.700 0 0 1-.4 7.400Z" />,
  heart: <path {...S} d="M12 20.300S4.500 15.800 4.500 10.100A4.300 4.300 0 0 1 12 7.300a4.300 4.300 0 0 1 7.500 2.800c0 5.700-7.500 10.200-7.500 10.200Z" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" {...rest}>
      {ICONS[name]}
    </svg>
  );
}
