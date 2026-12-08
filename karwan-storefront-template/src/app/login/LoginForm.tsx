"use client";

// Phone number -> 6-digit SMS code. Inputs accept Persian, Arabic-Indic and ASCII digits.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, MessageSquareText, Smartphone } from "lucide-react";
import { toPersianDigits } from "@/lib/i18n-dir";
import { normalizeIranMobile, toAsciiDigits } from "@/lib/auth/phone";

const inputCls =
  "h-12 w-full rounded-xl border border-border bg-card px-4 text-center text-lg tracking-widest outline-none focus:border-saffron";
const btnPrimary =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saffron px-6 text-sm font-bold text-ink transition-opacity hover:opacity-90 disabled:opacity-50";

const mmss = (s: number) => toPersianDigits(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);

async function post(url: string, body: unknown): Promise<{ ok: boolean; json: { error?: string; resendIn?: number; retryAfter?: number; reason?: string } }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: r.ok, json: await r.json().catch(() => ({})) };
  } catch {
    return { ok: false, json: { error: "ارتباط با سرور برقرار نشد؛ اتصال اینترنت را بررسی کنید." } };
  }
}

export function LoginForm({ next }: { next: string }) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState(""); // normalized
  const [code, setCode] = useState(""); // ASCII digits
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  const sendCode = async (p: string) => {
    setBusy(true);
    setError(null);
    const { ok, json } = await post("/api/auth/otp/request", { phone: p });
    setBusy(false);
    if (ok) {
      setPhone(p);
      setCode("");
      setWait(json.resendIn ?? 60);
      setStep("code");
      return;
    }
    if (json.reason === "cooldown" && json.retryAfter) {
      // a code was sent moments ago: let the customer enter it while the timer runs
      setPhone(p);
      setWait(json.retryAfter);
      setStep("code");
    }
    setError(json.error ?? "ارسال کد ممکن نشد.");
  };

  const submitPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const p = normalizeIranMobile(phoneInput);
    if (!p) return setError("شماره موبایل معتبر نیست؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹.");
    await sendCode(p);
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (code.length !== 6) return setError("کد ۶ رقمی را کامل وارد کنید.");
    setBusy(true);
    setError(null);
    const { ok, json } = await post("/api/auth/otp/verify", { phone, code });
    if (ok) {
      // full navigation: the header and every server-rendered view pick up the new session
      window.location.assign(next);
      return;
    }
    setBusy(false);
    setError(json.error ?? "ورود ممکن نشد.");
    if (json.reason === "locked") setCode("");
  };

  return (
    <div dir="rtl" className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-saffron/20 text-saffron">
          {step === "phone" ? <Smartphone className="h-6 w-6" aria-hidden /> : <MessageSquareText className="h-6 w-6" aria-hidden />}
        </span>
        <h1 className="mt-4 text-2xl font-bold text-ink">ورود یا ثبت‌نام</h1>

        {step === "phone" ? (
          <form onSubmit={submitPhone} className="mt-2" noValidate>
            <p className="text-sm text-muted-foreground">شماره موبایل خود را وارد کنید؛ کد تأیید برایتان پیامک می‌شود.</p>
            <label className="mt-6 block">
              <span className="text-xs text-muted-foreground">شماره موبایل</span>
              <input
                dir="ltr"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="09123456789"
                aria-label="شماره موبایل"
                className={`${inputCls} mt-1.5`}
              />
            </label>
            {error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
            <button type="submit" disabled={busy} className={`${btnPrimary} mt-5`}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              دریافت کد تأیید
            </button>
          </form>
        ) : (
          <form onSubmit={submitCode} className="mt-2" noValidate>
            <p className="text-sm text-muted-foreground">
              کد ۶ رقمی ارسال‌شده به <bdi dir="ltr" className="font-semibold text-ink">{toPersianDigits(phone)}</bdi> را وارد کنید.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setError(null);
              }}
              className="mt-1 inline-flex items-center gap-1 text-sm text-turquoise hover:underline"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              ویرایش شماره
            </button>
            <label className="mt-5 block">
              <span className="text-xs text-muted-foreground">کد تأیید</span>
              <input
                ref={codeRef}
                dir="ltr"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9۰-۹٠-٩]*"
                maxLength={12}
                value={toPersianDigits(code)}
                onChange={(e) => setCode(toAsciiDigits(e.target.value).replace(/\D/g, "").slice(0, 6))}
                placeholder="------"
                aria-label="کد تأیید"
                className={`${inputCls} mt-1.5`}
              />
            </label>
            {error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
            <button type="submit" disabled={busy} className={`${btnPrimary} mt-5`}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              ورود
            </button>
            <button
              type="button"
              disabled={busy || wait > 0}
              onClick={() => void sendCode(phone)}
              className="mt-3 w-full text-center text-sm text-turquoise hover:underline disabled:text-muted-foreground disabled:no-underline"
            >
              {wait > 0 ? (
                <>
                  ارسال مجدد کد تا <span data-testid="resend-timer">{mmss(wait)}</span> دیگر
                </>
              ) : (
                "ارسال مجدد کد"
              )}
            </button>
          </form>
        )}
      </div>
      <p className="mt-4 text-center text-xs leading-6 text-muted-foreground">
        با ورود، سفارش‌هایتان را در حساب خود می‌بینید. خرید بدون ورود هم همچنان ممکن است.
      </p>
    </div>
  );
}
