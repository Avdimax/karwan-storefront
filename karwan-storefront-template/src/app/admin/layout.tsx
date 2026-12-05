import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/admin/auth";
import { LogoutButton } from "./LogoutButton";

export const metadata: Metadata = {
  title: "پنل مدیریت",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

// Covers the public header/footer from the root layout with its own full-screen shell.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const signedIn = verifySessionValue((await cookies()).get(ADMIN_COOKIE)?.value);
  return (
    <div dir="rtl" className="fixed inset-0 z-[100] overflow-y-auto bg-paper text-ink">
      <header className="sticky top-0 z-10 bg-lapis text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link href="/admin/orders" className="text-lg font-bold">
              کاروان <span className="text-saffron">· پنل مدیریت</span>
            </Link>
            {signedIn && (
              <nav className="flex items-center gap-4 text-sm text-white/80">
                <Link href="/admin/orders" className="hover:text-saffron">سفارش‌ها</Link>
              </nav>
            )}
          </div>
          {signedIn && (
            <div className="flex items-center gap-4 text-sm">
              <Link href="/" className="text-white/70 hover:text-white">مشاهده فروشگاه</Link>
              <LogoutButton />
            </div>
          )}
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
