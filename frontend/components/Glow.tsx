"use client";

import type { ReactNode } from "react";
import BorderGlow from "@/components/reactbits/BorderGlow";
import CountUp from "@/components/reactbits/CountUp";

export function Glow({ children, className, sweep = false }: { children: ReactNode; className?: string; sweep?: boolean }) {
  return (
    <BorderGlow className={className} backgroundColor="#ffffff" borderRadius={24} glowRadius={30}
      glowColor="172 80 32" colors={["#14b8a6", "#38bdf8", "#fb923c"]} fillOpacity={0.22} animated={sweep}>
      {children}
    </BorderGlow>
  );
}

export function Stat({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <Glow className="stat" sweep>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong>{value > 0 ? <CountUp to={value} from={0} duration={0.9} suffix={suffix} /> : 0}</strong>
      </div>
    </Glow>
  );
}
