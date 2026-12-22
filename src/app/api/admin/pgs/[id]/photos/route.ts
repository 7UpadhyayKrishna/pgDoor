import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { requireAdmin } from "@/lib/session";
import { HttpError } from "@/lib/rbac";

const schema = z.object({
  photoId: z.string(),
  source: z.enum(["OWNER", "PGDOOR"]).optional(),
  category: z.enum(["BEDROOM", "BATHROOM", "KITCHEN", "ENTRANCE", "COMMON", "OTHER"]).optional(),
  sharingType: z.enum(["SINGLE", "DOUBLE", "TRIPLE", "FOUR"]).nullable().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = schema.parse(await request.json());
    const photo = await prisma.photo.findUnique({ where: { id: body.photoId } });
    if (!photo || photo.propertyId !== id) throw new HttpError(404, "Photo not found");
    const updated = await prisma.photo.update({
      where: { id: body.photoId },
      data: {
        ...(body.source ? { source: body.source } : {}),
        ...(body.category ? { category: body.category } : {}),
        ...(body.sharingType !== undefined ? { sharingType: body.sharingType } : {}),
        ...(body.source === "PGDOOR" ? { uploadedAt: photo.uploadedAt ?? new Date() } : {}),
      },
    });
    return jsonOk({ photo: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
