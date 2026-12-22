import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { HttpError } from "@/lib/rbac";
import { confirmAvailability } from "@/modules/inventory";
import { readAvailabilityToken } from "@/lib/availability-token";

const schema = z.object({
  token: z.string().min(10),
  availableBeds: z.number().int().min(0).optional(),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const propertyId = await readAvailabilityToken(body.token);
    if (!propertyId) throw new HttpError(400, "This confirmation link has expired. Ask for a new link.");
    const property = await prisma.property.findUnique({ where: { id: propertyId }, select: { id: true } });
    if (!property) throw new HttpError(404, "PG not found");
    await confirmAvailability(propertyId);
    await prisma.availabilityReminder.updateMany({
      where: { propertyId, respondedAt: null },
      data: { respondedAt: new Date() },
    });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
