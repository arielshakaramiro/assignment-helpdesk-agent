"use client";

import Link from "next/link";
import Console from "@/components/Console";
import { Glow, Stat } from "@/components/Glow";
import Title from "@/components/Title";
import { useDesk } from "@/lib/desk";

export default function Overview() {
  const { t, tickets, faqs, evaluation } = useDesk();
  return (
    <>
      <Title text={t.title} />
      <p className="lede">{t.lead}</p>
      <Console />
      <div className="stats">
        <Stat label={t.sFaq} value={faqs.length} />
        <Stat label={t.sTickets} value={tickets.length} />
        <Stat label={t.sOpen} value={tickets.filter((x) => x.status !== "Selesai").length} />
        <Stat label={t.sHit} value={evaluation?.retrieval.hit_at_3 ?? 0} suffix={evaluation ? ` / ${evaluation.retrieval.in_scope}` : ""} />
      </div>
      <div className="tiles">
        {t.tiles.map(([href, name, text]) => (
          <Glow key={href} className="tile"><Link href={href}><h3>{name}</h3><p>{text}</p></Link></Glow>
        ))}
      </div>
    </>
  );
}
