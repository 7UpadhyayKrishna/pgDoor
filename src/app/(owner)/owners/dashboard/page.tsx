import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireOwnerPage } from "@/lib/session";
import { leadCounts } from "@/modules/leads";
import { confirmAvailability } from "@/modules/inventory";
import { ownerPerformance } from "@/modules/owner-insights";
import { Button } from "@/components/ui/button";
import { LAUNCH_DATE_LABEL } from "@/lib/launch";
import { isPrelaunchForViewer } from "@/lib/launch-server";

export const dynamic = "force-dynamic";

export default async function OwnerDashboardPage() {
  const user = await requireOwnerPage("/owners/dashboard");
  if (!user.ownerProfileId) {
    return (
      <div className="rounded-[24px] bg-white p-6 text-center shadow-card sm:p-10">
        <h1 className="text-2xl font-bold text-ink">Set up your owner profile</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          List your first PG to create your owner profile. It&apos;s free and takes about 5 minutes.
        </p>
        <Button asChild className="mt-5">
          <Link href="/owners/register">List your PG</Link>
        </Button>
      </div>
    );
  }
  const ownerId = user.ownerProfileId;
  const prelaunch = await isPrelaunchForViewer();
  const performance = await ownerPerformance(ownerId);
  const [properties, leads, counts] = await Promise.all([
    prisma.property.findMany({ where: { ownerId } }),
    prelaunch
      ? Promise.resolve([])
      : prisma.lead.findMany({
          where: { ownerId },
          include: { property: true, seeker: true },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
    prelaunch ? Promise.resolve({ total: 0, high: 0 }) : leadCounts(ownerId),
  ]);

  const availableBeds = properties.reduce((sum, p) => sum + p.availableBeds, 0);
  const underReview = properties.filter((p) => p.status === "PENDING_REVIEW").length;
  const stale = properties.filter(
    (p) => Date.now() - p.availabilityConfirmedAt.getTime() > 3 * 24 * 60 * 60 * 1000,
  );

  const stats: [string, number][] = prelaunch
    ? [
        ["Your PGs", properties.length],
        ["Under review", underReview],
        ["Available beds", availableBeds],
      ]
    : [
        ["Active PGs", properties.length],
        ["Available beds", availableBeds],
        ["New leads", counts.total],
        ["High intent", counts.high],
      ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Hello, {user.name ?? "there"}</h1>
        <Button asChild>
          <Link href="/owners/register">+ Add PG</Link>
        </Button>
      </div>
      {prelaunch ? (
        <div className="mt-6 flex gap-3 rounded-[18px] bg-primary-soft p-4">
          <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="font-semibold text-ink">pgDoor goes live for tenants on {LAUNCH_DATE_LABEL}.</p>
            <p className="mt-1 text-sm text-ink/70">
              Keep your rent, available beds and photos up to date so your PG is ready on day one.
              Enquiries will show up here after launch.
            </p>
          </div>
        </div>
      ) : null}
      {properties.length === 0 ? (
        <div className="mt-6 rounded-[18px] bg-white p-6 text-center shadow-card">
          <p className="font-semibold">You haven&apos;t listed a PG yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">It takes about 5 minutes and it&apos;s free.</p>
          <Button asChild className="mt-4">
            <Link href="/owners/register">List your PG</Link>
          </Button>
        </div>
      ) : null}
      <div className={`mt-6 grid gap-3 sm:grid-cols-2 ${prelaunch ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-[18px] bg-white p-4 shadow-card">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      {!prelaunch && stale.length ? (
        <div className="mt-6 rounded-[18px] bg-primary-soft p-4">
          <p className="font-semibold">Your PG availability hasn&apos;t been updated in 3 days.</p>
          <form
            className="mt-3"
            action={async () => {
              "use server";
              await confirmAvailability(stale[0].id);
            }}
          >
            <Button type="submit">Update availability</Button>
          </form>
        </div>
      ) : null}
      {properties.some((p) => p.commuteBadges.length) ? (
        <section className="mt-6 rounded-[18px] bg-white p-4 shadow-card">
          <h2 className="font-semibold">Commute appeal</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {properties.map((p) =>
              p.commuteBadges.length ? (
                <li key={p.id}>
                  <span className="font-medium">{p.name}:</span> {p.commuteBadges.join(" · ")}
                </li>
              ) : null,
            )}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Demand insights and rent comparisons are indications, not a recommendation to raise rent.
          </p>
        </section>
      ) : null}
      {performance.length ? (
        <section className="mt-6 rounded-[18px] bg-white p-4 shadow-card">
          <h2 className="font-semibold">Performance of your PGs</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Enquiries, contact clicks, visits and nearby searches are from the last 30 days. Views are all-time.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">PG</th>
                  <th className="py-2 pr-3 font-medium">Views</th>
                  <th className="py-2 pr-3 font-medium">Enquiries</th>
                  <th className="py-2 pr-3 font-medium">Contact clicks</th>
                  <th className="py-2 pr-3 font-medium">Visits</th>
                  <th className="py-2 font-medium">Searches near this PG</th>
                </tr>
              </thead>
              <tbody>
                {performance.map((row) => (
                  <tr key={row.propertyId} className="border-t border-border">
                    <td className="py-2 pr-3">
                      <span className="font-medium">{row.name}</span>
                      <span className="block text-xs text-muted-foreground">{row.area}</span>
                    </td>
                    <td className="py-2 pr-3">{row.views}</td>
                    <td className="py-2 pr-3">{row.enquiries}</td>
                    <td className="py-2 pr-3">{row.contactClicks}</td>
                    <td className="py-2 pr-3">{row.visits}</td>
                    <td className="py-2">{row.localSearches}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {leads.length ? (
        <ul className="mt-6 space-y-3">
          {leads.map((lead) => (
            <li key={lead.id} className="rounded-[18px] bg-white p-4 text-sm shadow-card">
              <span className="font-semibold">{lead.seeker.name ?? lead.seeker.phone}</span> ·{" "}
              {lead.property.name} · {lead.intentScore}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
