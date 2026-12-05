"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface Props {
  code: string;
  nextOptions: Array<{ value: string; label: string }>;
  initial: { sourceOrderRef: string; trackingNumber: string; carrier: string };
}

const input =
  "h-10 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none focus:border-saffron";
const area =
  "w-full rounded-xl border border-border bg-white px-3 py-2 text-sm outline-none focus:border-saffron";

export function OrderActions({ code, nextOptions, initial }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [noteFa, setNoteFa] = useState("");
  const [d, setD] = useState(initial);
  const [busy, setBusy] = useState<"status" | "details" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(kind: "status" | "details") {
    if (busy) return;
    setBusy(kind);
    setMsg(null);
    try {
      const r = await fetch(`/api/admin/orders/${encodeURIComponent(code)}/${kind}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(kind === "status" ? { status, note, noteFa, ...d } : d),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "خطا در ذخیره");
      setMsg({ ok: true, text: kind === "status" ? "وضعیت به‌روز شد." : "اطلاعات ذخیره شد." });
      setStatus("");
      setNote("");
      setNoteFa("");
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "خطا در ذخیره" });
    } finally {
      setBusy(null);
    }
  }

  const label = "mb-1 block text-xs text-muted-foreground";
  const btn =
    "inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-sm font-bold disabled:opacity-50";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-white p-5">
        <h2 className="mb-3 font-bold">اطلاعات عملیاتی</h2>
        <div className="space-y-3">
          <div>
            <label className={label} htmlFor="src">شماره سفارش فروشگاه مبدأ (آمازون / علی‌اکسپرس)</label>
            <input id="src" dir="ltr" className={input} value={d.sourceOrderRef} onChange={(e) => setD({ ...d, sourceOrderRef: e.target.value })} />
          </div>
          <div>
            <label className={label} htmlFor="car">شرکت حمل</label>
            <input id="car" dir="ltr" className={input} value={d.carrier} onChange={(e) => setD({ ...d, carrier: e.target.value })} />
          </div>
          <div>
            <label className={label} htmlFor="trk">کد رهگیری</label>
            <input id="trk" dir="ltr" className={input} value={d.trackingNumber} onChange={(e) => setD({ ...d, trackingNumber: e.target.value })} />
          </div>
          <p className="text-xs text-muted-foreground">شرکت حمل و کد رهگیری فقط پس از «ارسال بین‌المللی» به مشتری نمایش داده می‌شود.</p>
          <button type="button" onClick={() => void send("details")} disabled={busy !== null} className={`${btn} border border-lapis text-lapis hover:bg-lapis/5`}>
            {busy === "details" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            ذخیره اطلاعات
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-white p-5">
        <h2 className="mb-3 font-bold">تغییر وضعیت</h2>
        {nextOptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">این سفارش در وضعیت پایانی است و تغییر بیشتری ندارد.</p>
        ) : (
          <div className="space-y-3">
            <div>
              <label className={label} htmlFor="st">وضعیت جدید</label>
              <select id="st" className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">انتخاب کنید…</option>
                {nextOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="n1">یادداشت داخلی (فقط مدیران)</label>
              <textarea id="n1" rows={2} maxLength={1000} className={area} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="n2">پیام قابل‌نمایش به مشتری (اختیاری)</label>
              <textarea id="n2" rows={2} maxLength={500} className={area} value={noteFa} onChange={(e) => setNoteFa(e.target.value)} />
            </div>
            <button type="button" onClick={() => void send("status")} disabled={!status || busy !== null} className={`${btn} bg-saffron text-ink hover:opacity-90`}>
              {busy === "status" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              ثبت تغییر وضعیت
            </button>
          </div>
        )}
        {msg && (
          <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-turquoise" : "text-destructive"}`}>{msg.text}</p>
        )}
      </section>
    </div>
  );
}
