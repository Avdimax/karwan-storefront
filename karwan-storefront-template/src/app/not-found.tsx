// Branded 404 — giant outline wordmark + search escape hatch.
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center overflow-hidden bg-ink px-4 text-center">
      <p className="wordmark-outline select-none text-[26vw] leading-none lg:text-[20rem]" aria-hidden>
        404
      </p>
      <p className="font-display-caps -mt-6 text-2xl font-bold text-paper sm:-mt-10 sm:text-3xl">
        This caravan took a <span className="text-gold-grad">wrong turn.</span>
      </p>
      <p dir="rtl" className="font-fa mt-2 text-paper/60">این مسیر در نقشه‌ی کاروان نیست</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-gold px-5 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-ink transition-colors hover:bg-gold-bright"
        >
          back to home
        </Link>
        <Link
          href="/search"
          className="rounded-full border border-line-dark px-5 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-paper/70 transition-colors hover:border-gold hover:text-gold-bright"
        >
          search the world
        </Link>
      </div>
    </div>
  );
}
