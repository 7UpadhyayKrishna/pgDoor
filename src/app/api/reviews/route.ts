import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { HttpError } from "@/lib/rbac";

const createSchema = z.object({
  propertyId: z.string(),
  overall: z.number().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
  cleanliness: z.number().min(1).max(5),
  food: z.number().min(1).max(5),
  location: z.number().min(1).max(5),
  management: z.number().min(1).max(5),
  value: z.number().min(1).max(5),
  commute: z.number().min(1).max(5).optional(),
  safety: z.number().min(1).max(5).optional(),
  owner: z.number().min(1).max(5).optional(),
  depositReturned: z.boolean().nullable().optional(),
});

async function refreshRating(propertyId: string) {
  const agg = await prisma.review.aggregate({
    where: { propertyId, verifiedStay: true },
    _avg: { overall: true },
    _count: true,
  });
  await prisma.property.update({
    where: { id: propertyId },
    data: { ratingAvg: agg._avg.overall ?? 0, reviewCount: agg._count },
  });
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createSchema.parse(await request.json());

    const property = await prisma.property.findUnique({
      where: { id: body.propertyId },
      select: { id: true, status: true },
    });
    if (!property || property.status !== "PUBLISHED") throw new HttpError(404, "PG not found");

    const [joined, visit, feedback] = await Promise.all([
      prisma.lead.findFirst({
        where: { seekerId: user.id, propertyId: body.propertyId, status: "JOINED" },
        select: { id: true },
      }),
      prisma.visit.findFirst({
        where: {
          status: "COMPLETED",
          lead: { seekerId: user.id, propertyId: body.propertyId },
        },
        select: { id: true },
      }),
      prisma.visitFeedback.findFirst({
        where: { userId: user.id, propertyId: body.propertyId },
        select: { id: true },
      }),
    ]);

    const verifiedStay = Boolean(joined);
    const visitedOnly = !verifiedStay && Boolean(visit || feedback);
    if (!verifiedStay && !visitedOnly) {
      throw new HttpError(403, "Reviews can be left after you visit this PG or after the owner confirms you moved in.");
    }

    const scores = {
      cleanliness: body.cleanliness,
      food: body.food,
      location: body.location,
      management: body.management,
      value: body.value,
      commute: body.commute ?? 0,
      safety: body.safety ?? 0,
      owner: body.owner ?? 0,
    };

    const review = await prisma.review.upsert({
      where: { userId_propertyId: { userId: user.id, propertyId: body.propertyId } },
      update: {
        overall: body.overall,
        comment: body.comment,
        verifiedStay,
        visitedOnly,
        depositReturned: body.depositReturned ?? null,
        scores: { upsert: { create: scores, update: scores } },
      },
      create: {
        userId: user.id,
        propertyId: body.propertyId,
        overall: body.overall,
        comment: body.comment,
        verifiedStay,
        visitedOnly,
        depositReturned: body.depositReturned ?? null,
        scores: { create: scores },
      },
    });

    await refreshRating(body.propertyId);
    return jsonOk({ review, verifiedStay });
  } catch (error) {
    return handleRouteError(error);
  }
}
