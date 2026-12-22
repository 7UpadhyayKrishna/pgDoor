import { prisma } from "@/lib/prisma";
import { requireOwnerPage } from "@/lib/session";
import { OwnerVisitActions } from "@/components/owner/owner-visit-actions";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};

function localInput(date: Date) {
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 16);
}

export default async function OwnerVisitsPage() {
  const user = await requireOwnerPage("/owners/visits");
  if (!user.ownerProfileId) return <p>Complete owner registration first.</p>;

  const visits = await prisma.visit.findMany({
    where: { lead: { ownerId: user.ownerProfileId } },
    include: {
      feedback: true,
      lead: {
        include: {
          seeker: { select: { name: true, phone: true } },
          property: { select: { name: true } },
        },
      },
    },
    orderBy: { scheduledAt: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">Visits</h1>
      <p className="mt-1 text-sm text-muted-foreground">Confirm, reschedule, or complete visit requests.</p>
      {visits.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No visit requests yet.</p> : null}
      <ul className="mt-6 space-y-3">
        {visits.map((visit) => (
          <li key={visit.id} className="rounded-[18px] bg-white p-4 shadow-card">
            <p className="text-xs font-semibold text-primary">{STATUS_LABEL[visit.status] ?? visit.status}</p>
            <p className="mt-1 font-semibold">{visit.lead.seeker.name ?? visit.lead.seeker.phone}</p>
            <p className="text-sm text-muted-foreground">
              {visit.lead.property.name} ·{" "}
              {visit.scheduledAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
            </p>
            <a href={`tel:${visit.lead.seeker.phone}`} className="text-sm font-medium text-primary">
              Call {visit.lead.seeker.phone}
            </a>
            {visit.feedback ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Visitor feedback: listing matched {visit.feedback.matchedListing ? "yes" : "no"} · price matched{" "}
                {visit.feedback.priceMatched ? "yes" : "no"} · would stay {visit.feedback.wouldStay ? "yes" : "no"}
              </p>
            ) : null}
            <OwnerVisitActions
              visitId={visit.id}
              status={visit.status}
              scheduledAt={localInput(visit.scheduledAt)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
