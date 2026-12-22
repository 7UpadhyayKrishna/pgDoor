import {
  BedStatus,
  type Prisma,
  type RoomSharingType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bedsPerSharing } from "@/lib/utils";
import { minKnownDeposit } from "@/lib/format";
import { monthlyCost } from "@/lib/monthly-cost";
import { notifyWatchersIfReopened } from "@/modules/availability-watch";

export type RoomSpec = {
  sharingType: RoomSharingType;
  rent: number;
  deposit: number | null;
  roomCount: number;
  availableBeds: number;
};

function bedLabels(count: number) {
  return Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));
}

export async function generateFromCounts(
  propertyId: string,
  specs: RoomSpec[],
  client: Prisma.TransactionClient | typeof prisma = prisma,
) {
  for (const spec of specs) {
    const perRoom = bedsPerSharing(spec.sharingType);
    const totalBeds = spec.roomCount * perRoom;
    const available = Math.min(Math.max(spec.availableBeds, 0), totalBeds);

    const roomType = await client.roomType.upsert({
      where: {
        propertyId_sharingType: {
          propertyId,
          sharingType: spec.sharingType,
        },
      },
      update: {
        rent: spec.rent,
        deposit: spec.deposit,
        totalBeds,
        availableBeds: available,
      },
      create: {
        propertyId,
        sharingType: spec.sharingType,
        rent: spec.rent,
        deposit: spec.deposit,
        totalBeds,
        availableBeds: available,
      },
    });

    // Beds cascade-delete with their room.
    await client.room.deleteMany({ where: { roomTypeId: roomType.id } });
    if (spec.roomCount <= 0) continue;

    const rooms = await client.room.createManyAndReturn({
      data: Array.from({ length: spec.roomCount }, (_, i) => ({
        propertyId,
        roomTypeId: roomType.id,
        name: `Room ${i + 1}`,
        totalBeds: perRoom,
      })),
      select: { id: true, name: true },
    });
    const roomIdByName = new Map(rooms.map((room) => [room.name, room.id]));

    let remainingAvailable = available;
    const beds: Prisma.BedCreateManyInput[] = [];
    for (let i = 0; i < spec.roomCount; i += 1) {
      const roomId = roomIdByName.get(`Room ${i + 1}`)!;
      for (const label of bedLabels(perRoom)) {
        const status: BedStatus =
          remainingAvailable > 0 ? BedStatus.AVAILABLE : BedStatus.OCCUPIED;
        if (status === BedStatus.AVAILABLE) remainingAvailable -= 1;
        beds.push({ roomId, label, status });
      }
    }
    await client.bed.createMany({ data: beds });
  }

  return syncDenormalized(propertyId, client);
}

export async function syncDenormalized(
  propertyId: string,
  client: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const roomTypes = await client.roomType.findMany({
    where: { propertyId },
    include: {
      rooms: { include: { beds: true } },
    },
  });

  let totalBeds = 0;
  let availableBeds = 0;
  let minRent = Number.POSITIVE_INFINITY;
  const minDeposit = minKnownDeposit(roomTypes.map((rt) => rt.deposit));

  for (const rt of roomTypes) {
    const beds = rt.rooms.flatMap((room) => room.beds);
    const available = beds.filter((bed) => bed.status === "AVAILABLE").length;
    totalBeds += beds.length;
    availableBeds += available;
    if (rt.rent < minRent) minRent = rt.rent;
    if (rt.totalBeds !== beds.length || rt.availableBeds !== available) {
      await client.roomType.update({
        where: { id: rt.id },
        data: { totalBeds: beds.length, availableBeds: available },
      });
    }
  }

  const before = await client.property.findUnique({
    where: { id: propertyId },
    select: { availableBeds: true, maintenanceCharge: true, electricityNote: true },
  });
  const rent = Number.isFinite(minRent) ? minRent : 0;
  const updated = await client.property.update({
    where: { id: propertyId },
    data: {
      totalBeds,
      availableBeds,
      minRent: rent,
      monthlyCost: monthlyCost({
        rent,
        maintenanceCharge: before?.maintenanceCharge,
        electricityNote: before?.electricityNote,
      }).total,
      minDeposit,
      availabilityUpdatedAt: new Date(),
    },
  });
  if (before && updated.status === "PUBLISHED") {
    await notifyWatchersIfReopened(updated, before.availableBeds, client);
  }
  return updated;
}

export async function confirmAvailability(propertyId: string) {
  return prisma.property.update({
    where: { id: propertyId },
    data: {
      availabilityConfirmedAt: new Date(),
    },
  });
}

export async function setBedStatus(bedId: string, status: BedStatus) {
  const bed = await prisma.bed.update({
    where: { id: bedId },
    data: { status },
    include: { room: true },
  });
  await syncDenormalized(bed.room.propertyId);
  return bed;
}

export function isStale(confirmedAt: Date, days = 3) {
  return Date.now() - confirmedAt.getTime() > days * 24 * 60 * 60 * 1000;
}
