import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { requireOwner } from "@/lib/session";
import { HttpError } from "@/lib/rbac";

const schema = z.object({
  status: z.enum(["NEW", "CONTACTED", "VISIT_SCHEDULED", "JOINED", "CLOSED"]),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ leadId: string }> }) {
  try {
    const user = await requireOwner();
    const { leadId } = await params;
    const { status } = schema.parse(await request.json());
    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new HttpError(404, "Lead not found");
    if (user.role !== "ADMIN" && lead.ownerId !== user.ownerProfileId) throw new HttpError(403, "Not your lead");

    const updated = await prisma.lead.update({ where: { id: leadId }, data: { status } });

    if (status !== "JOINED" && lead.status === "JOINED") {
      const stillJoined = await prisma.lead.findFirst({
        where: { seekerId: lead.seekerId, propertyId: lead.propertyId, status: "JOINED" },
        select: { id: true },
      });
      if (!stillJoined) {
        const [visit, feedback] = await Promise.all([
          prisma.visit.findFirst({
            where: { status: "COMPLETED", lead: { seekerId: lead.seekerId, propertyId: lead.propertyId } },
            select: { id: true },
          }),
          prisma.visitFeedback.findFirst({
            where: { userId: lead.seekerId, propertyId: lead.propertyId },
            select: { id: true },
          }),
        ]);
        await prisma.review.updateMany({
          where: { userId: lead.seekerId, propertyId: lead.propertyId },
          data: { verifiedStay: false, visitedOnly: Boolean(visit || feedback) },
        });
        const agg = await prisma.review.aggregate({
          where: { propertyId: lead.propertyId, verifiedStay: true },
          _avg: { overall: true },
          _count: true,
        });
        await prisma.property.update({
          where: { id: lead.propertyId },
          data: { ratingAvg: agg._avg.overall ?? 0, reviewCount: agg._count },
        });
      }
    }

    if (status === "JOINED") {
      await prisma.review.updateMany({
        where: { userId: lead.seekerId, propertyId: lead.propertyId },
        data: { verifiedStay: true, visitedOnly: false },
      });
      const agg = await prisma.review.aggregate({
        where: { propertyId: lead.propertyId, verifiedStay: true },
        _avg: { overall: true },
        _count: true,
      });
      await prisma.property.update({
        where: { id: lead.propertyId },
        data: { ratingAvg: agg._avg.overall ?? 0, reviewCount: agg._count },
      });
    }

    return jsonOk({ lead: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
