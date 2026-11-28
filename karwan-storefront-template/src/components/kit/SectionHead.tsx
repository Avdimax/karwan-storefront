// Luxury editorial section heading v2 — Persian display primary + refined English eyebrow, zero debug telemetry.
import type React from "react";
import { isPersianText } from "@/components/storefront/shared";

export interface SectionHeadProps {
  /** Legacy section number prop — kept optional for 100% backward compatibility */
  n?: string;
  title: string;
  titleFa?: string;
  blurb?: string;
  blurbFa?: string;
  dark?: boolean;
  right?: React.ReactNode;
}

export function SectionHead({
  title,
  titleFa,
  blurb,
  blurbFa,
  dark = false,
  right,
}: SectionHeadProps) {
  const desc = blurbFa ?? blurb;
  const descIsFa = desc ? isPersianText(desc) : true;
  const titleIsFa = isPersianText(title);

  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        {/* Refined luxury editorial eyebrow (replaces robotic "01 / SECTION") */}
        {titleFa ? (
          <div className="mb-2 inline-flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-[2px] w-6 rounded-full bg-gold"
            />
            <span
              dir={titleIsFa ? "rtl" : "ltr"}
              lang={titleIsFa ? "fa" : "en"}
              className={
                titleIsFa
                  ? `font-fa text-xs font-semibold ${
                      dark ? "text-gold-bright" : "text-gold"
                    }`
                  : `ltr-inline font-mono2 text-[0.6875rem] font-semibold tracking-[0.16em] uppercase ${
                      dark ? "text-gold-bright" : "text-gold"
                    }`
              }
            >
              {title}
            </span>
          </div>
        ) : (
          <div className="mb-2 inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-[2px] w-6 rounded-full bg-gold"
            />
          </div>
        )}

        {/* Primary Persian Display Heading (or graceful fallback to title) */}
        {titleFa ? (
          <h2
            dir="rtl"
            className={`font-fa text-balance text-2xl leading-snug font-extrabold tracking-tight sm:text-3xl lg:text-[2.125rem] ${
              dark ? "text-paper" : "text-ink"
            }`}
          >
            {titleFa}
          </h2>
        ) : (
          <h2
            dir={titleIsFa ? "rtl" : "ltr"}
            lang={titleIsFa ? "fa" : "en"}
            className={`text-balance text-2xl leading-snug font-extrabold sm:text-3xl lg:text-4xl ${
              titleIsFa ? "font-fa" : "font-display"
            } ${dark ? "text-paper" : "text-ink"}`}
          >
            {title}
          </h2>
        )}

        {desc && (
          <p
            dir={descIsFa ? "rtl" : "ltr"}
            lang={descIsFa ? "fa" : "en"}
            className={`mt-2.5 max-w-[62ch] text-pretty text-sm leading-relaxed ${
              descIsFa ? "font-fa" : ""
            } ${dark ? "text-paper/65" : "text-muted-foreground"}`}
          >
            {desc}
          </p>
        )}
      </div>

      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
