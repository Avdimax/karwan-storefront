import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin/guard";
import { fmtDateTimeFa } from "@/lib/admin/format";
import { fmtNumberFa, fmtTomanFa, fmtUsdClean } from "@/lib/i18n-dir";
import { STATUS_LABEL_FA, nextStatuses, statusLabelFa } from "@/lib/orders/lifecycle";
import { StatusBadge } from "../../StatusBadge";
import { OrderActions } from "./OrderActions";

interface Line {
  store?: string;
  externalId?: string;
  title?: string;
  titleFa?: string | null;
  image?: string;
  url?: string;
  qty?: number;
  unitUsd?: number;
  unitLandedUsd?: number;
}

const safeUrl = (u: unknown): string | null =>
  typeof u === "string" && /^https?:\/\//i.test(u) ? u : null;

export default async function AdminOrderPage({ params }: { params: Promise<{ code: string }> }) {
  await requireAdminPage();
  const { code } = await params;
  const order = await db.order.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      events: { orderBy: { createdAt: "desc" } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) notFound();

  let lines: Line[] = [];
  try {
    lines = JSON.parse(order.itemsJson) as Line[];
  } catch {
    lines = [];
  }
  // Snapshots don't store the source URL; fall back to the product cache.
  const cached = lines.length
    ? await db.productCache.findMany({
        where: { OR: lines.filter((l) => l.store && l.externalId).map((l) => ({ store: l.store!, externalId: l.externalId! })) },
        select: { store: true, externalId: true, url: true },
      })
    : [];
  const urlOf = (l: Line) =>
    safeUrl(l.url) ?? safeUrl(cached.find((c) => c.store === l.store && c.externalId === l.externalId)?.url);

  const next = nextStatuses(order.status).map((s) => ({ value: s, label: STATUS_LABEL_FA[s] }));
  const PAY_FA: Record<string, string> = {
    INITIATED: "آغاز شده",
    PAID: "پرداخت شده",
    FAILED: "ناموفق",
    CANCELLED: "لغو شده",
  };
  const paidCount = order.payments.filter((p) => p.status === "PAID").length;
  const paidButOrderNot = paidCount > 0 && order.status === "PENDING_PAYMENT";
  const card = "rounded-xl border border-border bg-white p-5";
  const dt = "text-xs text-muted-foreground";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/orders" className="text-sm text-turquoise hover:underline">← بازگشت به سفارش‌ها</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 dir="ltr" className="text-2xl font-bold">{order.code}</h1>
          <StatusBadge status={order.status} />
          <span className="text-sm text-muted-foreground">ثبت: {fmtDateTimeFa(order.createdAt)}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="mb-3 font-bold">اقلام سفارش</h2>
            <ul className="divide-y divide-border">
              {lines.map((l, i) => {
                const url = urlOf(l);
                return (
                  <li key={i} className="flex items-center gap-3 py-3 text-sm">
                    {safeUrl(l.image) && <img src={l.image} alt="" className="h-12 w-12 rounded-lg border border-border object-contain" />}
                    <div className="min-w-0 flex-1">
                      <p dir="auto" className="truncate">{l.titleFa ?? l.title}</p>
                      <p className={dt}>
                        <span dir="ltr">{l.store}:{l.externalId}</span>
                        {url && (
                          <>
                            {" · "}
                            <a href={url} target="_blank" rel="noopener noreferrer" className="text-turquoise hover:underline">
                              صفحه کالا در فروشگاه مبدأ
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="text-left">
                      <p>× {fmtNumberFa(l.qty ?? 1)}</p>
                      <p dir="ltr" className={dt}>{fmtUsdClean(l.unitUsd)}</p>
                    </div>
                  </li>
                );
              })}
              {lines.length === 0 && <li className="py-3 text-sm text-muted-foreground">اقلام قابل نمایش نیست.</li>}
            </ul>
          </section>

          <section className={`${card} grid gap-5 sm:grid-cols-2`}>
            <div>
              <h2 className="mb-3 font-bold">گیرنده و تماس</h2>
              <dl className="space-y-2 text-sm">
                <div><dt className={dt}>نام گیرنده</dt><dd>{order.receiver}</dd></div>
                <div><dt className={dt}>ایمیل</dt><dd dir="ltr" className="text-right">{order.email}</dd></div>
                <div><dt className={dt}>تلفن</dt><dd dir="ltr" className="text-right">{order.phone ?? "—"}</dd></div>
              </dl>
            </div>
            <div>
              <h2 className="mb-3 font-bold">نشانی</h2>
              <dl className="space-y-2 text-sm">
                <div><dt className={dt}>شهر</dt><dd>{order.city}</dd></div>
                <div><dt className={dt}>نشانی</dt><dd>{order.address}</dd></div>
                <div><dt className={dt}>کد پستی</dt><dd>{order.postalCode ?? "—"}</dd></div>
                {order.notes && <div><dt className={dt}>توضیح مشتری</dt><dd>{order.notes}</dd></div>}
              </dl>
            </div>
          </section>

          <section className={card}>
            <h2 className="mb-3 font-bold">صورت‌حساب</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex justify-between"><dt className={dt}>جمع کالا (دلار)</dt><dd dir="ltr">{fmtUsdClean(order.subtotalUsd)}</dd></div>
              <div className="flex justify-between"><dt className={dt}>هزینه نهایی با گمرک و ارسال (دلار)</dt><dd dir="ltr">{fmtUsdClean(order.landedUsd)}</dd></div>
              <div className="flex justify-between"><dt className={dt}>نرخ دلار هنگام سفارش</dt><dd>{fmtTomanFa(order.fxAtOrder)}</dd></div>
              <div className="flex justify-between font-bold"><dt>مبلغ کل</dt><dd>{fmtTomanFa(order.totalIrr)}</dd></div>
            </dl>
          </section>

          <section className={card}>
            <h2 className="mb-3 font-bold">پرداخت‌ها</h2>
            {paidCount > 1 && (
              <p className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                هشدار: برای این سفارش بیش از یک پرداخت موفق ثبت شده است؛ پرداخت اضافه باید بازگردانده شود.
              </p>
            )}
            {paidButOrderNot && (
              <p className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                هشدار: پرداخت موفق ثبت شده اما وضعیت سفارش هنوز «در انتظار پرداخت» است؛ بررسی کنید.
              </p>
            )}
            {order.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">هنوز تلاشی برای پرداخت آنلاین ثبت نشده است.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr className="text-right">
                      <th className="pb-2 font-normal">وضعیت</th>
                      <th className="pb-2 font-normal">شماره پیگیری</th>
                      <th className="pb-2 font-normal">شماره کارت</th>
                      <th className="pb-2 font-normal">مبلغ</th>
                      <th className="pb-2 font-normal">زمان</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {order.payments.map((p) => (
                      <tr key={p.id} data-testid="admin-payment-row">
                        <td className="py-2">{PAY_FA[p.status] ?? p.status}</td>
                        <td dir="ltr" className="py-2 text-right">{p.refId ?? "—"}</td>
                        <td dir="ltr" className="py-2 text-right">{p.cardPan ?? "—"}</td>
                        <td className="py-2">{fmtTomanFa(p.amountIrr)}</td>
                        <td className="py-2 text-xs text-muted-foreground">
                          {fmtDateTimeFa(p.verifiedAt ?? p.createdAt)}
                          <span dir="ltr" className="block truncate text-[10px]" title={p.authority}>{p.authority.slice(0, 12)}…</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={card}>
            <h2 className="mb-4 font-bold">تاریخچه</h2>
            {order.events.length === 0 ? (
              <p className="text-sm text-muted-foreground">هنوز تغییر وضعیتی ثبت نشده است.</p>
            ) : (
              <ol className="space-y-4 border-r-2 border-border pr-4">
                {order.events.map((e) => (
                  <li key={e.id} className="relative text-sm">
                    <span className="absolute -right-[1.35rem] top-1.5 h-2.5 w-2.5 rounded-full bg-saffron" aria-hidden />
                    <p>
                      <span className="text-muted-foreground">{statusLabelFa(e.fromStatus)}</span>
                      {" ← "}
                      <span className="font-bold">{statusLabelFa(e.toStatus)}</span>
                    </p>
                    <p className={dt}>{fmtDateTimeFa(e.createdAt)} · {e.actor}</p>
                    {e.note && <p className="mt-1">یادداشت داخلی: {e.note}</p>}
                    {e.noteFa && <p className="mt-1 text-turquoise">پیام به مشتری: {e.noteFa}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <OrderActions
            code={order.code}
            nextOptions={next}
            initial={{
              sourceOrderRef: order.sourceOrderRef ?? "",
              trackingNumber: order.trackingNumber ?? "",
              carrier: order.carrier ?? "",
            }}
          />
        </aside>
      </div>
    </div>
  );
}
