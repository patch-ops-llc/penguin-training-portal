-- CreateEnum
CREATE TYPE "ContextCategory" AS ENUM ('WORKSPACE_OVERVIEW', 'PIPELINE_STAGE_RULE', 'CUSTOM_OBJECT_SCHEMA', 'PROPERTY_DEFINITION', 'QUOTING_PLAYBOOK', 'GUARDRAIL_RULE', 'ASSOCIATION_RULE', 'WORKFLOW_AUTOMATION', 'GLOSSARY_TERM');

-- CreateEnum
CREATE TYPE "ContextSource" AS ENUM ('SEEDED', 'MANUAL', 'HUBSPOT_SYNC', 'SOP_DRAFT');

-- CreateEnum
CREATE TYPE "SopDraftStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "McpAuthMethod" AS ENUM ('OAUTH', 'API_KEY', 'SESSION');

-- CreateTable
CREATE TABLE "ContextEntry" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" "ContextCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "contentMarkdown" TEXT NOT NULL DEFAULT '',
    "structuredData" JSONB,
    "division" TEXT,
    "roleScope" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "hubspotObjectType" TEXT,
    "hubspotInternalId" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source" "ContextSource" NOT NULL DEFAULT 'SEEDED',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "adminEdited" BOOLEAN NOT NULL DEFAULT false,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContextEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpPromptTemplate" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "division" TEXT,
    "roleScope" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "argumentsSchema" JSONB NOT NULL,
    "templateBody" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "adminEdited" BOOLEAN NOT NULL DEFAULT false,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "McpPromptTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpApiKey" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "keyPrefix" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "scopes" TEXT[],
    "divisionScope" TEXT,
    "expiresAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "McpApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpOAuthClient" (
    "id" TEXT NOT NULL,
    "clientSecretHash" TEXT,
    "clientName" TEXT NOT NULL,
    "redirectUris" TEXT[],
    "grantTypes" TEXT[],
    "tokenEndpointAuthMethod" TEXT NOT NULL DEFAULT 'none',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "McpOAuthClient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpOAuthCode" (
    "id" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "redirectUri" TEXT NOT NULL,
    "scopes" TEXT[],
    "codeChallenge" TEXT NOT NULL,
    "codeChallengeMethod" TEXT NOT NULL DEFAULT 'S256',
    "resource" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "McpOAuthCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpOAuthToken" (
    "id" TEXT NOT NULL,
    "accessTokenHash" TEXT NOT NULL,
    "refreshTokenHash" TEXT,
    "clientId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "scopes" TEXT[],
    "divisionScope" TEXT,
    "accessExpiresAt" TIMESTAMP(3) NOT NULL,
    "refreshExpiresAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "McpOAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubSpotConnection" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hubId" TEXT,
    "portalName" TEXT,
    "authType" TEXT NOT NULL,
    "encryptedAccessToken" TEXT NOT NULL,
    "encryptedRefreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "syncEnabled" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncedAt" TIMESTAMP(3),
    "lastSyncStatus" TEXT,
    "lastSyncError" TEXT,
    "lastSyncSummary" JSONB,
    "connectedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubSpotConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpQueryLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "authMethod" "McpAuthMethod" NOT NULL,
    "clientName" TEXT,
    "toolName" TEXT NOT NULL,
    "queryText" TEXT,
    "division" TEXT,
    "hubspotObjectType" TEXT,
    "resultCount" INTEGER NOT NULL DEFAULT 0,
    "zeroHit" BOOLEAN NOT NULL DEFAULT false,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "McpQueryLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SopDraft" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "proposedByUserId" TEXT,
    "sourceQueryLogId" TEXT,
    "title" TEXT NOT NULL,
    "slug" TEXT,
    "targetCategory" "ContextCategory" NOT NULL,
    "division" TEXT,
    "hubspotObjectType" TEXT,
    "proposedSummary" TEXT,
    "proposedMarkdown" TEXT NOT NULL,
    "proposedStructuredData" JSONB,
    "rationale" TEXT,
    "status" "SopDraftStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewedByUserId" TEXT,
    "reviewNotes" TEXT,
    "publishedContextEntryId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SopDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContextEntry_tenantId_slug_key" ON "ContextEntry"("tenantId", "slug");

-- CreateIndex
CREATE INDEX "ContextEntry_tenantId_category_idx" ON "ContextEntry"("tenantId", "category");

-- CreateIndex
CREATE INDEX "ContextEntry_tenantId_division_idx" ON "ContextEntry"("tenantId", "division");

-- CreateIndex
CREATE INDEX "ContextEntry_tenantId_hubspotObjectType_idx" ON "ContextEntry"("tenantId", "hubspotObjectType");

-- CreateIndex
CREATE UNIQUE INDEX "McpPromptTemplate_tenantId_slug_key" ON "McpPromptTemplate"("tenantId", "slug");

-- CreateIndex
CREATE INDEX "McpPromptTemplate_tenantId_division_idx" ON "McpPromptTemplate"("tenantId", "division");

-- CreateIndex
CREATE UNIQUE INDEX "McpApiKey_keyHash_key" ON "McpApiKey"("keyHash");

-- CreateIndex
CREATE INDEX "McpApiKey_tenantId_idx" ON "McpApiKey"("tenantId");

-- CreateIndex
CREATE INDEX "McpApiKey_userId_idx" ON "McpApiKey"("userId");

-- CreateIndex
CREATE INDEX "McpApiKey_keyPrefix_idx" ON "McpApiKey"("keyPrefix");

-- CreateIndex
CREATE UNIQUE INDEX "McpOAuthCode_codeHash_key" ON "McpOAuthCode"("codeHash");

-- CreateIndex
CREATE INDEX "McpOAuthCode_clientId_idx" ON "McpOAuthCode"("clientId");

-- CreateIndex
CREATE INDEX "McpOAuthCode_expiresAt_idx" ON "McpOAuthCode"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "McpOAuthToken_accessTokenHash_key" ON "McpOAuthToken"("accessTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "McpOAuthToken_refreshTokenHash_key" ON "McpOAuthToken"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "McpOAuthToken_clientId_idx" ON "McpOAuthToken"("clientId");

-- CreateIndex
CREATE INDEX "McpOAuthToken_userId_idx" ON "McpOAuthToken"("userId");

-- CreateIndex
CREATE INDEX "McpOAuthToken_tenantId_idx" ON "McpOAuthToken"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "HubSpotConnection_tenantId_key" ON "HubSpotConnection"("tenantId");

-- CreateIndex
CREATE INDEX "McpQueryLog_tenantId_createdAt_idx" ON "McpQueryLog"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "McpQueryLog_tenantId_zeroHit_idx" ON "McpQueryLog"("tenantId", "zeroHit");

-- CreateIndex
CREATE INDEX "SopDraft_tenantId_status_idx" ON "SopDraft"("tenantId", "status");

-- CreateIndex
CREATE INDEX "SopDraft_tenantId_createdAt_idx" ON "SopDraft"("tenantId", "createdAt");

-- AddForeignKey
ALTER TABLE "ContextEntry" ADD CONSTRAINT "ContextEntry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContextEntry" ADD CONSTRAINT "ContextEntry_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpPromptTemplate" ADD CONSTRAINT "McpPromptTemplate_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpPromptTemplate" ADD CONSTRAINT "McpPromptTemplate_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpApiKey" ADD CONSTRAINT "McpApiKey_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpApiKey" ADD CONSTRAINT "McpApiKey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpOAuthCode" ADD CONSTRAINT "McpOAuthCode_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "McpOAuthClient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpQueryLog" ADD CONSTRAINT "McpQueryLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SopDraft" ADD CONSTRAINT "SopDraft_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SopDraft" ADD CONSTRAINT "SopDraft_proposedByUserId_fkey" FOREIGN KEY ("proposedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SopDraft" ADD CONSTRAINT "SopDraft_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SopDraft" ADD CONSTRAINT "SopDraft_publishedContextEntryId_fkey" FOREIGN KEY ("publishedContextEntryId") REFERENCES "ContextEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubSpotConnection" ADD CONSTRAINT "HubSpotConnection_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;