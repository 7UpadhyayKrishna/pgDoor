import { PG_TYPE_LABEL, SHARING_LABEL, SHARING_ORDER } from "@/lib/constants";
import { formatInr } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import { MIN_VERIFIED_REVIEWS } from "@/lib/reviews";

type ListingFacts = {
  name: string;
  slug: string;
  description: string | null;
  pgType: string;
  address: string | null;
  latitude: number;
  longitude: number;
  minRent: number;
  availableBeds: number;
  foodIncluded: boolean;
  ratingAvg: number;
  reviewCount: number;
  city: { name: string; slug: string; state?: string | null };
  area: { name: string; slug: string };
  photos: { url: string }[];
  amenities: { amenity: { name: string } }[];
  roomTypes: { sharingType: string; rent: number; availableBeds: number }[];
};

function joinList(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Description built only from facts stored on the listing, used when the owner left the description empty. */
export function describeListing(property: ListingFacts) {
  const type = PG_TYPE_LABEL[property.pgType] ?? "PG";
  const sentences: string[] = [
    `${property.name} is a ${type.toLowerCase() === "unisex" ? "unisex PG" : type} in ${property.area.name}, ${property.city.name}.`,
  ];
  const rooms = [...property.roomTypes]
    .sort((a, b) => SHARING_ORDER.indexOf(a.sharingType as never) - SHARING_ORDER.indexOf(b.sharingType as never))
    .map((room) => `${(SHARING_LABEL[room.sharingType] ?? room.sharingType).toLowerCase()} from ${formatInr(room.rent)} per bed`);
  if (rooms.length) sentences.push(`Rooms are available as ${joinList(rooms)} per month.`);
  else if (property.minRent > 0) sentences.push(`Rent starts at ${formatInr(property.minRent)} per month.`);
  sentences.push(property.foodIncluded ? "Food is included in the rent." : "Food is not included in the rent.");
  const amenities = property.amenities.map((row) => row.amenity.name);
  if (amenities.length) {
    const shown = amenities.slice(0, 8);
    sentences.push(`Amenities include ${joinList(shown)}${amenities.length > shown.length ? ", and more" : ""}.`);
  }
  sentences.push(
    `Compare ${property.name} with other PGs in ${property.area.name} by rent, house rules and commute time on pgDoor.`,
  );
  return sentences.join(" ");
}

function absoluteUrl(url: string) {
  return url.startsWith("/") ? `${siteUrl()}${url}` : url;
}

function compact<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== null));
}

/** Schema.org Accommodation with address, photos and room offers, from stored listing data. */
export function listingJsonLd(property: ListingFacts) {
  const base = siteUrl();
  const url = `${base}/pg/${property.slug}`;
  const availability = (beds: number) =>
    beds > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const offers = property.roomTypes.length
    ? property.roomTypes.map((room) => ({
        "@type": "Offer",
        name: SHARING_LABEL[room.sharingType] ?? room.sharingType,
        price: room.rent,
        priceCurrency: "INR",
        availability: availability(room.availableBeds),
        url,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: room.rent,
          priceCurrency: "INR",
          unitText: "per bed per month",
        },
      }))
    : property.minRent > 0
      ? [
          {
            "@type": "Offer",
            price: property.minRent,
            priceCurrency: "INR",
            availability: availability(property.availableBeds),
            url,
          },
        ]
      : [];

  return compact({
    "@context": "https://schema.org",
    "@type": "Accommodation",
    "@id": `${url}#listing`,
    name: property.name,
    url,
    description: property.description?.trim() || describeListing(property),
    address: compact({
      "@type": "PostalAddress",
      streetAddress: property.address || undefined,
      addressLocality: property.city.name,
      addressRegion: property.city.state || undefined,
      addressCountry: "IN",
    }),
    geo: { "@type": "GeoCoordinates", latitude: property.latitude, longitude: property.longitude },
    containedInPlace: { "@type": "Place", name: `${property.area.name}, ${property.city.name}` },
    image: property.photos.length ? property.photos.slice(0, 6).map((photo) => absoluteUrl(photo.url)) : undefined,
    amenityFeature: property.amenities.length
      ? property.amenities.map((row) => ({
          "@type": "LocationFeatureSpecification",
          name: row.amenity.name,
          value: true,
        }))
      : undefined,
    makesOffer: offers.length ? offers : undefined,
    aggregateRating:
      property.reviewCount >= MIN_VERIFIED_REVIEWS && property.ratingAvg > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: property.ratingAvg,
            reviewCount: property.reviewCount,
          }
        : undefined,
  });
}
