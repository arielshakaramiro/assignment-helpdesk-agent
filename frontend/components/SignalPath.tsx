import type { Copy } from "@/lib/i18n";
import type { ChatResult, Step } from "@/lib/types";

const find = <K extends Step["step"]>(result: ChatResult | undefined, step: K) =>
  result?.trace.find((s): s is Extract<Step, { step: K }> => s.step === step);

export default function SignalPath({ t, result, busy }: { t: Copy; result?: ChatResult; busy: boolean }) {
  const router = find(result, "router");
  const retrieval = find(result, "retrieval");
  const generation = find(result, "generation");
  const tool = find(result, "tool");
  const route = router?.intent === "faq" ? "rag" : router?.intent === "ticket_status" ? "tool" : "none";
  const top = Math.max(...(retrieval?.sources.map((s) => s.score) ?? [0]), retrieval?.threshold ?? 0, 0.5);

  return (
    <aside className="path" data-route={result ? route : "idle"} data-busy={busy}>
      <h2>{t.path}</h2>
      <div className="graph">
        <div className="node n-query">{t.query}</div>
        <i className="wire w1" />
        <div className="node n-router">
          {t.router}
          <small>{router ? (router.method === "llm" ? t.byLlm : t.byRules) : "\u00a0"}</small>
        </div>
        <div className="fork">
          <div className="branch rag">
            <div className="node">
              {t.retrieval}
              <small>{retrieval ? `${retrieval.method === "faiss" ? "FAISS" : "TF-IDF"}, ${retrieval.ms} ms` : "\u00a0"}</small>
              {generation && <small>{generation.model}, {Math.round(generation.ms)} ms</small>}
            </div>
          </div>
          <div className="branch tool">
            <div className="node">
              {t.tool}
              <small>{tool ? `${tool.args.ticket_id ?? "?"}, ${tool.ms} ms` : "\u00a0"}</small>
            </div>
          </div>
        </div>
        <div className="node n-answer">{t.answer}<small>{result ? t.status[result.status] : "\u00a0"}</small></div>
      </div>

      {!result && <p className="hint">{t.pathIdle}</p>}

      {retrieval && (
        <section>
          <h3>{t.sources}</h3>
          <ul className="sources">
            {retrieval.sources.map((source) => (
              <li key={source.faq_id}>
                <span>{source.question}</span>
                <span className="meter" title={t.score}>
                  <i style={{ width: `${(source.score / top) * 100}%` }} />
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
