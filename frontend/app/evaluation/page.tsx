"use client";

import { motion } from "motion/react";
import { Glow, Stat } from "@/components/Glow";
import Title from "@/components/Title";
import { useDesk } from "@/lib/desk";

export default function Evaluation() {
  const { t, evaluation } = useDesk();
  if (!evaluation) return <Title text={t.evalTitle} />;
  const { routing, retrieval } = evaluation;
  const metrics: [string, number, number][] = [
    [t.mRouting, routing.correct, routing.total],
    [t.mHit1, retrieval.hit_at_1, retrieval.in_scope],
    [t.mHit3, retrieval.hit_at_3, retrieval.in_scope],
    [t.mRefused, retrieval.refused, retrieval.out_of_scope],
  ];
  return (
    <>
      <Title text={t.evalTitle} />
      <p className="lede">{t.evalLead}</p>
      <div className="stats">
        {metrics.map(([label, got, total]) => <Stat key={label} label={label} value={got} suffix={` / ${total}`} />)}
      </div>
      <Glow className="panel">
        <ul className="metrics">
          {metrics.map(([label, got, total]) => (
            <li key={label}>
              <span>{label}</span>
              <span className="cells" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => (
                  <motion.i key={i} data-hit={i < got} initial={{ opacity: 0, scaleY: 0.2 }} animate={{ opacity: 1, scaleY: 1 }} transition={{ delay: 0.3 + i * 0.035 }} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Glow>
      <details className="panel-plain">
        <summary>{t.misses}</summary>
        <ul>
          {[...routing.misses, ...retrieval.misses].map((m) => (
            <li key={m.query}>“{m.query}” ({t.expected} <code>{m.expected}</code>, {t.got} <code>{m.got}</code>)</li>
          ))}
        </ul>
      </details>
    </>
  );
}
