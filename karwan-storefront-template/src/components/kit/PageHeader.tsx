// Light page header used by listing pages (collections, deals, stores): breadcrumb, title, one line
// of context and optional tabs. Matches the white "results bar" language of /search.
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  crumbs = [],
  title,
  subtitle,
  children,
}: {
  crumbs?: { href: string; labelFa: string }[];
  title: ReactNode;
  subtitle?: ReactNode;
  /** tabs / chips rendered under the title */
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-border bg-white">
      <div className="mx-auto max-w-[1500px] px-4 py-4 sm:px-6 sm:py-5">
        {crumbs.length > 0 && (
          <nav aria-label="مسیر" className="mb-2 text-[12px] text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li><Link href="/" className="hover:text-turquoise hover:underline">خانه</Link></li>
              {crumbs.map((c) => (
                <li key={c.href} className="flex items-center gap-1.5">
                  <ChevronLeft className="h-3 w-3 ltr:rotate-180" aria-hidden="true" />
                  <Link href={c.href} className="hover:text-turquoise hover:underline">{c.labelFa}</Link>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="text-xl font-extrabold text-ink sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm leading-7 text-muted-foreground">{subtitle}</p>}
        {children && <div className="mt-3">{children}</div>}
      </div>
    </div>
  );
}
