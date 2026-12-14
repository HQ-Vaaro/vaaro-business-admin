import { createClient } from "@supabase/supabase-js";
import { localEnv, purgeUser } from "./harness";

// Users from an earlier run that failed before its cleanup would hit "at most 2 super admins" (rule: AUTH-09).
export default async function globalSetup() {
  if (!process.env.E2E_STACK) return;
  const { url, service } = localEnv();
  const admin = createClient(url, service, { auth: { persistSession: false } });
  // Privacy requests seeded by earlier runs sort first (oldest first, paged) and push new rows off page one; theirs are the ones with no person left.
  await admin.from("dpdp_requests").delete().eq("details", "Please help").is("user_id", null);
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data?.users ?? []) if (u.email?.startsWith("e2e-") && u.email.endsWith("@example.test")) await purgeUser(admin, u.id);
}
