"use client";

// Full-bleed banner slider. Crossfades between slides, autoplays every 7s,
// pauses on hover / keyboard focus / hidden tab, and never autoplays when
// the visitor prefers reduced motion. The bottom fade lets the first row of
// category cards overlap the banner.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  id: string;
  kickerFa: string;
  titleFa: string;
  bodyFa: string;
  ctaFa: string;
  href: string;
  image: string;
  imageAlt: string;
  /** CSS background behind the photo — photos are shot on black, so the tone blends into it. */
  tone: string;
}

const INTERVAL_MS = 7000;

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const count = slides.length;

  const go = useCallback(
    (next: number) => setIndex(((next % count) + count) % count),
    [count]
  );

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label="پیشنهادهای ویژه کاروان"
      className="relative isolate overflow-hidden bg-lapis-deep"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node)) setPaused(false);
      }}
      onKeyDown={(e) => {
        // RTL: ArrowLeft moves forward
        if (e.key === "ArrowLeft") go(index + 1);
        if (e.key === "ArrowRight") go(index - 1);
      }}
    >
      <div className="relative h-[420px] sm:h-[400px] lg:h-[520px]">
        {slides.map((s, i) => (
          <div
            key={s.id}
            className="hero-slide absolute inset-0"
            data-active={i === index}
            aria-hidden={i !== index}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} از ${count}`}
            style={{ background: s.tone }}
          >
            {/* Photo sits on the end side (left in RTL) and melts into the tone */}
            <img
              src={s.image}
              alt={s.imageAlt}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              className="absolute inset-y-0 end-0 h-full w-full object-cover object-center opacity-90 sm:w-[68%] [mask-image:linear-gradient(to_right,black_55%,transparent)] rtl:[mask-image:linear-gradient(to_right,black_55%,transparent)] ltr:[mask-image:linear-gradient(to_left,black_55%,transparent)]"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-lapis-deep/95 via-lapis-deep/60 to-transparent sm:via-lapis-deep/30 ltr:bg-gradient-to-r" aria-hidden="true" />

            <div className="relative mx-auto flex h-full max-w-[1500px] items-start px-5 pt-8 sm:px-14 sm:pt-12 lg:pt-12">
              <div className="max-w-xl text-white">
                <p className="text-sm font-semibold text-gold-bright">{s.kickerFa}</p>
                <h2 className="mt-2 text-[1.6rem] font-extrabold leading-[1.3] sm:text-4xl lg:text-[2.6rem]">
                  {s.titleFa}
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-7 text-white/80 sm:text-base">{s.bodyFa}</p>
                <Link
                  href={s.href}
                  tabIndex={i === index ? 0 : -1}
                  className="mt-5 inline-flex h-11 items-center rounded-full bg-saffron px-6 text-sm font-bold text-ink transition-colors hover:bg-gold-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {s.ctaFa}
                </Link>
              </div>
            </div>
          </div>
        ))}

        {/* fade into the page so the category cards can overlap */}
        <div className="hero-fade pointer-events-none absolute inset-x-0 bottom-0 h-28 sm:h-40 lg:h-48" aria-hidden="true" />
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="اسلاید قبلی"
            className="absolute start-0 top-0 z-10 hidden h-[58%] w-14 items-center justify-center text-white/70 transition-colors hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white md:flex"
          >
            <ChevronRight className="h-9 w-9 ltr:rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="اسلاید بعدی"
            className="absolute end-0 top-0 z-10 hidden h-[58%] w-14 items-center justify-center text-white/70 transition-colors hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white md:flex"
          >
            <ChevronLeft className="h-9 w-9 ltr:rotate-180" aria-hidden="true" />
          </button>

          <div className="absolute inset-x-0 bottom-20 z-10 flex justify-center gap-2 sm:bottom-auto sm:top-[56%] lg:top-[58%]">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`نمایش اسلاید ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-6 bg-saffron" : "w-1.5 bg-white/50 hover:bg-white/80"
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
