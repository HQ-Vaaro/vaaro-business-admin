"use client";
import { useState } from "react";
import { setTemplateStatus, TEMPLATE_STATUSES, type TemplateStatus } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { ops } from "../strings/ops";
import { useReasonAction } from "./useReasonAction";

const t = ops.templates;

/** Super admin only (the database refuses anyone else). Pick key, language and status, then give a reason. */
export function TemplateStatusForm({ keys }: { keys: string[] }) {
  const { start, ui } = useReasonAction();
  const [key, setKey] = useState(keys[0] ?? "");
  const [lang, setLang] = useState("gu");
  const [status, setStatus] = useState<TemplateStatus>("approved");

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    start({
      spec: { title: t.dialog.title, body: t.dialog.body(key, t.langs[lang]!, t.statuses[status]!), confirm: t.dialog.confirm, reason: { hint: t.dialog.hint } },
      act: async (reason) => { await setTemplateStatus(browserClient(), key, lang, status, reason); return t.done; }, // rule: BR-06 (all three languages)
    });
  }
  return (
    <section aria-labelledby="tpl-form-h" className="panel">
      <h2 id="tpl-form-h">{t.form.title}</h2>
      <form onSubmit={submit}>
        <label htmlFor="tpl-key">{t.form.key}</label>
        <select id="tpl-key" value={key} onChange={(e) => setKey(e.target.value)}>{keys.map((k) => <option key={k}>{k}</option>)}</select>
        <label htmlFor="tpl-lang">{t.form.language}</label>
        <select id="tpl-lang" value={lang} onChange={(e) => setLang(e.target.value)}>
          {Object.entries(t.langs).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
        <label htmlFor="tpl-status">{t.form.status}</label>
        <select id="tpl-status" value={status} onChange={(e) => setStatus(e.target.value as TemplateStatus)}>
          {TEMPLATE_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
        </select>
        <p><button type="submit">{t.form.submit}</button></p>
      </form>
      {ui}
    </section>
  );
}
