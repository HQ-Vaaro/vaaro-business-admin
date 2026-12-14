import { LoginButton } from "../../src/auth/LoginButton";
import { shell } from "../../src/strings/shell";

export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string; error?: string }> }) {
  const q = await searchParams;
  return (
    <main className="narrow">
      <h1>{shell.login.title}</h1>
      {q.expired && <p role="status">{shell.login.expired}</p>}
      {q.error && <p role="alert" className="err">{shell.login.refused}</p>}
      <p>{shell.login.help}</p>
      <LoginButton />
    </main>
  );
}
