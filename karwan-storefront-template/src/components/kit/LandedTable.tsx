// Landed-cost breakdown table v2 — universal Server/Client component for PDP & Quick-View Drawer.
import { landedCost } from "@/lib/landed";
import {
  fmtTomanFa,
  fmtUsdClean,
  toPersianDigits,
} from "@/components/storefront/shared";

export interface LandedTableProps {
  priceUsd: number;
  usdIrr: number;
  qty?: number;
  dark?: boolean;
  /** Compact spacing for mobile Quick-View Drawer */
  compact?: boolean;
}

export function LandedTable({
  priceUsd,
  usdIrr,
  qty = 1,
  dark = false,
  compact = false,
}: LandedTableProps) {
  const b = landedCost(priceUsd);

  const rows: Array<{
    labelFa: string;
    hintFa: string;
    hintEn: string;
    usd: number;
  }> = [
    {
      labelFa: "قیمت پایه کالا در فروشگاه مبدا",
      hintFa: "قیمت لحظه‌ای ارزی کالا",
      hintEn: "Source Item",
      usd: b.item,
    },
    {
      labelFa: "حمل هوایی بین‌المللی",
      hintFa: "۸٪ ارزش کالا · حداقل ۵ دلار",
      hintEn: "Express Air",
      usd: b.shipping,
    },
    {
      labelFa: "ترخیص و عوارض گمرکی",
      hintFa: "۱۵٪ مجموع کالا و حمل",
      hintEn: "Customs Duty",
      usd: b.customs,
    },
    {
      labelFa: "کارمزد خرید و تضمین کاروان",
      hintFa: "۷٪ ارزش کالا · حداقل ۲ دلار",
      hintEn: "Concierge & Doorstep",
      usd: b.service,
    },
  ];

  const rowPad = compact ? "py-2" : "py-2.5 sm:py-3";
  const borderClass = dark ? "border-line-dark" : "border-border";

  return (
    <div dir="rtl" className="@container w-full font-fa">
      <table className="w-full border-collapse text-start">
        <caption className="sr-only">
          جدول شفافیت ریز هزینه‌های خرید، حمل بین‌المللی، گمرک و تحویل نهایی کاروان
        </caption>
        <thead>
          <tr className={`border-b ${borderClass}`}>
            <th
              scope="col"
              className={`pb-2 text-start text-[0.6875rem] font-semibold ${
                dark ? "text-paper/55" : "text-muted-foreground"
              }`}
            >
              شرح هزینه
            </th>
            <th
              scope="col"
              className={`hidden pb-2 text-end text-[0.6875rem] font-semibold @sm:table-cell ${
                dark ? "text-paper/55" : "text-muted-foreground"
              }`}
            >
              ارزی (USD)
            </th>
            <th
              scope="col"
              className={`pb-2 text-end text-[0.6875rem] font-semibold ${
                dark ? "text-paper/55" : "text-muted-foreground"
              }`}
            >
              معادل تومان
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const lineUsd = row.usd * qty;
            const lineIrr = lineUsd * usdIrr;
            return (
              <tr key={row.labelFa} className={`border-b ${borderClass}`}>
                <th scope="row" className={`${rowPad} pe-2 text-start align-middle font-normal`}>
                  <span
                    className={`block text-xs sm:text-sm font-medium ${
                      dark ? "text-paper" : "text-ink"
                    }`}
                  >
                    {row.labelFa}
                  </span>
                  <span
                    className={`mt-0.5 flex flex-wrap items-center gap-1.5 text-[0.6875rem] ${
                      dark ? "text-paper/50" : "text-muted-foreground"
                    }`}
                  >
                    <span>{row.hintFa}</span>
                    {!compact && (
                      <>
                        <span aria-hidden="true" className="opacity-40">
                          ·
                        </span>
                        <span
                          dir="ltr"
                          lang="en"
                          className="ltr-inline font-mono2 text-[0.625rem] tracking-wider uppercase"
                        >
                          {row.hintEn}
                        </span>
                      </>
                    )}
                  </span>
                </th>
                <td
                  className={`hidden ${rowPad} px-2 text-end align-middle @sm:table-cell`}
                >
                  <span
                    dir="ltr"
                    lang="en"
                    className={`ltr-inline font-mono2 text-xs tabular-nums ${
                      dark ? "text-paper/75" : "text-muted-foreground"
                    }`}
                  >
                    {fmtUsdClean(lineUsd)}
                  </span>
                </td>
                <td className={`${rowPad} ps-2 text-end align-middle`}>
                  <span
                    className={`block text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap ${
                      dark ? "text-paper/95" : "text-ink"
                    }`}
                  >
                    {fmtTomanFa(lineIrr)}
                  </span>
                  <span
                    dir="ltr"
                    lang="en"
                    className={`ltr-inline mt-0.5 block font-mono2 text-[0.6875rem] tabular-nums @sm:hidden ${
                      dark ? "text-paper/60" : "text-muted-foreground"
                    }`}
                  >
                    {fmtUsdClean(lineUsd)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr
            className={
              dark ? "border-t border-gold/60" : "border-t-2 border-ink"
            }
          >
            <th scope="row" className="pt-3.5 pe-2 text-start align-top">
              <span
                className={`block text-sm sm:text-base font-extrabold ${
                  dark ? "text-gold-bright" : "text-ink"
                }`}
              >
                مبلغ نهایی تحویل درب منزل
                {qty > 1 && (
                  <span className="ms-1.5 inline-flex items-center rounded-md bg-gold/20 px-1.5 py-0.5 text-xs font-bold text-gold">
                    × {toPersianDigits(qty)}
                  </span>
                )}
              </span>
              <span
                className={`mt-1 block text-[0.6875rem] font-normal ${
                  dark ? "text-paper/55" : "text-muted-foreground"
                }`}
              >
                نرخ لحظه‌ای مبنا: ۱ دلار = {fmtTomanFa(usdIrr)}
              </span>
            </th>
            <td className="hidden pt-3.5 px-2 text-end align-top @sm:table-cell">
              <span
                dir="ltr"
                lang="en"
                className={`ltr-inline font-mono2 text-xs sm:text-sm font-semibold tabular-nums ${
                  dark ? "text-paper/80" : "text-muted-foreground"
                }`}
              >
                {fmtUsdClean(b.total * qty)}
              </span>
            </td>
            <td className="pt-3.5 ps-2 text-end align-top">
              <span
                className={`block text-base sm:text-xl font-extrabold tabular-nums whitespace-nowrap ${
                  dark ? "text-gold-bright" : "text-ink"
                }`}
              >
                {fmtTomanFa(b.total * qty * usdIrr)}
              </span>
              <span
                dir="ltr"
                lang="en"
                className={`ltr-inline mt-0.5 block font-mono2 text-xs tabular-nums ${
                  dark ? "text-paper/65" : "text-muted-foreground"
                } @sm:hidden`}
              >
                {fmtUsdClean(b.total * qty)}
              </span>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
