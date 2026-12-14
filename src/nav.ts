import { hasAny } from "./auth/gate";
import { shell } from "./strings/shell";

export type NavItem = { href: string; label: string; anyOf: string[] };

/** The single nav list. Later tasks append one line each, in their own PR. */
export const NAV: NavItem[] = [
  { href: "/queue", label: shell.nav.review, anyOf: ["salon_review"] },
  { href: "/salons", label: shell.nav.salons, anyOf: ["salon_search", "salon_review"] },
  { href: "/customers", label: shell.nav.customers, anyOf: ["customer_lookup"] },
  { href: "/privacy", label: shell.nav.privacy, anyOf: ["privacy_requests"] },
  { href: "/audit", label: shell.nav.audit, anyOf: ["audit_view"] },
];

export const visibleNav = (caps: string[]) => NAV.filter((n) => hasAny(caps, n.anyOf));
