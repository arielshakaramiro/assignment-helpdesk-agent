"use client";

import BlurText from "@/components/reactbits/BlurText";

/** Judul halaman yang muncul fokus kata demi kata. */
export default function Title({ text }: { text: string }) {
  return (
    <h1 aria-label={text}>
      <BlurText key={text} text={text} animateBy="words" direction="bottom" delay={70} stepDuration={0.3} />
    </h1>
  );
}
