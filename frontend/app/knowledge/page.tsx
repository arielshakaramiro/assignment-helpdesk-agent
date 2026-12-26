"use client";

import { useState } from "react";
import Title from "@/components/Title";
import { useDesk } from "@/lib/desk";

export default function Knowledge() {
  const { t, faqs } = useDesk();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(faqs.map((f) => f.category))];
  const shown = faqs.filter((f) =>
    (!category || f.category === category) &&
    `${f.question} ${f.answer}`.toLowerCase().includes(term.toLowerCase()));
  return (
    <>
      <Title text={t.kbTitle} />
      <p className="lede">{t.kbLead}</p>
      <input className="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t.search} aria-label={t.search} />
      <div className="tabs">
        {["", ...categories].map((c) => (
          <button type="button" key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>{c || t.all}</button>
        ))}
      </div>
      <div className="faqs">
        {shown.map((f) => (
          <details key={f.faq_id}><summary>{f.question}</summary><p>{f.answer}</p></details>
        ))}
      </div>
      {faqs.length > 0 && shown.length === 0 && <p className="hint">{t.noMatch}</p>}
    </>
  );
}
