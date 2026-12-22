import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUserPage } from "@/lib/session";
import { VisitPlan } from "@/components/listing/visit-plan";

export const dynamic = "force-dynamic";

export default async function VisitPlanPage() {
  const user = await requireUserPage("/account/visit-plan");
  const saved = await prisma.savedProperty.findMany({
    where: { userId: user.id, property: { status: "PUBLISHED" } },
    include: {
      property: {
        select: {
          id: true,
          name: true,
          slug: true,
          address: true,
          latitude: true,
          longitude: true,
          availableBeds: true,
          minRent: true,
          area: { select: { name: true } },
          city: { select: { name: true } },
        },
      },
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">Plan your PG visits</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose saved PGs and a day. We order the stops so you travel less between them.
      </p>
      {saved.length === 0 ? (
        <div className="mt-6 rounded-[18px] bg-white p-6 text-center shadow-card">
          <p className="font-semibold">Save a few PGs first</p>
          <Link href="/pgs" className="mt-3 inline-block font-semibold text-primary">
            Find PGs
          </Link>
        </div>
      ) : (
        <VisitPlan
          properties={saved.map(({ property }) => ({
            id: property.id,
            name: property.name,
            slug: property.slug,
            address: property.address || `${property.area.name}, ${property.city.name}`,
            latitude: property.latitude,
            longitude: property.longitude,
            availableBeds: property.availableBeds,
            minRent: property.minRent,
          }))}
        />
      )}
    </div>
  );
}
