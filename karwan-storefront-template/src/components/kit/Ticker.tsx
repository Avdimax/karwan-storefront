"use client";

// Marquee ticker strip — obsidian background, Persian-first copy + crisp LTR rate badges.
import { useState } from "react";
import { Pause, Play, Zap } from "lucide-react";

export interface TickerEntry {
  text: string;
  fa?: string;
  live?: boolean;
}

export function Ticker({ entries }: { entries: TickerEntry[] }) {
  const [paused, setPaused] = useState(false);

  if (!entries.length) return null;

  const renderRow = (key: string, hidden = false) => (
    <div key={key} className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {entries.map((e, i) => (
        <span
          key={`${key}-${i}`}
          className="flex items-center gap-2.5 border-e border-line-dark px-5 py-2.5 whitespace-nowrap"
        >
          {e.live && (
            <span className="inline-flex items-center gap-1 rounded-full bg-live/15 px-2 py-0.5 text-[10px] font-medium text-live">
              <span className="h-1.5 w-1.5 rounded-full bg-live" aria-hidden="true" />
              <Zap className="h-3 w-3" aria-hidden="true" />
            </span>
          )}
          {e.fa && (
            <span className="font-fa text-xs font-medium text-paper/90">
              {e.fa}
            </span>
          )}
          {e.text && (
            <span
              dir="ltr"
              className={`ltr-inline rounded-full border px-2.5 py-0.5 font-mono2 text-[10px] tracking-[0.06em] ${
                e.live
                  ? "border-gold/50 bg-gold/15 text-gold-bright"
                  : "border-line-dark bg-ink-soft/80 text-paper/70"
              }`}
            >
              {e.text}
            </span>
          )}
          <span className="text-xs text-gold" aria-hidden="true">
            ✳
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      className="marquee relative flex items-center border-b border-line-dark bg-ink text-paper"
      data-paused={paused ? "true" : undefined}
      role="region"
      aria-label="نوار نرخ لحظه‌ای و مزایای کاروان"
    >
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="marquee-track">
          {renderRow("a")}
          {renderRow("b", true)}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "ادامه حرکت نوار اطلاعات" : "توقف حرکت نوار اطلاعات"}
        className="z-10 flex h-8 w-8 shrink-0 items-center justify-center border-s border-line-dark bg-ink text-paper/65 transition-colors hover:bg-ink-soft hover:text-gold-bright focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold"
      >
        {paused ? (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
