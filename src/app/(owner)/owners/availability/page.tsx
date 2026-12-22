import { requireOwnerPage } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { formatUpdatedAt } from "@/lib/format";
import { SHARING_LABEL } from "@/lib/constants";
import { BedAvailability } from "@/components/owner/bed-availability";
import { signAvailabilityToken } from "@/lib/availability-token";
import { siteUrl } from "@/lib/site";
import { isStale } from "@/modules/inventory";

export const dynamic = "force-dynamic";

export default async function OwnerAvailabilityPage() {
  const user = await requireOwnerPage("/owners/availability");
  if (!user.ownerProfileId) {
    return <p>Complete owner registration first.</p>;
  }
  const properties = await prisma.property.findMany({
    where: { ownerId: user.ownerProfileId },
    include: {
      rooms: {
        include: { beds: { orderBy: { label: "asc" } }, roomType: true },
        orderBy: { name: "asc" },
      },
    },
  });

  const links = await Promise.all(
    properties.map(async (property) => `${siteUrl()}/availability/confirm/${await signAvailabilityToken(property.id)}`),
  );

  return (
    <div>
      <h1 className="text-2xl font-bold">Availability</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Tap each bed to mark it free, occupied or reserved. Seekers see when you last confirmed vacancies.
      </p>
      <div className="mt-6 space-y-6">
        {properties.map((property, index) => {
          const upcoming = property.rooms
            .flatMap((room) => room.beds)
            .filter((bed) => bed.status !== "AVAILABLE" && bed.availableFrom)
            .sort((a, b) => a.availableFrom!.getTime() - b.availableFrom!.getTime());
          const link = links[index];
          return (
            <section key={property.id} className="rounded-[18px] bg-white p-5 shadow-card">
              <p className="font-semibold">{property.name}</p>
              <p className={`text-sm ${isStale(property.availabilityConfirmedAt) ? "text-amber-700" : "text-muted-foreground"}`}>
                {property.availableBeds} beds open · confirmed {formatUpdatedAt(property.availabilityConfirmedAt)}
                {isStale(property.availabilityConfirmedAt) ? " · please confirm again" : ""}
              </p>
              {upcoming.length ? (
                <p className="mt-2 text-sm text-ink">
                  Upcoming vacancies:{" "}
                  {upcoming
                    .map(
                      (bed) =>
                        `Bed ${bed.label} from ${bed.availableFrom!.toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          timeZone: "Asia/Kolkata",
                        })}`,
                    )
                    .join(", ")}
                </p>
              ) : null}
              <div className="mt-4">
                <BedAvailability
                  propertyId={property.id}
                  confirmLink={link}
                  whatsappText={`Please confirm bed availability for ${property.name} on pgDoor: ${link}`}
                  rooms={property.rooms.map((room) => ({
                    id: room.id,
                    name: room.name,
                    sharing: SHARING_LABEL[room.roomType.sharingType] ?? room.roomType.sharingType,
                    beds: room.beds.map((bed) => ({
                      id: bed.id,
                      label: bed.label,
                      status: bed.status,
                      availableFrom: bed.availableFrom
                        ? new Date(bed.availableFrom.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10)
                        : null,
                    })),
                  }))}
                />
              </div>
            </section>
          );
        })}
        {properties.length === 0 ? <p className="text-sm text-muted-foreground">List a PG to manage its beds.</p> : null}
      </div>
    </div>
  );
}
