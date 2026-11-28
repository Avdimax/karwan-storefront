"use client";

// Contact — form persisted to ContactMessage table.
import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";

const SUBJECTS = ["order support", "customs question", "partnership", "bug report", "other"];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: SUBJECTS[0], message: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = form.name.trim().length > 1 && form.email.includes("@") && form.message.trim().length > 5;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await r.json();
      if (!r.ok || json.error) throw new Error(json.error);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed to send");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_320px]">
      <div>
        <p className="num-chip">✳ CONTACT / تماس</p>
        <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">
          Talk to the <span className="text-gold-grad">caravan.</span>
        </h1>
        <p dir="rtl" className="font-fa mt-2 text-sm text-muted-foreground">
          پیام شما در پایگاه‌داده ثبت می‌شود — معمولاً ظرف یک روز کاری پاسخ می‌دهیم
        </p>

        {done ? (
          <div className="mt-10 flex items-center gap-3 rounded-2xl border border-gold/60 bg-gold/10 px-6 py-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-ink">
              <Check className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-display font-bold text-ink">Message received.</p>
              <p dir="rtl" className="font-fa text-sm text-muted-foreground">دریافت شد — ممنون!</p>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">name *</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm outline-none focus:border-gold"
                placeholder="your name"
              />
            </label>
            <label className="block">
              <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">email *</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm outline-none focus:border-gold"
                placeholder="you@email.com"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">subject</span>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm outline-none focus:border-gold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">message *</span>
              <textarea
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                rows={5}
                className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-3 text-sm outline-none focus:border-gold"
                placeholder="order code KRW-…, question, anything"
              />
            </label>
            {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
            <button
              onClick={() => void submit()}
              disabled={!valid || busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3 font-display text-sm font-bold tracking-widest uppercase text-paper transition-colors hover:bg-gold hover:text-ink disabled:opacity-40 sm:col-span-2"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
              send message
            </button>
          </div>
        )}
      </div>

      <aside className="h-max space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="num-chip">✳ DIRECT</p>
          <p className="mt-3 text-sm text-ink">support@karwan.example</p>
          <p dir="rtl" className="font-fa text-xs text-muted-foreground">پاسخ‌گویی شنبه تا پنجشنبه، ۹ تا ۱۸</p>
        </div>
        <div className="rounded-2xl border border-line-dark bg-ink p-5">
          <p className="num-chip">✳ LOGISTICS</p>
          <p className="mt-3 text-sm leading-6 text-paper/70">
            Offshore consolidation hub: Frankfurt, DE.<br />
            Last-mile partner network: all major Iranian cities.
          </p>
        </div>
      </aside>
    </div>
  );
}
