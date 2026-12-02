"use client";

// The single horizontal scroller used by every product / category rail.
// - native scroll + scroll-snap (touch & trackpad feel right)
// - RTL-aware arrow buttons that page by ~90% of the visible width
// - arrows hide at the ends; keyboard users can tab into items normally
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CarouselProps {
  children: React.ReactNode;
  /** Accessible name for the scroll region, e.g. "Live Amazon headphones". */
  label: string;
  /** Tailwind grid-auto-columns classes controlling item width per breakpoint. */
  itemWidthClass?: string;
  className?: string;
  trackClassName?: string;
}

export function Carousel({
  children,
  label,
  itemWidthClass = "auto-cols-[44%] sm:auto-cols-[30%] md:auto-cols-[23%] lg:auto-cols-[18.5%] xl:auto-cols-[15.8%]",
  className,
  trackClassName,
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    // In RTL, scrollLeft runs 0 → negative; Math.abs normalises both directions.
    const pos = Math.abs(el.scrollLeft);
    setAtStart(pos < 4);
    setAtEnd(pos + el.clientWidth >= el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const frame = requestAnimationFrame(measure);
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [measure]);

  const page = (forward: boolean) => {
    const el = trackRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const step = el.clientWidth * 0.9;
    // "forward" = towards the end of the list (leftwards in RTL)
    const sign = forward ? (rtl ? -1 : 1) : rtl ? 1 : -1;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: sign * step, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={cn("group/carousel relative", className)}>
      <div
        ref={trackRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        className={cn(
          "rail-track no-scrollbar gap-3 overflow-x-auto pb-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron",
          itemWidthClass,
          trackClassName
        )}
      >
        {children}
      </div>

      {/* Start-side arrow (right in RTL) */}
      <button
        type="button"
        onClick={() => page(false)}
        aria-label="موارد قبلی"
        className={cn(
          "absolute inset-y-0 start-0 z-10 my-auto hidden h-24 w-10 items-center justify-center rounded-e-lg border border-s-0 border-border bg-white/95 text-ink shadow-sm transition-opacity hover:bg-white focus-visible:outline-2 focus-visible:outline-saffron md:flex",
          atStart ? "pointer-events-none opacity-0" : "opacity-100"
        )}
      >
        <ChevronRight className="h-6 w-6 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
      </button>

      {/* End-side arrow (left in RTL) */}
      <button
        type="button"
        onClick={() => page(true)}
        aria-label="موارد بعدی"
        className={cn(
          "absolute inset-y-0 end-0 z-10 my-auto hidden h-24 w-10 items-center justify-center rounded-s-lg border border-e-0 border-border bg-white/95 text-ink shadow-sm transition-opacity hover:bg-white focus-visible:outline-2 focus-visible:outline-saffron md:flex",
          atEnd ? "pointer-events-none opacity-0" : "opacity-100"
        )}
      >
        <ChevronLeft className="h-6 w-6 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );
}
