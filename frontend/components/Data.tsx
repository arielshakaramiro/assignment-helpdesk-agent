"use client";

import { useState } from "react";
import type { Copy } from "@/lib/i18n";
import type { EvalResults, Faq, Ticket } from "@/lib/types";

const tone: Record<string, string> = { Selesai: "done", Diproses: "doing", "Menunggu Persetujuan": "waiting" };

export function Tickets({ t, tickets, onPick }: { t: Copy; tickets: Ticket[]; onPick: (id: string) => void }) {
  return (
    <section id="tickets">
      <h2>{t.ticketsTitle}</h2>
      <p className="lead">{t.ticketsLead}</p>
      <div className="scroll">
        <table>
          <thead><tr>{t.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.ticket_id}>
                <td><button type="button" onClick={() => onPick(ticket.ticket_id)}>{ticket.ticket_id}</button></td>
                <td>{ticket.subject}</td>
                <td>{ticket.category}</td>
                <td><span className="state" data-tone={tone[ticket.status]}>{ticket.status}</span></td>
                <td>{ticket.last_update}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function KnowledgeBase({ t, faqs }: { t: Copy; faqs: Faq[] }) {
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(faqs.map((f) => f.category))];
  const shown = faqs.filter((f) =>
    (!category || f.category === category) &&
    `${f.question} ${f.answer}`.toLowerCase().includes(term.toLowerCase()));
  return (
    <section id="kb">
      <h2>{t.kbTitle}</h2>
      <p className="lead">{t.kbLead}</p>
      <div className="filters">
        <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t.search} aria-label={t.search} />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t.all}>
          <option value="">{t.all}</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="faqs">
        {shown.map((f) => (
          <details key={f.faq_id}><summary>{f.question}</summary><p>{f.answer}</p></details>
        ))}
        {faqs.length > 0 && shown.length === 0 && <p className="hint">{t.noMatch}</p>}
      </div>
    </section>
  );
}

export function Evaluation({ t, results }: { t: Copy; results: EvalResults }) {
  const { routing, retrieval } = results;
  const metrics: [string, number, number][] = [
    [t.mRouting, routing.correct, routing.total],
    [t.mHit1, retrieval.hit_at_1, retrieval.in_scope],
    [t.mHit3, retrieval.hit_at_3, retrieval.in_scope],
    [t.mRefused, retrieval.refused, retrieval.out_of_scope],
  ];
  return (
    <section id="eval">
      <h2>{t.evalTitle}</h2>
      <p className="lead">{t.evalLead}</p>
      <ul className="metrics">
        {metrics.map(([label, got, total]) => (
          <li key={label}>
            <span>{label}</span>
            <span className="cells" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => <i key={i} data-hit={i < got} />)}
            </span>
            <strong>{got} / {total}</strong>
          </li>
        ))}
      </ul>
      <details>
        <summary>{t.misses}</summary>
        <ul className="misses">
          {[...routing.misses, ...retrieval.misses].map((m) => (
            <li key={m.query}>“{m.query}” ({t.expected} <code>{m.expected}</code>, {t.got} <code>{m.got}</code>)</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
