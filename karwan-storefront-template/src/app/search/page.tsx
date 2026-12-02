// Search results — URL-stateful, filter rail, ranked grid, engine receipt.
import { Suspense } from "react";
import { SearchClient } from "./SearchClient";
import { ebayIsLive } from "@/lib/catalog/rails";

export const metadata = { title: "نتایج جست‌وجو" };
export const dynamic = "force-dynamic";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-24 text-center">
          <p className="text-sm text-muted-foreground">در حال بارگذاری جست‌وجو…</p>
        </div>
      }
    >
      <SearchClient stores={ebayIsLive() ? ["amazon", "aliexpress", "ebay"] : ["amazon", "aliexpress"]} />
    </Suspense>
  );
}
