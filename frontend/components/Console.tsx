"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { Copy } from "@/lib/i18n";
import type { ChatResult } from "@/lib/types";
import SignalPath from "./SignalPath";

type Turn = { query: string; result?: ChatResult; error?: string };

export default function Console({ t, request }: { t: Copy; request: { text: string; n: number } | null }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [selected, setSelected] = useState(-1);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const count = useRef(0);
  const log = useRef<HTMLDivElement>(null);

  async function ask(query: string) {
    if (busyRef.current || !query.trim()) return;
    busyRef.current = true;
    setBusy(true);
    setInput("");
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
  }

  useEffect(() => {
    if (request) ask(request.text);
    // ask hanya dipicu oleh permintaan baru dari luar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns]);

  function submit(event: FormEvent) {
    event.preventDefault();
    ask(input);
  }

  const current = turns[selected];

  return (
    <div className="console">
      <div className="chat">
        <div className="log" ref={log} aria-live="polite">
          {turns.length === 0 && <p className="empty">{t.empty}</p>}
          {turns.map((turn, i) => (
            <div className="turn" key={i}>
              <p className="bubble user">{turn.query}</p>
              {turn.result ? (
                <button type="button" className="bubble bot" data-intent={turn.result.intent}
                  aria-pressed={i === selected} onClick={() => setSelected(i)}>
                  <span>{turn.result.answer}</span>
                  <small>{t.status[turn.result.status]}, {turn.result.ms < 1 ? "<1" : Math.round(turn.result.ms)} ms</small>
                  {turn.result.mode === "fallback" && <small>{t.fallbackNote}</small>}
                </button>
              ) : turn.error ? (
                <p className="bubble bot failed">{turn.error === "limited" ? t.limited : t.failed}</p>
              ) : (
                <p className="bubble bot pending">{t.sending}</p>
              )}
            </div>
          ))}
        </div>
        <div className="examples">
          {t.examples.map((example) => (
            <button type="button" key={example} disabled={busy} onClick={() => ask(example)}>{example}</button>
          ))}
        </div>
        <form onSubmit={submit}>
          <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500}
            placeholder={t.placeholder} aria-label={t.placeholder} />
          <button type="submit" disabled={busy || !input.trim()}>{busy ? t.sending : t.send}</button>
        </form>
      </div>
      <SignalPath t={t} result={current?.result} busy={busy && !current?.result} key={selected} />
    </div>
  );
}
