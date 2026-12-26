"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useDesk } from "@/lib/desk";
import { Glow } from "./Glow";
import SignalPath from "./SignalPath";

const spring = { type: "spring", bounce: 0.3, duration: 0.55 } as const;

export default function Console() {
  const { t, llm, turns, selected, setSelected, busy, ask } = useDesk();
  const [input, setInput] = useState("");
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [turns]);

  function send(query: string) {
    setInput("");
    ask(query);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    send(input);
  }

  const current = turns[selected];

  return (
    <Glow className="console-frame" sweep>
      <div className="console" id="console">
        <div className="chat">
          {llm !== undefined && (
            <p className="mode" data-state={llm === null ? "down" : llm ? "llm" : "offline"}>
              {llm === null ? t.modeDown : llm ? t.modeGemini : t.modeOffline}
            </p>
          )}
          <div className="log" ref={log} aria-live="polite">
            {turns.length === 0 && <p className="empty">{t.empty}</p>}
            {turns.map((turn, i) => (
              <div className="turn" key={i}>
                <motion.p className="bubble user" initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring}>
                  {turn.query}
                </motion.p>
                {turn.result ? (
                  <motion.button type="button" className="bubble bot" data-intent={turn.result.intent}
                    aria-pressed={i === selected} onClick={() => setSelected(i)}
                    initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.45 }}>
                    <span>{turn.result.answer}</span>
                    <small>{t.status[turn.result.status]}, {turn.result.ms < 1 ? "<1" : Math.round(turn.result.ms)} ms</small>
                    {turn.result.mode === "fallback" && <small>{t.fallbackNote}</small>}
                  </motion.button>
                ) : turn.error ? (
                  <p className="bubble bot failed">{turn.error === "limited" ? t.limited : t.failed}</p>
                ) : (
                  <p className="bubble bot dots" role="status" aria-label={t.sending}><i /><i /><i /></p>
                )}
              </div>
            ))}
          </div>
          <div className="examples">
            {t.examples.map((example) => (
              <button type="button" key={example} disabled={busy} onClick={() => send(example)}>{example}</button>
            ))}
          </div>
          <form onSubmit={submit}>
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500}
              placeholder={t.placeholder} aria-label={t.placeholder} />
            <button type="submit" className="primary" disabled={busy || !input.trim()}>{busy ? t.sending : t.send}</button>
          </form>
        </div>
        <SignalPath t={t} result={current?.result} busy={busy && !current?.result} key={selected} />
      </div>
    </Glow>
  );
}
