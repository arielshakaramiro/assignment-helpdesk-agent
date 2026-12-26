"use client";

import { motion, useReducedMotion } from "motion/react";
import type { Copy } from "@/lib/i18n";
import type { ChatResult, Step } from "@/lib/types";

const find = <K extends Step["step"]>(result: ChatResult | undefined, step: K) =>
  result?.trace.find((s): s is Extract<Step, { step: K }> => s.step === step);

const wires = [
  "M200 62 V86", "M200 140 C200 165 98 155 98 182", "M200 140 C200 165 302 155 302 182",
  "M98 236 C98 265 200 250 200 278", "M302 236 C302 265 200 250 200 278",
];

function Node({ x, y, label, detail, extra, on, off, pulse, delay }: {
  x: number; y: number; label: string; detail?: string | false; extra?: string | false;
  on: boolean; off?: boolean; pulse?: boolean; delay: number;
}) {
  return (
    <motion.g className="node" data-on={on} data-pulse={pulse}
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: off ? 0.4 : 1, y: 0 }} transition={{ delay: on ? delay : 0, duration: 0.35 }}>
      <rect x={x - 86} y={y} width={172} height={54} rx={16} />
      <text x={x} y={detail ? y + 23 : y + 32}>{label}</text>
      {detail && <text x={x} y={y + 40} className="detail">{detail}</text>}
      {extra && <text x={x} y={y + 68} className="detail">{extra}</text>}
    </motion.g>
  );
}

export default function SignalPath({ t, result, busy }: { t: Copy; result?: ChatResult; busy: boolean }) {
  const still = useReducedMotion();
  const router = find(result, "router");
  const retrieval = find(result, "retrieval");
  const generation = find(result, "generation");
  const tool = find(result, "tool");
  const route = router?.intent === "faq" ? "rag" : router?.intent === "ticket_status" ? "tool" : "none";
  const live = route === "rag" ? [wires[0], wires[1], wires[3]] : route === "tool" ? [wires[0], wires[2], wires[4]] : [wires[0]];
  const top = Math.max(...(retrieval?.sources.map((s) => s.score) ?? [0]), retrieval?.threshold ?? 0, 0.5);

  return (
    <aside className="path" data-route={result ? route : "idle"} data-busy={busy}>
      <h2>{t.path}</h2>
      <svg className="graph" viewBox="0 0 400 356" role="img"
        aria-label={result ? `${t.path}: ${route === "rag" ? t.retrieval : route === "tool" ? t.tool : t.router}, ${t.status[result.status]}` : t.pathIdle}>
        {wires.map((d) => <path key={d} d={d} className="wire" />)}
        {result && live.map((d, i) => (
          <motion.path key={d} d={d} className="wire on" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ delay: i * 0.22, duration: 0.3, ease: "easeInOut" }} />
        ))}
        {result && !still && route !== "none" && (
          <circle r="5" className="packet">
            <animateMotion dur="2.2s" repeatCount="indefinite" begin="indefinite" path={live.join(" ")} ref={(el) => { (el as SVGAnimationElement | null)?.beginElement(); }} />
          </circle>
        )}
        <Node x={200} y={8} label={t.query} on={!!result} delay={0} />
        <Node x={200} y={86} label={t.router} on={!!result} delay={0.2} pulse={busy}
          detail={router && (router.method === "llm" ? t.byLlm : t.byRules)} />
        <Node x={98} y={182} label={t.retrieval} on={route === "rag"} off={route === "tool"} delay={0.45}
          detail={retrieval && `${retrieval.method === "faiss" ? "FAISS" : "TF-IDF"}, ${retrieval.ms} ms`} />
        <Node x={302} y={182} label={t.tool} on={route === "tool"} off={route === "rag"} delay={0.45}
          detail={tool && `${tool.args.ticket_id ?? "?"}, ${tool.ms} ms`} />
        <Node x={200} y={278} label={t.answer} on={!!result} delay={0.7} detail={result && t.status[result.status]}
          extra={generation && `${generation.provider}: ${generation.model.split("/").pop()}`} />
      </svg>

      {!result && <p className="hint">{t.pathIdle}</p>}

      {retrieval && (
        <section>
          <h3>{t.sources}</h3>
          <ul className="sources">
            {retrieval.sources.map((source) => (
              <li key={source.faq_id}>
                <span>{source.question}</span>
                <span className="meter" title={t.score}>
                  <motion.i initial={{ width: 0 }} animate={{ width: `${(source.score / top) * 100}%` }} transition={{ delay: 0.5, duration: 0.6 }} />
                  {retrieval.threshold !== undefined && <b style={{ left: `${(retrieval.threshold / top) * 100}%` }} />}
                </span>
                <code>{source.score.toFixed(2)}</code>
              </li>
            ))}
          </ul>
          {retrieval.threshold !== undefined && <p className="hint">{t.cutoff}</p>}
        </section>
      )}

      {tool && (
        <section>
          <h3>{t.record}</h3>
          {tool.result ? (
            <dl className="record">
              {Object.entries(tool.result).map(([key, value]) => (
                <div key={key}><dt>{key}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          ) : <p className="hint">{t.noRecord}</p>}
        </section>
      )}

      {result && (
        <details>
          <summary>{t.raw}</summary>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </details>
      )}
    </aside>
  );
}
