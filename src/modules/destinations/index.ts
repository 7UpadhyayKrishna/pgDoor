import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { haversineKm } from "@/lib/utils";
import { DEFAULT_PREFILTER_KM } from "@/lib/commute/matrix";
import { slugify } from "@/lib/utils";
import { cellFor } from "@/lib/geo/h3";
import { autocompletePlaces, getPlaceDetails } from "@/lib/places";

export type DestinationHit = {
  placeId: string;
  description: string;
  latitude?: number;
  longitude?: number;
  seeded: boolean;
  slug?: string;
};

export async function suggestDestinations(query: string): Promise<DestinationHit[]> {
  const q = query.trim();
  if (q.length < 2) {
    const popular = await prisma.destination.findMany({
      orderBy: { popularity: "desc" },
      take: 12,
    });
    return popular.map((d) => ({
      placeId: `seed:${d.slug}`,
      description: d.name,
      latitude: d.latitude,
      longitude: d.longitude,
      seeded: true,
      slug: d.slug,
    }));
  }

  const tokens = q.toLowerCase();
  const seeded = await prisma.destination.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { slug: { contains: slugify(q), mode: "insensitive" } },
        { aliases: { hasSome: [q, tokens] } },
      ],
    },
    orderBy: { popularity: "desc" },
    take: 8,
  });

  const hits: DestinationHit[] = seeded.map((d) => ({
    placeId: `seed:${d.slug}`,
    description: d.name,
    latitude: d.latitude,
    longitude: d.longitude,
    seeded: true,
    slug: d.slug,
  }));

  try {
    const google = await autocompletePlaces(q, { forDestination: true });
    for (const g of google) {
      if (hits.some((h) => h.description.toLowerCase() === g.description.toLowerCase())) continue;
      hits.push({
        placeId: g.placeId,
        description: g.description,
        seeded: false,
      });
    }
  } catch {
    // seeded list still works offline
  }

  return hits.slice(0, 12);
}

export async function resolveDestination(placeId: string, label?: string) {
  if (placeId.startsWith("seed:")) {
    const slug = placeId.slice(5);
    const dest = await prisma.destination.findUnique({ where: { slug } });
    if (!dest) return null;
    return {
      placeId,
      label: dest.name,
      latitude: dest.latitude,
      longitude: dest.longitude,
      slug: dest.slug,
    };
  }
  const details = await getPlaceDetails(placeId);
  return {
    placeId,
    label: label || details.address,
    latitude: details.latitude,
    longitude: details.longitude,
  };
}

async function loadSeoDestinations() {
  return prisma.destination.findMany({
    where: { seoEnabled: true },
    orderBy: { popularity: "desc" },
  });
}

export const getDestinationBySlug = cache(async (slug: string) => {
  return prisma.destination.findUnique({
    where: { slug },
    include: { city: { select: { slug: true, name: true } } },
  });
});

/** Published PGs within the default commute search radius of a point. */
export const countPublishedNear = unstable_cache(async function countPublishedNear(latitude: number, longitude: number, radiusKm = DEFAULT_PREFILTER_KM) {
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.max(Math.cos((latitude * Math.PI) / 180), 0.01));
  const rows = await prisma.property.findMany({
    where: {
      status: "PUBLISHED",
      latitude: { gte: latitude - latDelta, lte: latitude + latDelta },
      longitude: { gte: longitude - lngDelta, lte: longitude + lngDelta },
    },
    select: { latitude: true, longitude: true },
  });
  return rows.filter((row) => haversineKm(row.latitude, row.longitude, latitude, longitude) <= radiusKm).length;
}, ["published-near-count"], { revalidate: 300 });

/** SEO destinations that have at least one published PG nearby, for the sitemap. */
async function loadIndexableDestinations() {
  const [destinations, properties] = await Promise.all([
    prisma.destination.findMany({
      where: { seoEnabled: true },
      orderBy: { popularity: "desc" },
      select: { slug: true, name: true, latitude: true, longitude: true },
    }),
    prisma.property.findMany({
      where: { status: "PUBLISHED" },
      select: { latitude: true, longitude: true },
    }),
  ]);
  return destinations.filter((dest) =>
    properties.some(
      (p) => haversineKm(p.latitude, p.longitude, dest.latitude, dest.longitude) <= DEFAULT_PREFILTER_KM,
    ),
  );
}

export const getSeoDestinations = unstable_cache(loadSeoDestinations, ["seo-destinations"], { revalidate: 300 });
export const getIndexableDestinations = unstable_cache(loadIndexableDestinations, ["indexable-destinations"], {
  revalidate: 300,
});

export async function ensureCustomDestination(lat: number, lng: number, label: string) {
  const slug = `pin-${cellFor(lat, lng)}`;
  return prisma.destination.upsert({
    where: { slug },
    update: { name: label },
    create: {
      name: label,
      slug,
      type: "CUSTOM",
      latitude: lat,
      longitude: lng,
      h3Cell: cellFor(lat, lng),
      aliases: [label],
      popularity: 1,
    },
  });
}
