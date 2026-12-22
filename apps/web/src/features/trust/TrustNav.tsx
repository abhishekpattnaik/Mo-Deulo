"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TRUST_PAGES } from "@/config";

/** Links between the pages of the Temple Trust workspace. */
export function TrustNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Temple Trust pages" className="flex gap-2 print:hidden">
      {TRUST_PAGES.map((page) => {
        const current = pathname === page.href;
        return (
          <Link
            key={page.href}
            href={page.href}
            aria-current={current ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${current ? "border-accent bg-accent text-on-dark" : "border-line bg-surface text-ink-2"}`}
          >
            {page.label}
          </Link>
        );
      })}
    </nav>
  );
}
