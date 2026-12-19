// Icon set of the approved Admin v2 design (system/lib.js P and lib-admin-shell.js X): 24 px grid, 1.75 stroke, round caps. No icon library (TE-06).
const P = {
  grid: "M4 4h6.5v6.5H4zM13.5 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.5 13.500H20V20h-6.500z",
  chart: "M4 20V9M10 20V4M16 20v-7M22 20H2",
  inbox: "M3.5 13l2.5-7.500h12l2.5 7.500v5.500a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1zM3.5 13H9l1 2.500h4l1-2.500h5.5",
  star: "M12 3.500l2.6 5.4 5.9.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.8z",
  building: "M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M15 10h3a1 1 0 0 1 1 1v10M3 21h18M8.5 8h3M8.5 12h3M8.5 16h3",
  users: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.5-3.2 3-4.8 6.5-4.8s6 1.6 6.5 4.8M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c2 .5 3.2 2 3.5 4.6",
  cal: "M5 5.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1zM4 10h16M8 3.5v4M16 3.5v4",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  tag: "M3.5 12.500V4.500a1 1 0 0 1 1-1h8l8 8a1 1 0 0 1 0 1.400l-7.1 7.100a1 1 0 0 1-1.4 0z M8 8h.1",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-3.6 3.5-5.5 7.5-5.5s6.9 1.9 7.5 5.5",
  history: "M4 12a8 8 0 1 0 2.5-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 1.5",
  shield: "M12 3l7.5 2.800V12c0 4.5-3.2 7.5-7.5 9-4.3-1.5-7.5-4.5-7.5-9V5.800z",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.300l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.2-1.300L14 3h-4l-.4 2.400a7 7 0 0 0-2.2 1.300l-2.3-.9-2 3.4 2 1.500a7 7 0 0 0 0 2.600l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.2 1.300L10 21h4l.4-2.400a7 7 0 0 0 2.2-1.300l2.3.9 2-3.4-2-1.500c.1-.4.1-.9.1-1.300z",
  pin: "M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21zM12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z",
  wa: "M4 20l1.4-4.200A8.2 8.2 0 1 1 8.3 18.700zM9 9c0 3 3 6 6 6l1-1.5-2-1-1 .7c-1-.4-1.8-1.2-2.2-2.200l.7-1-1-2z",
  flag: "M5 21V4M5 4h12l-2.5 4 2.5 4H5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.500M12 7.700v.1",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.500a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2-2.5 3.700M12 17.200v.1",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5L16 16",
  bell: "M6 17h12l-1.5-2V10.500a4.5 4.5 0 0 0-9 0V15zM10 20a2 2 0 0 0 4 0",
  logout: "M10 4.500H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9",
  close: "M6 6l12 12M18 6L6 18",
  check: "M4.5 12.5l5 5L19.5 7",
  alert: "M12 4l9 16H3zM12 10v4.500M12 17.200v.1",
  hourglass: "M6 3h12M6 21h12M7 3c0 5 3 6 5 9-2 3-5 4-5 9M17 3c0 5-3 6-5 9 2 3 5 4 5 9",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.800a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.600z",
  repeat: "M4 12V10a3 3 0 0 1 3-3h12M16 4l3 3-3 3M20 12v2a3 3 0 0 1-3 3H5M8 20l-3-3 3-3",
  ban: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.600l12.8 12.8",
  pause: "M8 5v14M16 5v14",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  edit: "M4 20h4L19.5 8.500a2.1 2.1 0 0 0-3-3L5 17zM14.5 7.500l3 3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.5l3.5 2",
  lock: "M6 11h12a1 1 0 0 1 1 1v7.500a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V12a1 1 0 0 1 1-1zM8 11V8a4 4 0 0 1 8 0v3",
  mail: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3.5 7.500L12 13.500l8.5-6",
  arrowR: "M4.5 12h15M13 5.500l6.5 6.5-6.5 6.5",
  arrowL: "M19.5 12h-15M11 5.500L4.5 12l6.5 6.5",
  chevR: "M9 5l7 7-7 7",
  chevL: "M15 5l-7 7 7 7",
  chevD: "M5 9l7 7 7-7",
  chevU: "M5 15l7-7 7 7",
  download: "M12 4v11.500M7.5 11L12 15.5 16.5 11M5 19.500h14",
  filter: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 19.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  plus: "M12 5v14M5 12h14",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  key: "M8 15a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM11.5 12.500L21 12.500M18 12.500v3M15 12.500v2",
  undo: "M8 5L4 9l4 4M4 9h9a6 6 0 0 1 0 12h-3",
  copy: "M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM5 15V5a1 1 0 0 1 1-1h10",
  wifiOff: "M3 3l18 18M8.5 16a5 5 0 0 1 3.5-1.500M2 9.500a14 14 0 0 1 4.3-2.600M10 5.200A14 14 0 0 1 22 9.500M16.2 12.200A9.5 9.5 0 0 1 19 14M12 19.500v.1",
  file: "M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M8.500 13h7M8.500 17h5",
  rotate: "M20 12a8 8 0 1 1-2.500-5.800L20 8.500M20 4v4.500h-4.500",
  zoomIn: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.500 20.500L16 16M11 8v6M8 11h6",
  zoomOut: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.500 20.500L16 16M8 11h6",
  phone: "M5 4h4l1.5 4-2 1.300a11 11 0 0 0 5.2 5.200L15 12.500l4 1.500v4a1.5 1.5 0 0 1-1.5 1.500C10.6 19.5 4.5 13.4 4.5 5.500A1.5 1.5 0 0 1 5 4z",
} as const;
export type IconName = keyof typeof P;

/** Decorative icon (aria-hidden): the text beside it carries the meaning (WCAG 1.4.1). */
// Fill, stroke, caps and the 1.75 width come from the .ic rule in globals.css, so each icon carries only its size and path:
// every page repeats ~30 icons in both its HTML and its payload (TE-06 document budget).
export function Icon({ name, size = 18, sw = 1.75, className }: { name: IconName; size?: number; sw?: number; className?: string }) {
  return (
    <svg className={className ? `ic ${className}` : "ic"} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
      {...(sw !== 1.75 ? { strokeWidth: sw } : {})}>
      <path d={P[name]} />
    </svg>
  );
}

/** Vaaro symbol (ring + V of clock hands) from business/brand/logo-kit. The wordmark is typeset until the wordmark SVG arrives (HANDOFF §7). */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M7.8 8.2L12 16.2l4.2-8" />
    </svg>
  );
}
