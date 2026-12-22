import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonOk } from "@/lib/http";
import { requireOwner } from "@/lib/session";
import { HttpError } from "@/lib/rbac";

const schema = z.object({
  title: z.string().trim().min(1).max(60),
  body: z.string().trim().min(1).max(1000),
});

export async function POST(request: Request) {
  try {
    const user = await requireOwner();
    if (!user.ownerProfileId) throw new HttpError(403, "Owner profile required");
    const body = schema.parse(await request.json());
    const count = await prisma.ownerSavedReply.count({ where: { ownerId: user.ownerProfileId } });
    if (count >= 20) throw new HttpError(400, "You can save up to 20 replies");
    const reply = await prisma.ownerSavedReply.create({
      data: { ownerId: user.ownerProfileId, ...body },
    });
    return jsonOk({ reply }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireOwner();
    const id = new URL(request.url).searchParams.get("id");
    if (!id) throw new HttpError(400, "Missing reply");
    await prisma.ownerSavedReply.deleteMany({
      where: { id, ownerId: user.ownerProfileId ?? "" },
    });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
