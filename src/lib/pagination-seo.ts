type Query = Record<string, string | string[] | undefined>;

/** Page number from the query string; anything invalid counts as page 1. */
export function pageNumber(query: Query) {
  const raw = Array.isArray(query.page) ? query.page[0] : query.page;
  const n = Number(raw);
  return Number.isInteger(n) && n > 1 ? n : 1;
}

/**
 * Canonical for a paginated listing page. Later pages point to themselves so the
 * listings that only appear there stay discoverable. Filter parameters are left out.
 */
export function paginatedCanonical(path: string, query: Query) {
  const page = pageNumber(query);
  return page > 1 ? `${path}?page=${page}` : path;
}

/** Query parameters other than pagination make the page a filtered duplicate. */
export function hasFilterParams(query: Query, ignored: string[] = []) {
  const skip = new Set(["page", "view", "sort", ...ignored]);
  return Object.entries(query).some(([key, value]) => !skip.has(key) && value != null && value !== "");
}
