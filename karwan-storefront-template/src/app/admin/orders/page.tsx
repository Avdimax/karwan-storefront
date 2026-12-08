import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin/guard";
import { fmtDateFa } from "@/lib/admin/format";
import { fmtNumberFa, fmtTomanFa } from "@/lib/i18n-dir";
import {
  ORDER_STATUSES,
  STATUS_LABEL_FA,
  isOrderStatus,
  normalizeStatus,
  storedValuesFor,
} from "@/lib/orders/lifecycle";
import { StatusBadge } from "../StatusBadge";

const PAGE_SIZE = 20;

function itemCount(itemsJson: string): number {
  try {
    const arr = JSON.parse(itemsJson) as Array<{ qty?: number }>;
    return arr.reduce((n, l) => n + (typeof l.qty === "number" ? l.qty : 1), 0);
  } catch {
    return 0;
  }
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const status = sp.status && isOrderStatus(sp.status) ? sp.status : undefined;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const searchWhere: Prisma.OrderWhereInput = q
    ? {
        OR: [
          { code: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
          { receiver: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  const where: Prisma.OrderWhereInput = {
    ...searchWhere,
    ...(status ? { status: { in: storedValuesFor(status) } } : {}),
  };

  const [orders, total, grouped] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], where: searchWhere, _count: { _all: true } }),
  ]);

  const counts = new Map<string, number>();
  let all = 0;
  for (const g of grouped) {
    all += g._count._all;
    const key = normalizeStatus(g.status) ?? g.status;
    counts.set(key, (counts.get(key) ?? 0) + g._count._all);
  }
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (o: { status?: string; page?: number }) => {
    const p = new URLSearchParams();
    const s = "status" in o ? o.status : status;
    if (s) p.set("status", s);
    if (q) p.set("q", q);
    if (o.page && o.page > 1) p.set("page", String(o.page));
    const qs = p.toString();
    return `/admin/orders${qs ? `?${qs}` : ""}`;
  };

  const tab = (active: boolean) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm ${
      active ? "border-lapis bg-lapis text-white" : "border-border bg-white text-ink hover:border-saffron"
    }`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">سفارش‌ها</h1>
        <form action="/admin/orders" className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="جستجوی کد، ایمیل، تلفن یا گیرنده"
            aria-label="جستجو"
            className="h-10 w-72 max-w-full rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-saffron"
          />
          <button className="h-10 rounded-full bg-saffron px-5 text-sm font-bold text-ink hover:opacity-90">جستجو</button>
        </form>
      </div>

      <nav aria-label="فیلتر وضعیت" className="mt-5 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ status: undefined })} className={tab(!status)}>
          همه <span className="text-xs opacity-70">{fmtNumberFa(all)}</span>
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={href({ status: s })} className={tab(status === s)}>
            {STATUS_LABEL_FA[s]} <span className="text-xs opacity-70">{fmtNumberFa(counts.get(s) ?? 0)}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper-soft text-right text-xs text-muted-foreground">
            <tr>
              {["کد", "تاریخ", "گیرنده", "شهر", "اقلام", "مبلغ کل", "وضعیت"].map((h) => (
                <th key={h} className="px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">سفارشی پیدا نشد.</td>
              </tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-border hover:bg-paper/60">
                <td className="px-4 py-3">
                  <Link dir="ltr" href={`/admin/orders/${o.code}`} className="font-bold text-turquoise hover:underline">
                    {o.code}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-4 py-3">{fmtDateFa(o.createdAt)}</td>
                <td className="px-4 py-3">{o.receiver}</td>
                <td className="px-4 py-3">{o.city}</td>
                <td className="px-4 py-3">{fmtNumberFa(itemCount(o.itemsJson))}</td>
                <td className="whitespace-nowrap px-4 py-3">{fmtTomanFa(o.totalIrr)}</td>
                <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>{fmtNumberFa(total)} سفارش</span>
        {pages > 1 && (
          <div className="flex items-center gap-3">
            {page > 1 ? <Link href={href({ page: page - 1 })} className="text-turquoise hover:underline">قبلی</Link> : <span className="opacity-40">قبلی</span>}
            <span>صفحه {fmtNumberFa(page)} از {fmtNumberFa(pages)}</span>
            {page < pages ? <Link href={href({ page: page + 1 })} className="text-turquoise hover:underline">بعدی</Link> : <span className="opacity-40">بعدی</span>}
          </div>
        )}
      </div>
    </div>
  );
}
