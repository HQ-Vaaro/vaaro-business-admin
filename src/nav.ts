import { hasAny } from "./auth/gate";
import { admins } from "./strings/admins";
import { bookings } from "./strings/bookings";
import { ops } from "./strings/ops";
import { ratings } from "./strings/ratings";
import { shell } from "./strings/shell";

export type NavItem = { href: string; label: string; anyOf: string[]; group: string; icon: string };

/** Pages every admin role may read: each role holds at least one of these capabilities (migration …53). */
const ANY_ADMIN = ["admin_manage", "city_manage", "booking_timeline", "shadow_fee_analytics"];

// Icon paths (24x24, stroke) from the approved design.
const I = {
  dash: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  rep: "M3 3v18h18 M8 17v-5 M13 17V7 M18 17v-8",
  inbox: "M22 12h-6l-2 3h-4l-2-3H2 M5.5 5.5 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.5A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.5z",
  star: "M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  shop: "M3 9l1.5-5h15L21 9 M3 9v11h18V9 M9 20v-5h6v5",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  cal: "M7 3v4 M17 3v4 M3 9h18 M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
  layers: "M12 3l9 5-9 5-9-5z M3 13l9 5 9-5",
  pin: "M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12z M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  sliders: "M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 4v6 M8 14v6",
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
  flag: "M5 21V4 M5 4h12l-2 4 2 4H5",
  coin: "M12 3v18 M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H6",
  team: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8",
  doc: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z M14 3v5h5 M9 13h6 M9 17h6",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7 M12 17h.01",
};

/** The single nav list, in design order (group by group). Empty anyOf means "any admin". */
export const NAV: NavItem[] = [
  { group: "Overview", href: "/", label: "Dashboard", anyOf: [], icon: I.dash },
  { group: "Overview", href: "/reports", label: "Reports", anyOf: ANY_ADMIN, icon: I.rep },
  { group: "Review and trust", href: "/queue", label: shell.nav.review, anyOf: ["salon_review"], icon: I.inbox },
  { group: "Review and trust", href: "/ratings", label: ratings.nav, anyOf: ["rating_moderation"], icon: I.star },
  { group: "Review and trust", href: "/privacy", label: shell.nav.privacy, anyOf: ["privacy_requests"], icon: I.shield },
  { group: "Directory", href: "/salons", label: shell.nav.salons, anyOf: ["salon_search", "salon_review"], icon: I.shop },
  { group: "Directory", href: "/customers", label: shell.nav.customers, anyOf: ["customer_lookup"], icon: I.user },
  { group: "Directory", href: "/bookings", label: bookings.nav, anyOf: ["booking_timeline"], icon: I.cal },
  { group: "Setup", href: "/catalogue", label: "Services catalogue", anyOf: ANY_ADMIN, icon: I.layers },
  { group: "Setup", href: "/cities", label: ops.nav.cities, anyOf: ANY_ADMIN, icon: I.pin },
  // Settings: every admin role may look (read-only rows). shortcut: no settings_view capability row exists, add one with the next migration.
  { group: "Setup", href: "/settings", label: "Rules and messages", anyOf: [], icon: I.sliders },
  { group: "Setup", href: "/templates", label: ops.nav.templates, anyOf: ANY_ADMIN, icon: I.chat },
  { group: "Setup", href: "/flags", label: ops.nav.flags, anyOf: ANY_ADMIN, icon: I.flag },
  // rule: FE-01 preview only; finance and super admin hold shadow_fee_analytics
  { group: "Business", href: "/revenue", label: "Fees and revenue", anyOf: ["shadow_fee_analytics"], icon: I.coin },
  { group: "Admin", href: "/admins", label: admins.nav, anyOf: ["admin_manage"], icon: I.team }, // rule: TE-19 super admin only
  { group: "Admin", href: "/audit", label: shell.nav.audit, anyOf: ["audit_view"], icon: I.doc },
  { group: "Admin", href: "/questions", label: "Open questions", anyOf: [], icon: I.help },
];

export const visibleNav = (caps: string[]) => NAV.filter((n) => n.anyOf.length === 0 || hasAny(caps, n.anyOf));
