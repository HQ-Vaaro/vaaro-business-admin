import { shell } from "../../src/strings/shell";

// Counts arrive with Task 7 (queue) and Task 19 (privacy requests).
export default function Home() {
  return (
    <>
      <h1>{shell.home.title}</h1>
      <div className="cards">
        <section className="card" aria-label={shell.home.waiting}>
          <strong>–</strong>
          {shell.home.waiting} · {shell.home.soon}
        </section>
        <section className="card" aria-label={shell.home.privacy}>
          <strong>–</strong>
          {shell.home.privacy} · {shell.home.soon}
        </section>
      </div>
    </>
  );
}
