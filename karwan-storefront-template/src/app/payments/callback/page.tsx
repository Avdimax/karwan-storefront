// ZarinPal return URL: /payments/callback?Authority=...&Status=OK|NOK
// All decisions are made on the server by settleCallback (verify + guarded transaction); the query
// string is never trusted on its own, and reloading the page is idempotent.
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { rateLimit } from "@/lib/rate-limit";
import { settleCallback, type SettleOutcome } from "@/lib/payments/service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "نتیجه پرداخت", robots: { index: false, follow: false } };

const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink transition-opacity hover:opacity-90";
const btnGhost =
  "inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-3 text-sm text-muted-foreground hover:border-ink hover:text-ink";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function resolve(sp: Record<string, string | string[] | undefined>): Promise<SettleOutcome | "limited"> {
  const h = await headers();
  const limited = rateLimit(new Request("http://local/payments/callback", { headers: h }), {
    bucket: "payments-callback",
    limit: 30,
    windowMs: 10 * 60_000,
  });
  if (limited) return "limited";
  return settleCallback(first(sp.Authority), first(sp.Status));
}

export default async function PaymentCallbackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const outcome = await resolve(await searchParams);
  const trackHref = (code: string) => `/track?code=${encodeURIComponent(code)}`;

  let tone: "ok" | "bad" | "wait" = "bad";
  let title = "";
  let body: React.ReactNode = null;
  let actions: React.ReactNode = null;

  if (outcome === "limited") {
    title = "تعداد درخواست‌ها زیاد است";
    body = "چند دقیقه بعد دوباره امتحان کنید.";
    actions = <Link href="/track" className={btnGhost}>رهگیری سفارش</Link>;
  } else if (outcome.kind === "paid") {
    tone = "ok";
    title = "پرداخت با موفقیت انجام شد";
    body = (
      <>
        <p>سفارش شما پرداخت‌شده ثبت شد و در صف خرید از فروشگاه مبدأ قرار گرفت.</p>
        {outcome.refId && (
          <div className="mx-auto mt-5 w-max rounded-xl border border-saffron/60 bg-card px-8 py-4">
            <p className="text-xs text-muted-foreground">شماره پیگیری زرین‌پال</p>
            <p dir="ltr" data-testid="ref-id" className="mt-1 text-2xl font-bold tracking-wide text-ink">{outcome.refId}</p>
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          کد سفارش: <span dir="ltr" className="font-semibold text-ink">{outcome.orderCode}</span>
        </p>
      </>
    );
    actions = <Link href={trackHref(outcome.orderCode)} className={btnPrimary}>رهگیری سفارش</Link>;
  } else if (outcome.kind === "cancelled") {
    title = "پرداخت لغو شد";
    body = (
      <p>
        پرداختی انجام نشد و مبلغی از حساب شما کسر نشده است (در صورت کسر، تا ۷۲ ساعت به حساب شما برمی‌گردد).
        سفارش <span dir="ltr" className="font-semibold text-ink">{outcome.orderCode}</span> همچنان در انتظار پرداخت است.
      </p>
    );
    actions = (
      <>
        <Link href={trackHref(outcome.orderCode)} className={btnPrimary}>تلاش دوباره برای پرداخت</Link>
        <Link href="/collections" className={btnGhost}>ادامه خرید</Link>
      </>
    );
  } else if (outcome.kind === "pending") {
    tone = "wait";
    title = "تأیید پرداخت در انتظار است";
    body = <p>{outcome.messageFa} اگر مبلغی از حساب شما کسر شده، نگران نباشید؛ همین صفحه را دوباره بارگذاری کنید.</p>;
    actions = <Link href={trackHref(outcome.orderCode)} className={btnGhost}>رهگیری سفارش</Link>;
  } else if (outcome.kind === "failed") {
    title = "پرداخت تأیید نشد";
    body = (
      <p>
        {outcome.messageFa} اگر مبلغی از حساب شما کسر شده، معمولاً تا ۷۲ ساعت برمی‌گردد؛ در غیر این صورت با پشتیبانی
        و با ذکر کد سفارش تماس بگیرید.
      </p>
    );
    actions = outcome.orderCode ? (
      <Link href={trackHref(outcome.orderCode)} className={btnPrimary}>تلاش دوباره برای پرداخت</Link>
    ) : null;
  } else {
    title = "پرداخت پیدا نشد";
    body = <p>این نشانی بازگشت معتبر نیست یا پرداخت مربوط به آن در سیستم ثبت نشده است.</p>;
    actions = <Link href="/track" className={btnGhost}>رهگیری سفارش</Link>;
  }

  const Icon = tone === "ok" ? CheckCircle2 : tone === "wait" ? Clock : XCircle;
  return (
    <div dir="rtl" className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <span
        className={`flex h-16 w-16 items-center justify-center rounded-full ${
          tone === "ok" ? "bg-turquoise/15 text-turquoise" : tone === "wait" ? "bg-saffron/20 text-saffron" : "bg-destructive/10 text-destructive"
        }`}
      >
        <Icon className="h-8 w-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-ink">{title}</h1>
      <div className="mt-3 text-sm leading-7 text-muted-foreground">{body}</div>
      {actions && <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
