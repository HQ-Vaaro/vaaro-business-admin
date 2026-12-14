import Link from "next/link";
import { redirect } from "next/navigation";
import { serverClient } from "../../src/supabase/server";
import { SignOut } from "../../src/auth/SignOut";
import { shell } from "../../src/strings/shell";

// Reached by aal2 users with no admin role (AUTH-10: a phone login never becomes an admin) and by admins on a page their role cannot use.
export default async function NoAccess() {
  const { data } = await (await serverClient()).auth.getUser();
  if (!data.user) redirect("/login");
  return (
    <main className="narrow">
      <h1>{shell.noAccess.title}</h1>
      <p>{shell.noAccess.body}</p>
      <p><Link href="/">{shell.noAccess.home}</Link></p>
      <SignOut />
    </main>
  );
}
