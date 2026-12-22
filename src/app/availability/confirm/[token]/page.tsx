import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { readAvailabilityToken } from "@/lib/availability-token";
import { formatUpdatedAt } from "@/lib/format";
import { ConfirmAvailabilityButton } from "./confirm-button";
import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Confirm PG availability",
  robots: { index: false },
};

export default async function ConfirmAvailabilityPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const propertyId = await readAvailabilityToken(token);
  const property = propertyId
    ? await prisma.property.findUnique({
        where: { id: propertyId },
        select: { name: true, availableBeds: true, totalBeds: true, availabilityConfirmedAt: true },
      })
    : null;

  return (
    <main className="min-h-screen bg-canvas">
      <div className="container-pg flex h-16 items-center">
        <Logo />
      </div>
      <div className="container-pg max-w-lg py-10">
        <div className="rounded-[24px] bg-white p-6 shadow-card">
          {!property ? (
            <>
              <h1 className="text-2xl font-bold">This link has expired</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Open your owner dashboard to confirm availability or get a new link.
              </p>
              <Link href="/owners/availability" className="mt-4 inline-block font-semibold text-primary">
                Go to availability
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold">Confirm availability</h1>
              <p className="mt-2 text-lg font-semibold">{property.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {property.availableBeds} of {property.totalBeds} beds free · last confirmed{" "}
                {formatUpdatedAt(property.availabilityConfirmedAt)}
              </p>
              <p className="mt-4 text-sm text-ink/80">
                If the number of free beds has changed, update each bed on the availability page after you log in.
              </p>
              <ConfirmAvailabilityButton token={token} />
              <Link href="/owners/availability" className="mt-4 inline-block text-sm font-semibold text-primary">
                Change bed availability
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
