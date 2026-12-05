ALTER TYPE "MediaUsageKind" ADD VALUE 'PROFILE';

CREATE TABLE "portal_school_profiles" (
    "id" UUID NOT NULL,
    "key" VARCHAR(40) NOT NULL,
    "published" JSONB,
    "draft" JSONB,
    "published_at" TIMESTAMPTZ,
    "published_by_id" UUID,
    "draft_updated_at" TIMESTAMPTZ,
    "draft_updated_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portal_school_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "portal_school_profiles_key_key" ON "portal_school_profiles"("key");

ALTER TABLE "portal_media_usages" ADD COLUMN "profile_id" UUID;

CREATE INDEX "portal_media_usages_profile_id_idx" ON "portal_media_usages"("profile_id");

ALTER TABLE "portal_media_usages" ADD CONSTRAINT "portal_media_usages_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "portal_school_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
