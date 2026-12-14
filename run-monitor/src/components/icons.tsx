// Line icons, drawn for this app. 24 px grid, 2 px strokes.
import type { ReactNode, SVGProps } from "react";

const Svg = ({ children, ...p }: SVGProps<SVGSVGElement> & { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    {children}
  </svg>
);

type P = SVGProps<SVGSVGElement>;

export const IconBack = (p: P) => (
  <Svg {...p}>
    <path d="M15 5l-7 7 7 7" />
  </Svg>
);
export const IconClose = (p: P) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);
export const IconPlay = (p: P) => (
  <Svg {...p}>
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
  </Svg>
);
export const IconPause = (p: P) => (
  <Svg {...p}>
    <path d="M8 5v14M16 5v14" strokeWidth="3" />
  </Svg>
);
export const IconStepBack = (p: P) => (
  <Svg {...p}>
    <path d="M17 6l-8 6 8 6zM6 6v12" />
  </Svg>
);
export const IconStepForward = (p: P) => (
  <Svg {...p}>
    <path d="M7 6l8 6-8 6zM18 6v12" />
  </Svg>
);
export const IconUndo = (p: P) => (
  <Svg {...p}>
    <path d="M8 5L4 9l4 4" />
    <path d="M4 9h9a5.5 5.5 0 010 11H8" />
  </Svg>
);
export const IconTrash = (p: P) => (
  <Svg {...p}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
  </Svg>
);
export const IconCloud = (p: P) => (
  <Svg {...p}>
    <path d="M7 18a4 4 0 01-.6-7.96A6 6 0 0118 9.5a4.2 4.2 0 01-.5 8.5z" />
  </Svg>
);
export const IconCloudUp = (p: P) => (
  <Svg {...p}>
    <path d="M7 18a4 4 0 01-.6-7.96A6 6 0 0118 9.5a4.2 4.2 0 01.6 8.3" />
    <path d="M12 20v-8M9 14.5l3-3 3 3" />
  </Svg>
);
export const IconDownload = (p: P) => (
  <Svg {...p}>
    <path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14" />
  </Svg>
);
export const IconShare = (p: P) => (
  <Svg {...p}>
    <path d="M12 15V4M8 7.5L12 3.5l4 4M6 11H5v9h14v-9h-1" />
  </Svg>
);
export const IconPeople = (p: P) => (
  <Svg {...p}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M2.8 19.5c.5-3.4 3-5.3 6.2-5.3s5.700 1.900 6.200 5.300" />
    <path d="M16 5.200a3.200 3.200 0 010 5.800M18.500 14.800c1.600.800 2.500 2.300 2.800 4.700" />
  </Svg>
);
export const IconList = (p: P) => (
  <Svg {...p}>
    <path d="M4 6h16M4 12h16M4 18h10" />
  </Svg>
);
export const IconPlus = (p: P) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="M5 12.500l4.500 4.500L19 7.500" />
  </Svg>
);
export const IconMore = (p: P) => (
  <Svg {...p}>
    <circle cx="5" cy="12" r="1.4" fill="currentColor" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    <circle cx="19" cy="12" r="1.4" fill="currentColor" />
  </Svg>
);
export const IconCompare = (p: P) => (
  <Svg {...p}>
    <rect x="4" y="3.500" width="16" height="7" rx="1" />
    <rect x="4" y="13.500" width="16" height="7" rx="1" />
  </Svg>
);
export const IconDevice = (p: P) => (
  <Svg {...p}>
    <rect x="7" y="3" width="10" height="18" rx="2" />
    <path d="M11 17.500h2" />
  </Svg>
);
export const IconSound = (p: P) => (
  <Svg {...p}>
    <path d="M4 10v4h3l4 3.500v-11L7 10zM15 9a4 4 0 010 6M17.500 6.500a7.500 7.500 0 010 11" />
  </Svg>
);
export const IconMute = (p: P) => (
  <Svg {...p}>
    <path d="M4 10v4h3l4 3.500v-11L7 10zM15.500 9.500l5 5M20.500 9.500l-5 5" />
  </Svg>
);
