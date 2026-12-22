const PRODUCTION_URL = "https://www.pgdoor.in";

function isLocalUrl(url: string) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(url);
}

/** Vercel preview hosts redirect to the canonical domain, so they must not appear in canonicals or sitemaps. */
function isVercelUrl(url: string) {
  try {
    return new URL(url).hostname.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

/** Absolute origin for canonical URLs, sitemaps and Open Graph tags (no trailing slash). */
export function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  // A localhost or Vercel value must never leak into production links.
  if (
    !configured ||
    (process.env.NODE_ENV === "production" && (isLocalUrl(configured) || isVercelUrl(configured)))
  ) {
    return PRODUCTION_URL;
  }
  return configured.replace(/\/$/, "");
}
