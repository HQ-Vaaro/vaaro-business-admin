// Admin UI is English only (plan default, Question 4). One strings file per task.
export const shell = {
  brand: "Vaaro Admin",
  nav: { review: "Approval queue", salons: "Salons", customers: "Customers", audit: "Audit log", privacy: "Privacy requests" },
  roles: { super_admin: "Super admin", ops: "Operations", support: "Support", finance: "Finance" } as Record<string, string>,
  login: {
    title: "Admin sign in",
    google: "Sign in with Google",
    help: "Use your Encircle Google account. You will be asked for a code from your authenticator app next.",
    expired: "Your session ended. Please sign in again.",
    refused: "This account cannot sign in.",
  },
  mfa: {
    verifyTitle: "Enter your code",
    enrolTitle: "Set up your authenticator app",
    enrolHelp: "Scan this code with an authenticator app (Google Authenticator, Authy, 1Password), then enter the 6-digit code it shows.",
    secretLabel: "Or type this key into the app:",
    qrAlt: "QR code to add Vaaro Admin to your authenticator app",
    codeLabel: "6-digit code",
    submit: "Verify",
    wrong: "That code did not match. Check the app and try again.",
    failed: "Something went wrong. Please try again.",
    loading: "Loading…",
  },
  bar: {
    mfaFresh: (n: number) => `Second factor valid for ${n} minute${n === 1 ? "" : "s"}`,
    mfaStale: "Second factor needed for sensitive actions",
    signOut: "Sign out",
  },
  noAccess: { title: "No access", body: "Your account does not have access to this page.", home: "Back to home" },
  home: { title: "Home", waiting: "Salons waiting for review", privacy: "Open privacy requests", soon: "Available soon" },
  salons: { title: "Salons", soon: "Salon search arrives in a later step." },
  stepUp: { title: "Confirm it is you", body: "Enter a code from your authenticator app to continue.", cancel: "Cancel" },
};
