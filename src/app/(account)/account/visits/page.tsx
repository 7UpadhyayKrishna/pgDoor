import { requireUserPage } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { VisitFeedbackForm } from "@/components/listing/visit-feedback-form";
import { googleMapsPlaceUrl } from "@/lib/maps";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Waiting for owner confirmation",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "Missed",
};

export default async function VisitsPage() {
  const user = await requireUserPage("/account/visits");
  const visits = await prisma.visit.findMany({
    where: { lead: { seekerId: user.id } },
    include: {
      feedback: true,
      lead: {
        include: {
          property: {
            select: { name: true, slug: true, latitude: true, longitude: true, address: true },
          },
        },
      },
    },
    orderBy: { scheduledAt: "desc" },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My visits</h1>
        <Link href="/account/visit-plan" className="text-sm font-semibold text-primary">
          Plan visits from saved PGs
        </Link>
      </div>
      {visits.length === 0 ? (
        <p className="mt-3 text-muted-foreground">No visits yet. Book a visit from a PG page.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {visits.map((visit) => {
            const property = visit.lead.property;
            const canGiveFeedback =
              visit.status !== "CANCELLED" &&
              (visit.status === "COMPLETED" || visit.scheduledAt.getTime() <= Date.now());
            return (
              <li key={visit.id} className="rounded-[18px] bg-white p-4 shadow-card">
                <Link href={`/pg/${property.slug}`} className="font-semibold">
                  {property.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {visit.scheduledAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} ·{" "}
                  {STATUS_LABEL[visit.status] ?? visit.status}
                </p>
                {property.address ? <p className="mt-1 text-sm">{property.address}</p> : null}
                <a
                  href={googleMapsPlaceUrl(property.latitude, property.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm font-medium text-primary"
                >
                  Directions
                </a>
                {canGiveFeedback ? (
                  <VisitFeedbackForm visitId={visit.id} initial={visit.feedback} />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
