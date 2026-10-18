import { PrismaClient } from '@prisma/client';

declare global { var __prisma: PrismaClient | undefined; }

const DEFAULT_DATABASE_URL =
  'postgresql://neondb_owner:npg_CgxQF1YN8vSL@ep-delicate-bonus-aod6gdh3.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

function buildDatabaseUrl(): string {
  const baseUrl = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
  if (!baseUrl) throw new Error('DATABASE_URL is not set');
  const provider = process.env.DATABASE_PROVIDER || 'postgresql';
  const poolMax = process.env.DATABASE_POOL_MAX || '10';
  if (provider === 'postgresql') {
    try {
      const url = new URL(baseUrl);
      url.searchParams.set('connection_limit', poolMax);
      url.searchParams.set('pool_timeout', '20');
      return url.toString();
    } catch { return baseUrl; }
  }
  if (provider === 'mysql') {
    try {
      const url = new URL(baseUrl);
      url.searchParams.set('connection_limit', poolMax);
      return url.toString();
    } catch { return baseUrl; }
  }
  return baseUrl;
}

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    datasources: { db: { url: buildDatabaseUrl() } },
    errorFormat: process.env.NODE_ENV === 'development' ? 'pretty' : 'minimal',
  });
}

export const db = globalThis.__prisma ?? createPrismaClient();
if (process.env.NODE_ENV !== 'production') globalThis.__prisma = db;

export async function checkDatabaseHealth() {
  const provider = process.env.DATABASE_PROVIDER || 'postgresql';
  const start = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return { status: 'healthy' as const, provider, latency: Date.now() - start };
  } catch {
    return { status: 'unhealthy' as const, provider, latency: Date.now() - start };
  }
}

let __schemaEnsured = false;
export async function ensureDatabaseSchema() {
  if (__schemaEnsured) return;
  try {
    await db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "admin_mfa_records" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "email" TEXT NOT NULL,
        "totpSecret" TEXT NOT NULL,
        "isSetupDone" BOOLEAN NOT NULL DEFAULT false,
        "lastUsedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "admin_mfa_records_pkey" PRIMARY KEY ("id")
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "admin_mfa_records_userId_key" ON "admin_mfa_records"("userId");

      CREATE TABLE IF NOT EXISTS "admin_otp_challenges" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "email" TEXT NOT NULL,
        "otpHash" TEXT NOT NULL,
        "expiresAt" TIMESTAMP(3) NOT NULL,
        "attempts" INTEGER NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "admin_otp_challenges_pkey" PRIMARY KEY ("id")
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "admin_otp_challenges_userId_key" ON "admin_otp_challenges"("userId");

      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "isAdminPanelUser" BOOLEAN NOT NULL DEFAULT false;

      CREATE TABLE IF NOT EXISTS "admin_panel_access" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "grantedBy" TEXT NOT NULL,
        "grantedByEmail" TEXT NOT NULL,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "notes" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "admin_panel_access_pkey" PRIMARY KEY ("id")
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "admin_panel_access_userId_key" ON "admin_panel_access"("userId");
      CREATE INDEX IF NOT EXISTS "admin_panel_access_userId_idx" ON "admin_panel_access"("userId");

      CREATE TABLE IF NOT EXISTS "admin_permissions" (
        "id" TEXT NOT NULL,
        "accessId" TEXT NOT NULL,
        "module" TEXT NOT NULL,
        "action" TEXT NOT NULL,
        CONSTRAINT "admin_permissions_pkey" PRIMARY KEY ("id")
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "admin_permissions_accessId_module_action_key" ON "admin_permissions"("accessId", "module", "action");
      CREATE INDEX IF NOT EXISTS "admin_permissions_accessId_idx" ON "admin_permissions"("accessId");
    `);
    __schemaEnsured = true;
  } catch {
    // Non-fatal, tables may already exist or relation mode handles it
  }
}

declare global { var __prismaRead: PrismaClient | undefined; }
const readUrl = process.env.DATABASE_URL_READ;
const readClient = readUrl ? new PrismaClient({ datasources: { db: { url: readUrl } }, log: ['error'] }) : null;
export const dbRead = globalThis.__prismaRead ?? readClient ?? db;
if (process.env.NODE_ENV !== 'production' && readClient) globalThis.__prismaRead = readClient;

process.on('beforeExit', async () => {
  await db.$disconnect();
  if (dbRead !== db) await (dbRead as PrismaClient).$disconnect();
});

