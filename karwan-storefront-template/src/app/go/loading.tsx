export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16" aria-busy="true">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex gap-4">
          <div className="h-28 w-28 shrink-0 animate-pulse rounded-lg bg-paper" />
          <div className="flex-1 space-y-3">
            <div className="h-5 w-3/4 animate-pulse rounded bg-paper" />
            <div className="h-5 w-1/2 animate-pulse rounded bg-paper" />
            <div className="h-8 w-1/3 animate-pulse rounded bg-paper" />
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground" role="status">
          در حال دریافت اطلاعات کالا از فروشگاه…
        </p>
      </div>
    </main>
  );
}
