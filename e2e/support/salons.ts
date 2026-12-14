// Seeds salons on the LOCAL stack for the queue specs (service role, local only; localEnv refuses any other host).
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { localEnv } from "./harness";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

export function service() {
  const { url, service, anon } = localEnv();
  return { db: createClient(url, service, { auth: { persistSession: false } }), anon: createClient(url, anon, { auth: { persistSession: false } }), url };
}

export type SeededSalon = { id: string; slug: string; name: string; proofId: string; ownerPhone: string };

/** One salon with an owner, a service, a GST proof file and a cover photo. `hoursAgo` sets how long it has waited. */
export async function seedSalon(o: { name: string; hoursAgo?: number; status?: "pending" | "live"; type?: "barber" | "parlour" | "unisex" }): Promise<SeededSalon> {
  const { db } = service();
  const id = randomUUID();
  const slug = `e2e-${id.slice(0, 8)}`;
  const phone = `+9190000${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`;
  const owner = await db.auth.admin.createUser({ phone: phone.slice(1), phone_confirm: true });
  if (owner.error) throw owner.error;
  const ownerId = owner.data.user.id;
  const ok = <T extends { error: unknown }>(r: T) => { if (r.error) throw r.error; return r; };
  ok(await db.from("profiles").upsert({ id: ownerId, full_name: `${o.name} Owner`, phone }));
  ok(await db.from("salons").insert({
    id, slug, name: o.name, type: o.type ?? "barber", area: "Kalawad Road", status: o.status ?? "pending", whatsapp: phone,
    submitted_at: new Date(Date.now() - (o.hoursAgo ?? 3) * 3_600_000).toISOString(),
  }));
  ok(await db.from("salon_staff").insert({ salon_id: id, user_id: ownerId, role: "owner", can_accept: true }));
  ok(await db.from("services").insert({ salon_id: id, name: "Haircut", duration_min: 30, price_paise: 15000 }));
  const proofId = randomUUID();
  const path = `${id}/proof/gst/${proofId}.png`;
  ok(await db.storage.from("salon-private").upload(path, PNG, { contentType: "image/png" }));
  ok(await db.from("media_assets").insert({ id: proofId, owner_type: "salon", owner_id: id, kind: "proof", proof_type: "gst", bucket: "salon-private", path, mime: "image/png", bytes: PNG.length }));
  return { id, slug, name: o.name, proofId, ownerPhone: phone };
}

export async function removeSalon(s: SeededSalon) {
  const { db } = service();
  await db.storage.from("salon-private").remove([`${s.id}/proof/gst/${s.proofId}.png`]);
  await db.from("salons").delete().eq("id", s.id); // staff, services, media and outbox rows cascade or stay harmlessly
}
