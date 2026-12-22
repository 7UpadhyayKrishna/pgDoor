import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { requireOwner } from "@/lib/session";
import { HttpError } from "@/lib/rbac";

const schema = z.object({
  action: z.enum(["CONFIRM", "RESCHEDULE", "COMPLETE", "CANCEL", "NO_SHOW"]),
  scheduledAt: z.string().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireOwner();
    const { id } = await params;
    const body = schema.parse(await request.json());
    const visit = await prisma.visit.findUnique({
      where: { id },
      include: { lead: { select: { ownerId: true } } },
    });
    if (!visit) throw new HttpError(404, "Visit not found");
    if (user.role !== "ADMIN" && visit.lead.ownerId !== user.ownerProfileId) {
      throw new HttpError(403, "Not your visit");
    }

    let status = visit.status;
    let scheduledAt = visit.scheduledAt;
    if (body.action === "CONFIRM") status = "CONFIRMED";
    if (body.action === "COMPLETE") status = "COMPLETED";
    if (body.action === "CANCEL") status = "CANCELLED";
    if (body.action === "NO_SHOW") status = "NO_SHOW";
    if (body.action === "RESCHEDULE") {
      const next = new Date(body.scheduledAt ?? "");
      if (Number.isNaN(next.getTime())) throw new HttpError(400, "Pick a valid time");
      if (next.getTime() <= Date.now()) throw new HttpError(400, "New visit time must be in the future");
      scheduledAt = next;
      status = "CONFIRMED";
    }

    const updated = await prisma.visit.update({
      where: { id },
      data: { status, scheduledAt },
    });
    return jsonOk({ visit: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
