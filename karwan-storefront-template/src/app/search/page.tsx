// Search results — URL-stateful, filter rail, ranked grid, engine receipt.
import { Suspense } from "react";
import { SearchClient } from "./SearchClient";

export const metadata = { title: "Search" };
export const dynamic = "force-dynamic";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-24 text-center">
          <p className="font-mono2 text-xs tracking-widest text-muted-foreground">
            LOADING SEARCH…
          </p>
        </div>
      }
    >
      <SearchClient />
    </Suspense>
  );
}
