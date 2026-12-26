"use client";

import { useEffect, useState } from "react";
import Grainient from "@/components/reactbits/Grainient";

/** Sapuan warna lembut di bagian atas halaman, memudar ke warna latar. */
export default function Backdrop() {
  const [still, setStill] = useState<boolean | null>(null);
  useEffect(() => { setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  return (
    <div className="backdrop" aria-hidden="true">
      {still !== null && (
        <Grainient colors={["#d3f4ea", "#86d9c8", "#ffd6b3", "#c4e4ff", "#f3f8f7"]} speed={still ? 0 : 0.6}
          grainAmount={0.03} grainAnimated={false} intro={!still} interactive={false} clickSwirl={false} lightMode dpr={1} />
      )}
    </div>
  );
}
