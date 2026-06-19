import { prisma } from '../../lib/prisma';
import type { ConnectionProvider } from '@prisma/client';

// NOTE: tokens should be encrypted at rest in production (e.g. via a KMS-backed
// envelope encryption helper) before being persisted. Plain storage is used
// here only to keep the scaffold readable - do not ship this as-is.

export async function upsertConnection(params: {
  businessId: string;
  provider: ConnectionProvider;
  accessToken: string;
  refreshToken: string;
  scope?: string;
  expiresInSeconds: number;
}) {
  const expiresAt = new Date(Date.now() + params.expiresInSeconds * 1000);
  return prisma.connection.upsert({
    where: { businessId_provider: { businessId: params.businessId, provider: params.provider } },
    create: {
      businessId: params.businessId,
      provider: params.provider,
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      scope: params.scope,
      expiresAt,
      status: 'ACTIVE',
    },
    update: {
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      scope: params.scope,
      expiresAt,
      status: 'ACTIVE',
    },
  });
}

export async function getActiveConnection(businessId: string, provider: ConnectionProvider) {
  const connection = await prisma.connection.findUnique({
    where: { businessId_provider: { businessId, provider } },
  });
  if (!connection || connection.status !== 'ACTIVE') return null;
  return connection;
}
