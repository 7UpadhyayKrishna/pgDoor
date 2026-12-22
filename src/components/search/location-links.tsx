import Link from "next/link";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getIndexableDestinations } from "@/modules/destinations";

type LinkItem = { href: string; label: string };

const getAreaLinks = unstable_cache(
  async (citySlug: string): Promise<LinkItem[]> => {
    const areas = await prisma.area.findMany({
      relationLoadStrategy: "join",
      where: { city: { slug: citySlug }, properties: { some: { status: "PUBLISHED" } } },
      orderBy: { name: "asc" },
      select: { slug: true, name: true, _count: { select: { properties: { where: { status: "PUBLISHED" } } } } },
    });
    return areas.map((area) => ({
      href: `/pgs/${citySlug}/${area.slug}`,
      label: `PGs in ${area.name} (${area._count.properties})`,
    }));
  },
  ["area-links"],
  { revalidate: 300 },
);

async function getDestinationLinks(citySlug: string, exclude?: string): Promise<LinkItem[]> {
  const destinations = await getIndexableDestinations().catch(() => []);
  const cityDestinations = await prisma.destination.findMany({
    where: { seoEnabled: true, city: { slug: citySlug } },
    select: { slug: true },
  });
  const allowed = new Set(cityDestinations.map((d) => d.slug));
  return destinations
    .filter((d) => allowed.has(d.slug) && d.slug !== exclude)
    .slice(0, 16)
    .map((d) => ({ href: `/pg-near/${d.slug}`, label: `PGs near ${d.name}` }));
}

function LinkGroup({ title, links, id }: { title: string; links: LinkItem[]; id: string }) {
  if (!links.length) return null;
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="text-lg font-semibold text-ink">
        {title}
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-10 items-center rounded-full bg-white px-4 text-sm font-medium ring-1 ring-border hover:bg-primary-soft"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Internal links to area pages and destination pages for a city. */
export async function LocationLinks({
  citySlug,
  cityName,
  showAreas = true,
  currentArea,
}: {
  citySlug: string;
  cityName: string;
  showAreas?: boolean;
  currentArea?: string;
}) {
  const [areas, destinations] = await Promise.all([
    showAreas ? getAreaLinks(citySlug).catch(() => []) : Promise.resolve([]),
    getDestinationLinks(citySlug).catch(() => []),
  ]);
  const areaLinks = areas.filter((link) => !currentArea || !link.href.endsWith(`/${currentArea}`));
  if (!areaLinks.length && !destinations.length) return null;
  return (
    <div className="mt-12 grid gap-8">
      <LinkGroup id="area-links" title={`PGs by area in ${cityName}`} links={areaLinks} />
      <LinkGroup id="destination-links" title={`PGs near offices, colleges and metro stations in ${cityName}`} links={destinations} />
    </div>
  );
}
