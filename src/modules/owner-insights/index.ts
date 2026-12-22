import { prisma } from "@/lib/prisma";
import { MODE_LABEL } from "@/lib/commute/modes";
import { haversineKm } from "@/lib/utils";
import { cellToLatLng } from "h3-js";

export async function refreshCommuteBadges(propertyId: string) {
  const property = await prisma.property.findUnique({ where: { id: propertyId } });
  if (!property) return [];
  const dests = await prisma.destination.findMany({ orderBy: { popularity: "desc" }, take: 12 });
  const edges = await prisma.commuteEdge.findMany({
    where: { propertyId, destH3: { in: dests.map((d) => d.h3Cell) } },
  });
  const badges: string[] = [];
  for (const dest of dests) {
    const edge = edges
      .filter((e) => e.destH3 === dest.h3Cell)
      .sort((a, b) => a.minutes - b.minutes)[0];
    if (!edge || edge.minutes > 25) continue;
    if (edge.minutes <= 12 && dest.type === "COLLEGE") {
      badges.push(`Walk to ${dest.name}`);
    } else {
      badges.push(`${edge.minutes} min to ${dest.name} by ${MODE_LABEL[edge.mode]}`);
    }
    if (badges.length >= 3) break;
  }
  await prisma.property.update({ where: { id: propertyId }, data: { commuteBadges: badges } });
  return badges;
}

export async function recordSearchEvent(filters: {
  city?: string;
  area?: string;
  destLat?: number;
  destLng?: number;
}) {
  if (!filters.city && !filters.area && filters.destLat == null && filters.destLng == null) return;
  await prisma.searchEvent.create({
    data: {
      citySlug: filters.city ?? null,
      areaSlug: filters.area ?? null,
      destLat: typeof filters.destLat === "number" && !Number.isNaN(filters.destLat) ? filters.destLat : null,
      destLng: typeof filters.destLng === "number" && !Number.isNaN(filters.destLng) ? filters.destLng : null,
    },
  });
}

const NEAR_KM = 5;

export async function ownerPerformance(ownerId: string) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const properties = await prisma.property.findMany({
    where: { ownerId },
    select: {
      id: true,
      name: true,
      viewCount: true,
      latitude: true,
      longitude: true,
      minRent: true,
      city: { select: { slug: true, name: true } },
      area: { select: { slug: true, name: true } },
      _count: {
        select: {
          leads: true,
        },
      },
    },
  });

  const [events, searches, visits] = await Promise.all([
    prisma.leadEvent.groupBy({
      by: ["propertyId", "type"],
      where: { propertyId: { in: properties.map((p) => p.id) }, createdAt: { gte: since } },
      _count: true,
    }),
    prisma.searchEvent.findMany({
      where: { createdAt: { gte: since } },
      select: { citySlug: true, areaSlug: true, destLat: true, destLng: true },
      take: 5000,
      orderBy: { createdAt: "desc" },
    }),
    prisma.visit.groupBy({
      by: ["leadId"],
      where: { lead: { ownerId }, createdAt: { gte: since } },
      _count: true,
    }),
  ]);

  const visitLeads = visits.length
    ? await prisma.lead.findMany({
        where: { id: { in: visits.map((visit) => visit.leadId) } },
        select: { id: true, propertyId: true },
      })
    : [];
  const visitCounts = new Map<string, number>();
  for (const visit of visits) {
    const lead = visitLeads.find((row) => row.id === visit.leadId);
    if (!lead) continue;
    visitCounts.set(lead.propertyId, (visitCounts.get(lead.propertyId) ?? 0) + visit._count);
  }

  const savedSearches = await prisma.userSearch.findMany({
    where: { createdAt: { gte: since } },
    select: { destinations: true },
    take: 2000,
  });
  const savedPoints: { lat: number; lng: number }[] = [];
  for (const search of savedSearches) {
    if (!Array.isArray(search.destinations)) continue;
    for (const dest of search.destinations as { h3?: string }[]) {
      if (!dest?.h3) continue;
      try {
        const [lat, lng] = cellToLatLng(dest.h3);
        savedPoints.push({ lat, lng });
      } catch {
        // Ignore malformed cells.
      }
    }
  }

  return properties.map((property) => {
    const count = (type: string) =>
      events.find((event) => event.propertyId === property.id && event.type === type)?._count ?? 0;
    const localSearches = searches.filter((event) => {
      if (event.areaSlug && event.areaSlug === property.area.slug && (!event.citySlug || event.citySlug === property.city.slug)) {
        return true;
      }
      if (event.destLat != null && event.destLng != null) {
        return haversineKm(property.latitude, property.longitude, event.destLat, event.destLng) <= NEAR_KM;
      }
      return false;
    }).length;
    const savedNearby = savedPoints.filter(
      (point) => haversineKm(property.latitude, property.longitude, point.lat, point.lng) <= NEAR_KM,
    ).length;

    return {
      propertyId: property.id,
      name: property.name,
      area: property.area.name,
      rent: property.minRent,
      views: property.viewCount,
      enquiries: count("ENQUIRY"),
      contactClicks: count("WHATSAPP_CLICK") + count("CALL_CLICK"),
      visits: visitCounts.get(property.id) ?? 0,
      localSearches: localSearches + savedNearby,
    };
  });
}

export async function demandInsights(ownerId: string) {
  const rows = await ownerPerformance(ownerId);
  return rows.map((row) => ({
    propertyId: row.propertyId,
    name: row.name,
    rent: row.rent,
    searchesThisWeek: row.localSearches,
    hint: "Shown as an indication, not a recommendation to raise rent.",
  }));
}
