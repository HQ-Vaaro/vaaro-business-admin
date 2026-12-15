import { assumptions, questions } from "../../../src/strings/questions";
import { PageHead } from "../../../src/ui";

export default function Questions() {
  let n = 0;
  return (
    <div className="stack">
      <PageHead title="Open questions for the founders" sub="12 questions · nothing here is decided" />
      <p className="note">You decide, we build. Every question is a business choice, not a technical one.</p>
      {questions.map((g) => (
        <section className="card" key={g.group} aria-labelledby={`q-${g.group}`}>
          <h2 id={`q-${g.group}`}>{g.group}</h2>
          {g.items.map((i) => (
            <div className="q" key={i.q}><span className="chip mute nd" style={{ alignSelf: "flex-start" }}>{++n}</span><div><div className="strong">{i.q}</div><div className="muted">{i.body}</div></div></div>
          ))}
        </section>
      ))}
      <section className="card"><h2>Assumptions we made in this design</h2><ul className="bullets">{assumptions.map((a) => <li key={a}>{a}</li>)}</ul></section>
    </div>
  );
}
