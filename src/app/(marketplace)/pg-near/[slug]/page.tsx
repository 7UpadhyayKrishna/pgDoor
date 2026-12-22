import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SearchResults } from "@/components/search/results";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/blog/json-ld";
import { countPublishedNear, getDestinationBySlug, getSeoDestinations } from "@/modules/destinations";
import { MODE_LABEL, MVP_MODES } from "@/lib/commute/modes";
import { oneWayCost, dailyCost, monthlyCommute } from "@/lib/commute/fares";
import { DEFAULT_FARE_RULES } from "@/lib/commute/fare-rules";
import { hasFilterParams, pageNumber, paginatedCanonical } from "@/lib/pagination-seo";
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function destinationFaqs(name: string) {
  return [
    {
      q: `How long is the commute from nearby PGs to ${name}?`,
      a: `pgDoor ranks PGs by peak-hour commute time and true monthly cost to ${name}.`,
    },
    {
      q: "What is true monthly cost?",
      a: "Rent plus the monthly commute fare of the recommended mode, using 22 commute days by default.",
    },
  ];
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const dest = await getDestinationBySlug(slug);
  if (!dest) return { title: "PGs nearby", robots: { index: false } };
  const title = `PGs near ${dest.name}`;
  const description = `Find PGs near ${dest.name} ranked by commute time and true monthly cost (rent + fare).`;
  const path = `/pg-near/${dest.slug}`;
  const nearby = dest.seoEnabled ? await countPublishedNear(dest.latitude, dest.longitude) : 0;
  const indexable = dest.seoEnabled && nearby > 0 && !hasFilterParams(query, ["destLat", "destLng", "destLabel"]);
  const page = pageNumber(query);
  return {
    title: page > 1 ? `${title} (page ${page})` : title,
    description,
    alternates: { canonical: paginatedCanonical(path, query) },
    openGraph: { title, description, url: path, images: ["/opengraph-image"] },
    robots: indexable ? undefined : { index: false, follow: true },
  };
}

export default async function PgNearPage({ params, searchParams }: Props) {
  const [{ slug }, raw] = await Promise.all([params, searchParams]);
  const dest = await getDestinationBySlug(slug);
  if (!dest) notFound();

  const typicalKm = 8;
  const fareRows = MVP_MODES.map((mode) => {
    const fare = oneWayCost({
      mode,
      km: typicalKm,
      minutes: 25,
      slot: "peak",
      rules: DEFAULT_FARE_RULES,
    });
    return {
      mode,
      daily: dailyCost(fare.cost),
      monthly: monthlyCommute(dailyCost(fare.cost)),
      source: fare.sourceUrl,
    };
  });

  const faqs = destinationFaqs(dest.name);
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const related = dest.seoEnabled
    ? (await getSeoDestinations())
        .filter((item) => item.slug !== dest.slug && (!dest.cityId || item.cityId === dest.cityId))
        .slice(0, 12)
    : [];

  return (
    <>
      <JsonLd data={faq} />
      <div className="container-pg pt-6">
        <Breadcrumbs
          className="mb-3"
          items={[
            { name: "Home", href: "/" },
            { name: "PGs", href: "/pgs" },
            { name: `PGs near ${dest.name}`, href: `/pg-near/${dest.slug}` },
          ]}
        />
        <h1 className="text-2xl font-bold">PGs near {dest.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ranked by commute and true monthly cost. Typical one-way distance used for the fare table
          below is {typicalKm} km.
        </p>
        <div className="mt-4 overflow-x-auto rounded-[18px] bg-white p-4 shadow-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1">Mode</th>
                <th>Daily</th>
                <th>Monthly (22 days)</th>
              </tr>
            </thead>
            <tbody>
              {fareRows.map((row) => (
                <tr key={row.mode}>
                  <td className="py-1">{MODE_LABEL[row.mode]}</td>
                  <td>₹{row.daily}</td>
                  <td>₹{row.monthly}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <SearchResults
        raw={{
          ...raw,
          destLat: String(dest.latitude),
          destLng: String(dest.longitude),
          destLabel: dest.name,
          sort: typeof raw.sort === "string" ? raw.sort : "true_cost",
        }}
        heading={`PGs near ${dest.name}`}
        headingAs="h2"
      >
        <section aria-labelledby="destination-faq" className="mt-10">
          <h2 id="destination-faq" className="text-xl font-semibold text-ink">
            Frequently asked questions
          </h2>
          <div className="mt-4 divide-y divide-border rounded-[20px] bg-white shadow-card">
            {faqs.map((item) => (
              <details key={item.q} className="px-5 py-4">
                <summary className="cursor-pointer font-semibold text-ink">{item.q}</summary>
                <p className="mt-2 leading-7 text-ink/85">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
        {related.length ? (
          <nav aria-label="Other destinations" className="mt-10">
            <h2 className="text-xl font-semibold text-ink">PGs near other places</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/pg-near/${item.slug}`}
                    className="inline-flex min-h-10 items-center rounded-full bg-white px-4 text-sm font-medium ring-1 ring-border hover:bg-primary-soft"
                  >
                    PGs near {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </SearchResults>
    </>
  );
}
