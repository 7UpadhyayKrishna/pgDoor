import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { requireOwner } from "@/lib/session";
import { HttpError } from "@/lib/rbac";

const schema = z.object({
  reply: z.string().trim().min(1, "Write a reply").max(1000),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireOwner();
    const { id } = await params;
    const { reply } = schema.parse(await request.json());
    const review = await prisma.review.findUnique({
      where: { id },
      include: { property: { select: { ownerId: true } } },
    });
    if (!review) throw new HttpError(404, "Review not found");
    if (user.role !== "ADMIN" && review.property.ownerId !== user.ownerProfileId) {
      throw new HttpError(403, "Only the owner of this PG can reply");
    }
    const updated = await prisma.review.update({
      where: { id },
      data: { ownerReply: reply, ownerRepliedAt: new Date() },
    });
    return jsonOk({ review: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
