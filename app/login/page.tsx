import Link from "next/link";
import { LoginForm } from "../../src/auth/LoginForm";
import { AccessLayout } from "../../src/auth/Access";
import { AccessIcon, CardHead, Steps } from "../../src/auth/AccessParts";
import { safeNext } from "../../src/auth/signin";
import { shell } from "../../src/strings/shell";

/** A-001 / A-002 sign in; A-009 when the session ended (the proxy adds ?expired=1 and the page to return to). */
export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string; error?: string; next?: string; again?: string }> }) {
  const q = await searchParams;
  const next = safeNext(q.next);
  if (q.expired && !q.again) {
    const again = `/login?again=1${next !== "/" ? `&next=${encodeURIComponent(next)}` : ""}`;
    return (
      <AccessLayout>
        <section className="acard">
          <CardHead icon="clock" title={shell.login.expiredTitle} sub={shell.login.expiredBody} />
          <Link href={again} className="btn p full">{shell.login.expiredAgain}<AccessIcon name="arrow" size={16} sw={1.75} /></Link>
          <p className="fine" style={{ fontSize: 13 }}>{shell.login.expiredNote}</p>
        </section>
      </AccessLayout>
    );
  }
  return (
    <AccessLayout>
      <section className="acard">
        <CardHead title={shell.login.title} sub={shell.login.sub} />
        <Steps at={1} />
        <LoginForm next={next} refused={!!q.error} />
      </section>
    </AccessLayout>
  );
}
