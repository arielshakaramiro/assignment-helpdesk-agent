"use client";

import { useEffect, useState } from "react";
import { dict, Lang } from "@/lib/i18n";
import type { EvalResults, Faq, Ticket } from "@/lib/types";
import Console from "./Console";
import { Evaluation, KnowledgeBase, Tickets } from "./Data";

const REPO = "https://github.com/arielshakaramiro/assignment-helpdesk-agent";

async function load<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(path);
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [llm, setLlm] = useState<boolean | null | undefined>(undefined);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [evaluation, setEvaluation] = useState<EvalResults | null>(null);
  const [request, setRequest] = useState<{ text: string; n: number } | null>(null);
  const t = dict[lang];

  useEffect(() => {
    try {
      if (localStorage.getItem("lang") === "id") setLang("id");
    } catch {}
    load<{ llm: boolean }>("/api/health").then((h) => setLlm(h ? h.llm : null));
    load<Ticket[]>("/api/tickets").then((d) => d && setTickets(d));
    load<Faq[]>("/api/kb").then((d) => d && setFaqs(d));
    load<EvalResults>("/api/eval").then(setEvaluation);
  }, []);

  function choose(next: Lang) {
    setLang(next);
    document.documentElement.lang = next;
    try { localStorage.setItem("lang", next); } catch {}
  }

  function pick(id: string) {
    setRequest((r) => ({ text: `Apa status tiket ${id}?`, n: (r?.n ?? 0) + 1 }));
    document.getElementById("console")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <header>
        <a className="brand" href="#console">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M2 12h7l4-7h9" fill="none" stroke="var(--rag)" strokeWidth="2.4" />
            <path d="M9 12l4 7h9" fill="none" stroke="var(--tool)" strokeWidth="2.4" />
          </svg>
          Helpdesk Agent
        </a>
        <nav>
          <a href="#console">{t.nav.console}</a>
          <a href="#tickets">{t.nav.tickets}</a>
          <a href="#kb">{t.nav.kb}</a>
          {evaluation && <a href="#eval">{t.nav.eval}</a>}
          <a href={REPO} target="_blank" rel="noreferrer">{t.nav.code}</a>
        </nav>
        <div className="lang" role="group" aria-label="Language">
          {(["en", "id"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => choose(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
      </header>
      <main>
        <section id="console">
          <div className="intro">
            <h1>{t.title}</h1>
            <div>
              <p className="lead">{t.lead}</p>
              {llm !== undefined && (
                <p className="mode" data-state={llm === null ? "down" : llm ? "llm" : "offline"}>
                  {llm === null ? t.modeDown : llm ? t.modeGemini : t.modeOffline}
                </p>
              )}
            </div>
          </div>
          <Console t={t} request={request} />
        </section>
        <Tickets t={t} tickets={tickets} onPick={pick} />
        <KnowledgeBase t={t} faqs={faqs} />
        {evaluation && <Evaluation t={t} results={evaluation} />}
      </main>
      <footer>{t.footer}</footer>
    </>
  );
}
