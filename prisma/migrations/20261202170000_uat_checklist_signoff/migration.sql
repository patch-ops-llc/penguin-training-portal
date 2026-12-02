-- CreateTable
CREATE TABLE "UatChecklistSignoff" (
    "id" TEXT NOT NULL,
    "tenantSlug" TEXT NOT NULL,
    "itemKey" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorUserId" TEXT,
    "actorName" TEXT NOT NULL,

    CONSTRAINT "UatChecklistSignoff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UatChecklistSignoff_actorUserId_idx" ON "UatChecklistSignoff"("actorUserId");

-- CreateIndex
CREATE UNIQUE INDEX "UatChecklistSignoff_tenantSlug_itemKey_key" ON "UatChecklistSignoff"("tenantSlug", "itemKey");

-- AddForeignKey
ALTER TABLE "UatChecklistSignoff" ADD CONSTRAINT "UatChecklistSignoff_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
