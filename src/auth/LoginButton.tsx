"use client";
import { browserClient } from "../supabase/browser";
import { ADMIN_EMAIL_DOMAIN } from "../supabase/config";
import { shell } from "../strings/shell";

export function LoginButton() {
  return (
    <button
      onClick={() =>
        browserClient().auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
            queryParams: ADMIN_EMAIL_DOMAIN ? { hd: ADMIN_EMAIL_DOMAIN } : undefined, // hint only; the sign-up hook is the control
          },
        })
      }
    >
      {shell.login.google}
    </button>
  );
}
