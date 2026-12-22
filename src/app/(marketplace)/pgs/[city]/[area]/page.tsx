import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SearchResults } from "@/components/search/results";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/format";
import { getAreaBySlugs } from "@/modules/locations";
import { hasFilterParams, pageNumber, paginatedCanonical } from "@/lib/pagination-seo";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LocationLinks } from "@/components/search/location-links";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ city: string; area: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const [{ city, area }, query] = await Promise.all([params, searchParams]);
  const record = await getAreaBySlugs(city, area);
  if (!record) return {};
  const stats = await prisma.property.aggregate({
    where: { areaId: record.id, status: "PUBLISHED" },
    _count: true,
    _min: { minRent: true },
  });
  const place = `${record.name}, ${record.city.name}`;
  const title = stats._count
    ? `${stats._count} PGs in ${place}${stats._min.minRent ? ` from ${formatInr(stats._min.minRent)}` : ""}`
    : `PGs in ${place}`;
  const description = `PGs in ${place} with rent, deposits, food, house rules and commute times. Compare boys, girls and co-living PGs on pgDoor.`;
  const url = `/pgs/${record.city.slug}/${record.slug}`;
  const page = pageNumber(query);
  return {
    title: page > 1 ? `${title} (page ${page})` : title,
    description,
    alternates: { canonical: paginatedCanonical(url, query) },
    openGraph: { title, description, url, images: ["/opengraph-image"] },
    robots: !stats._count ? { index: false } : hasFilterParams(query) ? { index: false, follow: true } : undefined,
  };
}

export default async function AreaPgsPage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string; area: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { city, area } = await params;
  const raw = await searchParams;
  const record = await getAreaBySlugs(city, area);
  if (!record) notFound();
  return (
    <SearchResults
      city={city}
      area={area}
      raw={raw}
      heading={`PGs in ${record.name}, ${record.city.name}`}
      breadcrumbs={
        <Breadcrumbs
          className="mb-3"
          items={[
            { name: "Home", href: "/" },
            { name: record.city.name, href: `/pgs/${record.city.slug}` },
            { name: record.name, href: `/pgs/${record.city.slug}/${record.slug}` },
          ]}
        />
      }
    >
      <LocationLinks
        citySlug={record.city.slug}
        cityName={record.city.name}
        currentArea={record.slug}
      />
    </SearchResults>
  );
}
