ALTER TABLE "Property" ADD COLUMN "monthlyCost" INTEGER NOT NULL DEFAULT 0;

UPDATE "Property"
SET "monthlyCost" = "minRent"
  + COALESCE("maintenanceCharge", 0)
  + CASE
      WHEN "electricityNote" ILIKE '%fixed%' AND "electricityNote" ~ '₹\s*[0-9]'
      THEN COALESCE(NULLIF(regexp_replace(substring("electricityNote" from '₹\s*([0-9,]+)'), ',', '', 'g'), '')::integer, 0)
      ELSE 0
    END;

CREATE INDEX "Property_monthlyCost_idx" ON "Property"("monthlyCost");
