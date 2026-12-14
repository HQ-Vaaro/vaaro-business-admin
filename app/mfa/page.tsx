import { redirect } from "next/navigation";
import { serverClient } from "../../src/supabase/server";
import { MfaForm } from "../../src/auth/MfaForm";

export default async function Mfa() {
  const sb = await serverClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login");
  if ((await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel === "aal2") redirect("/");
  return (
    <main className="narrow">
      <MfaForm />
    </main>
  );
}
