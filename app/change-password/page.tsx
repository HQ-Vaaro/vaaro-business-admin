import { redirect } from "next/navigation";
import { serverClient } from "../../src/supabase/server";
import { adminMe } from "../../src/admin-client";
import { PasswordForm } from "../../src/auth/PasswordForm";

// Open at aal1 and aal2 (admin_password_changed works at aal1, TE-19): a temporary password is changed before or after the authenticator step.
export default async function ChangePassword() {
  const sb = await serverClient();
  if (!(await sb.auth.getUser()).data.user) redirect("/login");
  const aal2 = (await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel === "aal2";
  // At aal1 admin_me is refused, so the form is shown as a forced change only when the database says so.
  const forced = aal2 ? await adminMe(sb).then((m) => m.must_change_password, () => false) : false;
  return (
    <main className="narrow">
      <PasswordForm forced={forced} />
    </main>
  );
}
