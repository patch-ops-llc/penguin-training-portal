-- CreateEnum
CREATE TYPE "GoLiveApprover" AS ENUM ('ZACH', 'PHIL', 'ADOLFO');

-- CreateTable
CREATE TABLE "GoLiveApproval" (
    "id" TEXT NOT NULL,
    "itemKey" TEXT NOT NULL,
    "approver" "GoLiveApprover" NOT NULL,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorUserId" TEXT,

    CONSTRAINT "GoLiveApproval_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GoLiveApproval_actorUserId_idx" ON "GoLiveApproval"("actorUserId");

-- CreateIndex
CREATE UNIQUE INDEX "GoLiveApproval_itemKey_approver_key" ON "GoLiveApproval"("itemKey", "approver");

-- AddForeignKey
ALTER TABLE "GoLiveApproval" ADD CONSTRAINT "GoLiveApproval_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
