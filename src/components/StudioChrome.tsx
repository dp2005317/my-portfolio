"use client";

import React, { useEffect, useRef, useState } from "react";

/** Precision 2px coral reading-progress hairline + subtle tactile film grain */
export function StudioChrome() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const frac = Math.min(1, Math.max(0, window.scrollY / max));
      bar.style.transform = `scaleX(${frac.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <div
        ref={barRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-[#EE753E]"
        style={{ transform: "scaleX(0)" }}
      />
      <div
        aria-hidden="true"
        className="studio-grain pointer-events-none fixed inset-0 z-[55]"
      />
    </>
  );
}

/** Live SSR-safe Kolkata IST clock for studio grounding */
export function IstClock({ className = "" }: { className?: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      IN · {time ?? "--:--"} IST
    </span>
  );
}
