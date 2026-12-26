"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Title from "@/components/Title";
import { useDesk } from "@/lib/desk";

const tone: Record<string, string> = { Selesai: "done", Diproses: "doing", "Menunggu Persetujuan": "waiting" };

export default function Tickets() {
  const { t, tickets, ask } = useDesk();
  const router = useRouter();
  const [status, setStatus] = useState("");
  const shown = tickets.filter((x) => !status || x.status === status);

  function pick(id: string) {
    ask(`Apa status tiket ${id}?`);
    router.push("/");
  }

  return (
    <>
      <Title text={t.ticketsTitle} />
      <p className="lede">{t.ticketsLead}</p>
      <div className="tabs">
        {["", ...Object.keys(tone)].map((s) => (
          <button type="button" key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>{s || t.every}</button>
        ))}
      </div>
      <ul className="rows">
        <AnimatePresence mode="popLayout">
          {shown.map((ticket, i) => (
            <motion.li key={ticket.ticket_id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.025 }}>
              <button type="button" onClick={() => pick(ticket.ticket_id)}>
                <span className="who">{ticket.subject}<small>{ticket.ticket_id}, {ticket.employee_name}</small></span>
                <span className="muted">{ticket.category}</span>
                <span className="muted">{ticket.last_update}</span>
                <span className="chip" data-tone={tone[ticket.status]}>{ticket.status}</span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
