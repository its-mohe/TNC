-- Add occupation column to training_requirements table
ALTER TABLE "public"."training_requirements"
  ADD COLUMN IF NOT EXISTS "occupation" TEXT;

COMMENT ON COLUMN "public"."training_requirements"."occupation" IS 'The occupation or job role associated with this training requirement';
