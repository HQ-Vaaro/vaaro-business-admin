import { createClient } from "@supabase/supabase-js";
import { localEnv } from "./harness";

// Users from an earlier run that failed before its cleanup would hit "at most 2 super admins" (rule: AUTH-09).
export default async function globalSetup() {
  if (!process.env.E2E_STACK) return;
  const { url, service } = localEnv();
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data?.users ?? []) if (u.email?.startsWith("e2e-") && u.email.endsWith("@example.test")) await admin.auth.admin.deleteUser(u.id);
}
