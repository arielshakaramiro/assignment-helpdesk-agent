"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Copy, dict, Lang } from "./i18n";
import type { ChatResult, EvalResults, Faq, Ticket } from "./types";

export type Turn = { query: string; result?: ChatResult; error?: "limited" | "failed" };

type Desk = {
  t: Copy; lang: Lang; setLang: (lang: Lang) => void;
  llm: boolean | null | undefined;
  tickets: Ticket[]; faqs: Faq[]; evaluation: EvalResults | null;
  turns: Turn[]; selected: number; setSelected: (i: number) => void;
  busy: boolean; ask: (query: string) => void;
};

const Context = createContext<Desk | null>(null);
export const useDesk = () => useContext(Context)!;

async function load<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(path);
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

// Riwayat percakapan disimpan di sini agar tetap ada saat pindah halaman.
export function DeskProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [llm, setLlm] = useState<boolean | null | undefined>(undefined);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [evaluation, setEvaluation] = useState<EvalResults | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [selected, setSelected] = useState(-1);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const count = useRef(0);

  useEffect(() => {
    try {
      if (localStorage.getItem("lang") === "id") setLangState("id");
    } catch {}
    load<{ llm: boolean }>("/api/health").then((h) => setLlm(h ? h.llm : null));
    load<Ticket[]>("/api/tickets").then((d) => d && setTickets(d));
    load<Faq[]>("/api/kb").then((d) => d && setFaqs(d));
    load<EvalResults>("/api/eval").then(setEvaluation);
  }, []);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try { localStorage.setItem("lang", next); } catch {}
  }, []);

  const ask = useCallback(async (query: string) => {
    if (busyRef.current || !query.trim()) return;
    busyRef.current = true;
    setBusy(true);
    const index = count.current++;
    setTurns((all) => [...all, { query }]);
    setSelected(index);
    let patch: Partial<Turn>;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      if (!response.ok) throw new Error(String(response.status));
      patch = { result: await response.json() };
    } catch (error) {
      patch = { error: (error as Error).message === "429" ? "limited" : "failed" };
    }
    setTurns((all) => all.map((turn, i) => (i === index ? { ...turn, ...patch } : turn)));
    busyRef.current = false;
    setBusy(false);
  }, []);

  return (
    <Context.Provider value={{ t: dict[lang], lang, setLang, llm, tickets, faqs, evaluation, turns, selected, setSelected, busy, ask }}>
      {children}
    </Context.Provider>
  );
}
