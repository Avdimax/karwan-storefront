// /go?url=… — opens a pasted Amazon/AliExpress link as a real product page.
import Link from "next/link";
import { redirect } from "next/navigation";
import { resolveListingUrl } from "@/lib/catalog/resolve";

export const dynamic = "force-dynamic";
export const metadata = { title: "باز کردن لینک کالا | کاروان", robots: { index: false } };

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-16">
      <div className="rounded-xl bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-ink">{title}</h1>
        <div className="mt-3 text-sm leading-7 text-muted-foreground">{children}</div>
      </div>
    </main>
  );
}

const btn =
  "mt-6 inline-flex h-11 items-center justify-center rounded-full bg-saffron px-6 text-sm font-bold text-ink transition-colors hover:bg-gold-bright";

export default async function GoPage({ searchParams }: { searchParams: Promise<{ url?: string | string[] }> }) {
  const sp = await searchParams;
  const raw = (Array.isArray(sp.url) ? sp.url[0] : sp.url)?.trim().slice(0, 600) ?? "";
  if (!raw) redirect("/");

  const r = await resolveListingUrl(raw);
  if (r.status === "ok") redirect(r.href);

  if (r.status === "blocked") {
    return (
      <Card title={r.decision.titleFa ?? "این کالا در کاروان عرضه نمی‌شود"}>
        <p>{r.decision.messageFa ?? "بر اساس سیاست‌های کاروان، خرید این کالا از طریق ما ممکن نیست."}</p>
        <Link href="/" className={btn}>
          بازگشت به صفحه اصلی
        </Link>
      </Card>
    );
  }

  if (r.status === "unsupported") {
    return (
      <Card title="این لینک پشتیبانی نمی‌شود">
        <p>فقط لینک کالاهای آمازون و علی‌اکسپرس را می‌توانیم باز کنیم. می‌توانید نام کالا را جست‌وجو کنید.</p>
        <Link href="/" className={btn}>
          بازگشت به صفحه اصلی
        </Link>
      </Card>
    );
  }

  return (
    <Card title="این لینک را نتوانستیم باز کنیم">
      <p>اطلاعات این کالا از فروشگاه دریافت نشد؛ ممکن است کالا موجود نباشد یا فروشگاه موقتاً پاسخ نداده باشد.</p>
      <Link href={`/search?q=${encodeURIComponent(raw)}`} className={btn}>
        جست‌وجوی این لینک
      </Link>
    </Card>
  );
}
