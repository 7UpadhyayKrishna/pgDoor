import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { HttpError } from "@/lib/rbac";

const schema = z.object({
  matchedListing: z.boolean(),
  priceMatched: z.boolean(),
  wouldStay: z.boolean(),
  comment: z.string().trim().max(1000).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = schema.parse(await request.json());
    const visit = await prisma.visit.findUnique({
      where: { id },
      include: { lead: { select: { seekerId: true, propertyId: true } } },
    });
    if (!visit || visit.lead.seekerId !== user.id) throw new HttpError(404, "Visit not found");
    if (visit.status === "CANCELLED") throw new HttpError(400, "This visit was cancelled");
    if (visit.scheduledAt.getTime() > Date.now() && visit.status !== "COMPLETED") {
      throw new HttpError(400, "You can share feedback after the visit time");
    }

    const feedback = await prisma.visitFeedback.upsert({
      where: { visitId: id },
      update: body,
      create: {
        visitId: id,
        userId: user.id,
        propertyId: visit.lead.propertyId,
        ...body,
      },
    });

    if (visit.status !== "COMPLETED") {
      await prisma.visit.update({ where: { id }, data: { status: "COMPLETED" } });
    }

    const mismatches = await prisma.visitFeedback.count({
      where: {
        propertyId: visit.lead.propertyId,
        OR: [{ matchedListing: false }, { priceMatched: false }],
      },
    });
    if (mismatches >= 2) {
      await prisma.property.update({
        where: { id: visit.lead.propertyId },
        data: { needsReview: true },
      });
      const open = await prisma.report.findFirst({
        where: {
          propertyId: visit.lead.propertyId,
          status: { in: ["OPEN", "REVIEWING"] },
          details: { startsWith: "Visit feedback:" },
        },
      });
      if (!open) {
        await prisma.report.create({
          data: {
            propertyId: visit.lead.propertyId,
            reason: !body.priceMatched ? "WRONG_PRICE" : "OTHER",
            details: `Visit feedback: ${mismatches} visitors said the PG or its price did not match the listing.`,
            status: "OPEN",
          },
        });
      }
    }

    return jsonOk({ feedback });
  } catch (error) {
    return handleRouteError(error);
  }
}
