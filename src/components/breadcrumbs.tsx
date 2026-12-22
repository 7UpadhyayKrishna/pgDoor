import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { siteUrl } from "@/lib/site";
import { breadcrumbJsonLd } from "@/modules/blog/jsonld";
import { JsonLd } from "@/components/blog/json-ld";

export type Crumb = { name: string; href: string };

/** Visible breadcrumb trail with matching BreadcrumbList structured data. The last item is the current page. */
export function Breadcrumbs({ items, className = "" }: { items: Crumb[]; className?: string }) {
  const base = siteUrl();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(items.map((item) => ({ name: item.name, url: `${base}${item.href === "/" ? "" : item.href}` || base })))} />
      <nav aria-label="Breadcrumb" className={`text-sm text-muted-foreground ${className}`}>
        <ol className="flex flex-wrap items-center gap-1">
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li key={`${item.href}-${index}`} className="flex min-w-0 items-center gap-1">
                {last ? (
                  <span className="line-clamp-1 text-ink" aria-current="page">
                    {item.name}
                  </span>
                ) : (
                  <>
                    <Link href={item.href} className="inline-flex min-h-6 items-center hover:text-ink hover:underline">
                      {item.name}
                    </Link>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
