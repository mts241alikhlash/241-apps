-- CreateIndex
CREATE UNIQUE INDEX "correspondence_signers_single_default_key" ON "correspondence_signers"("is_default") WHERE ("is_default" = true AND "deleted_at" IS NULL);
