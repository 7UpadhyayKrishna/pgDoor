-- AlterEnum
ALTER TYPE "LeadStatus" ADD VALUE IF NOT EXISTS 'JOINED';

-- CreateEnum
CREATE TYPE "PhotoCategory" AS ENUM ('BEDROOM', 'BATHROOM', 'KITCHEN', 'ENTRANCE', 'COMMON', 'OTHER');

-- CreateEnum
CREATE TYPE "PhotoSource" AS ENUM ('OWNER', 'PGDOOR');

-- AlterTable
ALTER TABLE "Property" ADD COLUMN "foodCharge" INTEGER,
ADD COLUMN "oneTimeCharge" INTEGER,
ADD COLUMN "depositRefundDays" INTEGER,
ADD COLUMN "depositRefundTerms" TEXT,
ADD COLUMN "needsReview" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Bed" ADD COLUMN "availableFrom" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Photo" ADD COLUMN "category" "PhotoCategory" NOT NULL DEFAULT 'OTHER',
ADD COLUMN "sharingType" "RoomSharingType",
ADD COLUMN "source" "PhotoSource" NOT NULL DEFAULT 'OWNER',
ADD COLUMN "uploadedAt" TIMESTAMP(3);

CREATE INDEX "Photo_propertyId_idx" ON "Photo"("propertyId");

-- AlterTable
ALTER TABLE "Review" ADD COLUMN "visitedOnly" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "depositReturned" BOOLEAN,
ADD COLUMN "ownerReply" TEXT,
ADD COLUMN "ownerRepliedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "VisitFeedback" (
    "id" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "matchedListing" BOOLEAN NOT NULL,
    "priceMatched" BOOLEAN NOT NULL,
    "wouldStay" BOOLEAN NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OwnerSavedReply" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OwnerSavedReply_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchEvent" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT,
    "citySlug" TEXT,
    "areaSlug" TEXT,
    "destLat" DOUBLE PRECISION,
    "destLng" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SearchEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VisitFeedback_visitId_key" ON "VisitFeedback"("visitId");
CREATE INDEX "VisitFeedback_propertyId_idx" ON "VisitFeedback"("propertyId");
CREATE INDEX "OwnerSavedReply_ownerId_idx" ON "OwnerSavedReply"("ownerId");
CREATE INDEX "SearchEvent_createdAt_idx" ON "SearchEvent"("createdAt");
CREATE INDEX "SearchEvent_citySlug_areaSlug_idx" ON "SearchEvent"("citySlug", "areaSlug");

ALTER TABLE "VisitFeedback" ADD CONSTRAINT "VisitFeedback_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VisitFeedback" ADD CONSTRAINT "VisitFeedback_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OwnerSavedReply" ADD CONSTRAINT "OwnerSavedReply_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "OwnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SearchEvent" ADD CONSTRAINT "SearchEvent_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;
