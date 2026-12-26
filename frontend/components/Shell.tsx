"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import Backdrop from "@/components/Backdrop";
import { useDesk } from "@/lib/desk";

const REPO = "https://github.com/arielshakaramiro/assignment-helpdesk-agent";

export default function Shell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useDesk();
  const path = usePathname();
  const pages = [
    ["/", t.nav.console],
    ["/tickets", t.nav.tickets],
    ["/knowledge", t.nav.kb],
    ["/evaluation", t.nav.eval],
  ];
  return (
    <MotionConfig reducedMotion="user">
      <Backdrop />
      <header className="bar">
        <Link href="/" className="brand">Helpdesk Agent</Link>
        <nav aria-label="Main">
          {pages.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              {path === href && <motion.i layoutId="nav-pill" className="pill" transition={{ type: "spring", bounce: 0.18, duration: 0.5 }} />}
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <button type="button" className="quiet" onClick={() => setLang(lang === "en" ? "id" : "en")}>
          {lang === "en" ? "Bahasa Indonesia" : "English"}
        </button>
      </header>
      <main>{children}</main>
      <footer>{t.footer} <a href={REPO} target="_blank" rel="noreferrer">{t.github}</a></footer>
    </MotionConfig>
  );
}
