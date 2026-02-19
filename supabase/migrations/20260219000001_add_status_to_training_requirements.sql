-- Add status column to track requirement lifecycle
ALTER TABLE "public"."training_requirements"
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'submitted';

-- Constrain to known statuses
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'training_requirements_status_check'
      AND table_name = 'training_requirements'
  ) THEN
    ALTER TABLE "public"."training_requirements"
      ADD CONSTRAINT "training_requirements_status_check"
      CHECK (status IN ('submitted', 'reviewed', 'matched', 'fulfilled'));
  END IF;
END $$;

COMMENT ON COLUMN "public"."training_requirements"."status" IS
  'Lifecycle status: submitted → reviewed → matched → fulfilled';
