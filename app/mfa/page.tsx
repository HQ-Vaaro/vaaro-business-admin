import { redirect } from "next/navigation";
import { serverClient } from "../../src/supabase/server";
import { MfaForm } from "../../src/auth/MfaForm";
import { AccessLayout } from "../../src/auth/Access";
import { safeNext } from "../../src/auth/signin";

/** A-003 / A-004 authenticator code, A-008 locked out; first sign-in enrols the authenticator in the same card. */
export default async function Mfa({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const sb = await serverClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login");
  if ((await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel === "aal2") redirect(next);
  return (
    <AccessLayout>
      <MfaForm next={next} />
    </AccessLayout>
  );
}
