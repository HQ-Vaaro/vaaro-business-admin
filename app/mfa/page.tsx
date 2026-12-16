import { redirect } from "next/navigation";
import { serverClient } from "../../src/supabase/server";
import { MfaForm } from "../../src/auth/MfaForm";
import { AccessLayout } from "../../src/auth/Access";
import { safeNext } from "../../src/auth/signin";
import { mfaLockStatus } from "../../src/admin-client";

/** A-003 / A-004 authenticator code, A-008 locked out; first sign-in enrols the authenticator in the same card. */
export default async function Mfa({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const sb = await serverClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login");
  if ((await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel === "aal2") redirect(next);
  // rule: PR-30 a locked account goes straight to A-008; if the check fails the code step still works and the database still refuses.
  const lock = await mfaLockStatus(sb).catch(() => null);
  return (
    <AccessLayout>
      <MfaForm next={next} lockedUntil={lock?.locked ? lock.locked_until : undefined} />
    </AccessLayout>
  );
}
