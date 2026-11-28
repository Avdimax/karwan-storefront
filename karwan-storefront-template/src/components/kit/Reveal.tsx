"use client";

// Reveal-on-scroll wrapper (Vortek-style fade-up).
import { useEffect, useRef, useState } from "react";

export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    let fallback: ReturnType<typeof setTimeout> | undefined;
    // safety: never leave content hidden — auto-reveal after a beat even if IO never fires
    fallback = setTimeout(() => setInView(true), 2600 + delay);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setInView(true);
            io.disconnect();
            if (fallback) clearTimeout(fallback);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    if (el) io.observe(el);
    return () => {
      io.disconnect();
      if (fallback) clearTimeout(fallback);
    };
  }, [delay]);

  return (
    <div
      ref={ref}
      className={`reveal ${inView ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
