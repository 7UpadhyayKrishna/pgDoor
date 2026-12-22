import Link from "next/link";
import { requireOwnerPage } from "@/lib/session";
import { listOwnerLeads } from "@/modules/leads";
import { MOVE_IN_LABEL } from "@/lib/constants";
import { formatDeposit, formatGateTime, formatInr } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ChatSheet } from "@/components/listing/chat-sheet";
import { LeadStatusSelect, SavedReplies } from "@/components/owner/lead-controls";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/site";
import { isPrelaunchForViewer } from "@/lib/launch-server";

export const dynamic = "force-dynamic";

const ORDER: Record<string, number> = {
  NEW: 0,
  CONTACTED: 1,
  VISIT_SCHEDULED: 2,
  JOINED: 3,
  CLOSED: 4,
};

export default async function OwnerLeadsPage() {
  const user = await requireOwnerPage("/owners/leads");
  if (!user.ownerProfileId) {
    return <p>Complete owner registration first.</p>;
  }
  const [leads, properties, replies, prelaunch] = await Promise.all([
    listOwnerLeads(user.ownerProfileId),
    prisma.property.findMany({
      where: { ownerId: user.ownerProfileId },
      include: {
        roomTypes: { orderBy: { rent: "asc" } },
        area: true,
        city: true,
        photos: { orderBy: { sortOrder: "asc" }, take: 1 },
      },
    }),
    prisma.ownerSavedReply.findMany({
      where: { ownerId: user.ownerProfileId },
      orderBy: { createdAt: "asc" },
    }),
    isPrelaunchForViewer(),
  ]);

  const sorted = [...leads].sort((a, b) => {
    const diff = (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9);
    if (diff) return diff;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const first = properties[0];
  const defaults = first
    ? [
        {
          title: "Rent and what it covers",
          body: `Hi, ${first.name} starts from ${formatInr(first.minRent)} per month. Deposit: ${formatDeposit(first.minDeposit)}.${
            first.maintenanceCharge ? ` Maintenance: ${formatInr(first.maintenanceCharge)} per month.` : ""
          } Food ${first.foodIncluded ? "is included" : "is not included"}. Electricity: ${first.electricityNote ?? "as per meter"}.`,
        },
        {
          title: "House rules",
          body: `Gate closes: ${formatGateTime(first.gateClosingTime)}. Visitors ${first.visitorsAllowed ? "allowed" : "not allowed"}. Notice period: ${
            first.noticePeriodDays ?? 0
          } days.${first.lockInMonths ? ` Lock-in: ${first.lockInMonths} months.` : ""}`,
        },
        {
          title: "Location",
          body: `${first.name} is at ${first.address}, ${first.area.name}, ${first.city.name}. Listing: ${siteUrl()}/pg/${first.slug}`,
        },
        {
          title: "Visit time",
          body: "You can visit the PG to see the room. Please tell me a day and time that suits you, and I will confirm.",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Leads</h1>
        <p className="mt-1 text-sm text-muted-foreground">New enquiries that have not been answered appear first.</p>
      </div>

      {prelaunch ? (
        <p className="rounded-[18px] bg-primary-soft p-4 text-sm">Enquiries from tenants will appear here after launch.</p>
      ) : null}

      <section className="rounded-[18px] bg-white p-4 shadow-card">
        <h2 className="font-semibold">Share vacancies on WhatsApp</h2>
        <ul className="mt-3 space-y-2">
          {properties.map((property) => {
            const rooms = property.roomTypes
              .map((room) => `${room.sharingType.toLowerCase()} ${formatInr(room.rent)} (${room.availableBeds} free)`)
              .join(", ");
            const photo = property.photos[0]?.url;
            const text = [
              `${property.name} · ${property.area.name}, ${property.city.name}`,
              ...(photo ? [`Photo: ${photo.startsWith("http") ? photo : `${siteUrl()}${photo}`}`] : []),
              `${property.availableBeds} of ${property.totalBeds} beds free`,
              rooms,
              `${siteUrl()}/pg/${property.slug}`,
            ].join("\n");
            return (
              <li key={property.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-sm">
                <span>
                  <span className="font-medium">{property.name}</span> · {property.availableBeds} beds free
                </span>
                <Button asChild size="sm" variant="outline">
                  <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
                    Share vacancy card
                  </a>
                </Button>
              </li>
            );
          })}
        </ul>
      </section>

      <ul className="space-y-3">
        {sorted.map((lead) => {
          const tel = lead.seeker.phone.replace(/\D/g, "");
          const wa = tel.startsWith("91") ? tel : `91${tel.slice(-10)}`;
          const nextVisit = lead.visits
            .filter((visit) => visit.status === "REQUESTED" || visit.status === "CONFIRMED")
            .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime())[0];
          return (
            <li key={lead.id} className="rounded-[18px] bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-primary">
                    {lead.status === "NEW" ? "Unanswered · " : ""}
                    {lead.intentScore === "HIGH" ? "High intent" : lead.intentScore === "MEDIUM" ? "Medium" : "Low"}
                  </p>
                  <p className="mt-1 font-semibold">{lead.seeker.name ?? lead.seeker.phone}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {lead.property.name} · Move-in: {MOVE_IN_LABEL[lead.moveInWindow]}
                    {lead.budget ? ` · Budget: ${formatInr(lead.budget)}` : ""}
                    {lead.roomPreference ? ` · Room: ${lead.roomPreference}` : ""}
                    {lead.phoneVerified ? " · Phone verified ✓" : ""}
                  </p>
                  {nextVisit ? (
                    <p className="mt-1 text-sm">
                      Visit: {nextVisit.scheduledAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} ·{" "}
                      <Link href="/owners/visits" className="text-primary">
                        Manage visits
                      </Link>
                    </p>
                  ) : null}
                </div>
                <div className="w-44">
                  <LeadStatusSelect leadId={lead.id} status={lead.status} />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <ChatSheet
                  leadId={lead.id}
                  title={`Chat · ${lead.seeker.name ?? lead.seeker.phone}`}
                  triggerLabel="Chat"
                  triggerVariant="default"
                />
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${lead.seeker.phone}`}>Call</a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
                    WhatsApp
                  </a>
                </Button>
              </div>
            </li>
          );
        })}
        {sorted.length === 0 && !prelaunch ? (
          <li className="text-sm text-muted-foreground">No enquiries yet.</li>
        ) : null}
      </ul>

      <SavedReplies
        replies={replies.map((reply) => ({ id: reply.id, title: reply.title, body: reply.body }))}
        defaults={defaults}
      />
    </div>
  );
}
