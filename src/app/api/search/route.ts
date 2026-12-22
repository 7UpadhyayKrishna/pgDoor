import { searchFiltersSchema, searchProperties } from "@/modules/search";
import { handleRouteError, jsonOk } from "@/lib/http";
import { track, AnalyticsEvent } from "@/modules/analytics";
import { recordSearchEvent } from "@/modules/owner-insights";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const amenities = url.searchParams.getAll("amenities");
    const parsed = searchFiltersSchema.parse({
      city: url.searchParams.get("city") ?? undefined,
      area: url.searchParams.get("area") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      budgetMax: url.searchParams.get("budgetMax") ?? undefined,
      budgetMin: url.searchParams.get("budgetMin") ?? undefined,
      sharing: url.searchParams.get("sharing") ?? undefined,
      pgType: url.searchParams.get("pgType") ?? undefined,
      amenities: amenities.length ? amenities : undefined,
      food: url.searchParams.get("food") ?? undefined,
      vegetarianFood: url.searchParams.get("vegetarianFood") ?? undefined,
      nonVegetarianFood: url.searchParams.get("nonVegetarianFood") ?? undefined,
      monthlyMax: url.searchParams.get("monthlyMax") ?? undefined,
      lockInMax: url.searchParams.get("lockInMax") ?? undefined,
      depositMax: url.searchParams.get("depositMax") ?? undefined,
      noCurfew: url.searchParams.get("noCurfew") ?? undefined,
      gateAfter: url.searchParams.get("gateAfter") ?? undefined,
      verified: url.searchParams.get("verified") ?? undefined,
      availability: url.searchParams.get("availability") ?? undefined,
      availableFrom: url.searchParams.get("availableFrom") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      near: url.searchParams.get("near") ?? undefined,
      destLat: url.searchParams.get("destLat") ?? undefined,
      destLng: url.searchParams.get("destLng") ?? undefined,
      destLabel: url.searchParams.get("destLabel") ?? undefined,
      commuteMax: url.searchParams.get("commuteMax") ?? undefined,
      maxDailyCost: url.searchParams.get("maxDailyCost") ?? undefined,
      arrivalTime: url.searchParams.get("arrivalTime") ?? undefined,
      commuteDays: url.searchParams.get("commuteDays") ?? undefined,
      slot: url.searchParams.get("slot") ?? undefined,
      rankingStyle: url.searchParams.get("rankingStyle") ?? undefined,
      dests: url.searchParams.get("dests") ?? undefined,
      metroLine: url.searchParams.get("metroLine") ?? undefined,
      mode: url.searchParams.get("mode") ?? undefined,
      radiusKm: url.searchParams.get("radiusKm") ?? undefined,
      bounds: url.searchParams.get("bounds") ?? undefined,
    });
    const result = await searchProperties(parsed);
    await track(AnalyticsEvent.search, parsed);
    await recordSearchEvent(parsed).catch(() => undefined);
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
