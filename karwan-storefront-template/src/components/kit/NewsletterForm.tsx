"use client";

// Newsletter opt-in (footer band + home section).
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.includes("@") || busy) return;
    setBusy(true);
    try {
      await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newsletter: true }),
      });
      setDone(true);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <p className={`inline-flex items-center gap-2 font-mono2 text-xs tracking-widest uppercase ${dark ? "text-gold-bright" : "text-ink"}`}>
        <Check className="h-4 w-4" aria-hidden /> subscribed — khosh āmadid ✳
      </p>
    );
  }

  return (
    <div
      className={`flex w-full max-w-md items-center overflow-hidden rounded-full border ${
        dark ? "border-line-dark bg-ink-soft" : "border-border bg-card"
      }`}
    >
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void submit()}
        placeholder="you@email.com"
        aria-label="email for newsletter"
        className="h-11 w-full bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground/60"
      />
      <button
        onClick={() => void submit()}
        disabled={busy}
        className="m-1 inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 font-mono2 text-[11px] font-semibold tracking-widest uppercase text-ink transition-colors hover:bg-gold-bright disabled:opacity-50"
      >
        join
        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}
