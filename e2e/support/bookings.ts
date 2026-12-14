// Seeds one marketplace booking (optionally rated) on the LOCAL stack. Bookings and their events are append-only and
// reference the salon, so nothing here is deleted afterwards: every name is unique and the local database is disposable.
import { randomUUID } from "node:crypto";
import { service, seedSalon } from "./salons";

const ok = <T extends { error: unknown }>(r: T) => { if (r.error) throw r.error; return r; };

export async function seedBooking(o: { stars?: number; comment?: string; salonId?: string; slug?: string } = {}) {
  const { db } = service();
  const tag = randomUUID().slice(0, 6).replace(/[^a-z]/g, "q");
  const salon = o.salonId ? { id: o.salonId, slug: o.slug ?? "" } : await seedSalon({ name: `Bk ${tag} Salon`, status: "live" });
  const cust = ok(await db.auth.admin.createUser({ email: `c-${randomUUID()}@example.test`, email_confirm: true }));
  const customerId = cust.data.user!.id;
  ok(await db.from("profiles").upsert({ id: customerId, full_name: `Zed${tag} Shah`, phone: `+91${Math.floor(6e9 + Math.random() * 3e9)}` }));
  const svc = ok(await db.from("services").select("id").eq("salon_id", salon.id).limit(1).single());
  const id = randomUUID();
  ok(await db.from("bookings").insert({
    id, salon_id: salon.id, customer_id: customerId, customer_name: `Zed${tag} Shah`, customer_phone: "+919000000001", service_id: svc.data!.id,
    price_paise: 15000, source: "marketplace", entry: "browse", status: "done", slot_start: "2026-12-10T05:00:00Z", slot_end: "2026-12-10T05:30:00Z",
  }));
  let ratingId: string | null = null;
  if (o.stars) {
    const r = ok(await db.from("ratings").insert({ booking_id: id, salon_id: salon.id, customer_id: customerId, stars: o.stars, comment: o.comment ?? `Rating ${tag}` }).select("id").single());
    ratingId = r.data!.id;
  }
  return { id, salon, tag, customerLabel: `Zed${tag} S.`, ratingId };
}

/** The six events of a full visit, one minute apart, oldest first. */
export async function seedSixEvents(bookingId: string) {
  const { db } = service();
  const base = Date.parse("2026-12-09T04:00:00Z");
  const steps: [string | null, string, string, string | null][] = [
    [null, "requested", "app", null], ["requested", "requested", "app", null], ["requested", "accepted", "app", null],
    ["accepted", "arrived", "app", null], ["arrived", "done", "system", "auto_done"], ["done", "done", "admin", "support note"],
  ];
  ok(await db.from("booking_events").insert(steps.map(([from, to, channel, reason], i) => ({
    booking_id: bookingId, from_status: from, to_status: to, channel, reason, actor_id: null, created_at: new Date(base + i * 60_000).toISOString(),
  }))));
}
