import { hasAny } from "./auth/gate";
import { admins } from "./strings/admins";
import { bookings } from "./strings/bookings";
import { ops } from "./strings/ops";
import { ratings } from "./strings/ratings";
import { settings } from "./strings/settings";
import { shell } from "./strings/shell";

export type NavItem = { href: string; label: string; anyOf: string[] };

/** Pages every admin role may read: each role holds at least one of these capabilities (migration …53). */
const ANY_ADMIN = ["admin_manage", "city_manage", "booking_timeline", "shadow_fee_analytics"];

/** The single nav list. Later tasks append one line each, in their own PR. */
export const NAV: NavItem[] = [
  { href: "/queue", label: shell.nav.review, anyOf: ["salon_review"] },
  { href: "/salons", label: shell.nav.salons, anyOf: ["salon_search", "salon_review"] },
  { href: "/customers", label: shell.nav.customers, anyOf: ["customer_lookup"] },
  { href: "/privacy", label: shell.nav.privacy, anyOf: ["privacy_requests"] },
  { href: "/bookings", label: bookings.nav, anyOf: ["booking_timeline"] },
  { href: "/ratings", label: ratings.nav, anyOf: ["rating_moderation"] },
  { href: "/admins", label: admins.nav, anyOf: ["admin_manage"] }, // rule: TE-19 super admin only
  { href: "/audit", label: shell.nav.audit, anyOf: ["audit_view"] },
  // Settings: every admin role may look (read-only rows); an empty list means "any admin". shortcut: no settings_view capability row exists, add one with the next migration.
  { href: "/settings", label: settings.nav, anyOf: [] },
  { href: "/templates", label: ops.nav.templates, anyOf: ANY_ADMIN },
  { href: "/cities", label: ops.nav.cities, anyOf: ANY_ADMIN },
  { href: "/flags", label: ops.nav.flags, anyOf: ANY_ADMIN },
];

export const visibleNav = (caps: string[]) => NAV.filter((n) => n.anyOf.length === 0 || hasAny(caps, n.anyOf));
