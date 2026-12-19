import { hasAny } from "./auth/gate";
import { admins } from "./strings/admins";
import { bookings } from "./strings/bookings";
import { ops } from "./strings/ops";
import { ratings } from "./strings/ratings";
import { shell } from "./strings/shell";
import type { IconName } from "./ui/icons";

export type NavItem = { href: string; label: string; anyOf: string[]; group: string; icon: IconName };

/** Pages every admin role may read: each role holds at least one of these capabilities (migration …53). */
const ANY_ADMIN = ["admin_manage", "city_manage", "booking_timeline", "shadow_fee_analytics"];

/** The single nav list in the approved design's order (TE-21, admin/HANDOFF.md §2). Empty anyOf means "any admin".
 * Rewards (FE-10, post-pilot) and Roles have no page, so they are not listed. Routes the design has no slot for stay, at the end of Platform. */
export const NAV: NavItem[] = [
  { group: "Overview", href: "/", label: "Dashboard", anyOf: [], icon: "grid" },
  { group: "Overview", href: "/reports", label: "Reports", anyOf: ANY_ADMIN, icon: "chart" },
  { group: "Review and trust", href: "/queue", label: shell.nav.review, anyOf: ["salon_review"], icon: "inbox" },
  { group: "Review and trust", href: "/salon-requests", label: "Salon requests", anyOf: ["salon_requests"], icon: "heart" }, // rule: PR-32 super_admin and ops
  { group: "Review and trust", href: "/ratings", label: ratings.nav, anyOf: ["rating_moderation"], icon: "star" },
  { group: "Marketplace", href: "/salons", label: shell.nav.salons, anyOf: ["salon_search", "salon_review"], icon: "building" },
  { group: "Marketplace", href: "/customers", label: shell.nav.customers, anyOf: ["customer_lookup"], icon: "users" },
  { group: "Marketplace", href: "/bookings", label: bookings.nav, anyOf: ["booking_timeline"], icon: "cal" },
  // rule: FE-01 preview only, PR-23 ledger for finance and super admin (shadow_fee_analytics)
  { group: "Marketplace", href: "/revenue", label: "Shadow ledger", anyOf: ["shadow_fee_analytics"], icon: "receipt" },
  { group: "Marketplace", href: "/catalogue", label: "Catalogue", anyOf: ANY_ADMIN, icon: "tag" },
  { group: "Platform", href: "/admins", label: admins.nav, anyOf: ["admin_manage"], icon: "user" }, // rule: TE-19 super admin only
  { group: "Platform", href: "/audit", label: shell.nav.audit, anyOf: ["audit_view"], icon: "history" },
  { group: "Platform", href: "/privacy", label: shell.nav.privacy, anyOf: ["privacy_requests"], icon: "shield" },
  // Settings: every admin role may look (read-only rows). shortcut: no settings_view capability row exists, add one with the next migration.
  { group: "Platform", href: "/settings", label: "Settings", anyOf: [], icon: "gear" },
  { group: "Platform", href: "/cities", label: ops.nav.cities, anyOf: ANY_ADMIN, icon: "pin" },
  { group: "Platform", href: "/templates", label: ops.nav.templates, anyOf: ANY_ADMIN, icon: "wa" },
  { group: "Platform", href: "/flags", label: ops.nav.flags, anyOf: ANY_ADMIN, icon: "flag" },
  { group: "Platform", href: "/questions", label: "Open questions", anyOf: [], icon: "help" },
];

export const visibleNav = (caps: string[]) => NAV.filter((n) => n.anyOf.length === 0 || hasAny(caps, n.anyOf));
