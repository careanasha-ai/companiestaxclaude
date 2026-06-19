import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { requireAuth } from '../auth/require-auth';
import { buildHmrcAuthorizationUrl, exchangeHmrcAuthCode } from '../../integrations/hmrc/oauth.client';
import {
  buildCompaniesHouseAuthorizationUrl,
  exchangeCompaniesHouseAuthCode,
} from '../../integrations/companies-house/filing-oauth.client';
import { upsertConnection } from './connections.service';
import { prisma } from '../../lib/prisma';

const businessIdQuery = z.object({ businessId: z.string() });

// In-memory state store keyed by oauth `state` -> businessId. Swap for Redis
// before running more than one server instance.
const pendingStates = new Map<string, string>();

async function assertBusinessOwnedByUser(businessId: string, userId: string) {
  const business = await prisma.business.findFirst({ where: { id: businessId, userId } });
  if (!business) throw new Error('Business not found or not owned by this user');
  return business;
}

export async function connectionsRoutes(app: FastifyInstance) {
  app.get('/connections/hmrc/start', { preHandler: requireAuth }, async (req, reply) => {
    const { businessId } = businessIdQuery.parse(req.query);
    await assertBusinessOwnedByUser(businessId, req.userId!);

    const state = randomUUID();
    pendingStates.set(state, businessId);
    return reply.redirect(buildHmrcAuthorizationUrl(state));
  });

  app.get('/connections/hmrc/callback', async (req, reply) => {
    const { code, state } = req.query as { code?: string; state?: string };
    const businessId = state ? pendingStates.get(state) : undefined;
    if (!code || !businessId) return reply.code(400).send({ error: 'Invalid OAuth callback' });
    pendingStates.delete(state!);

    const tokens = await exchangeHmrcAuthCode(code);
    await upsertConnection({
      businessId,
      provider: 'HMRC_VAT',
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      scope: tokens.scope,
      expiresInSeconds: tokens.expires_in,
    });
    return reply.send({ connected: true, provider: 'HMRC_VAT' });
  });

  app.get('/connections/companies-house/start', { preHandler: requireAuth }, async (req, reply) => {
    const { businessId } = businessIdQuery.parse(req.query);
    await assertBusinessOwnedByUser(businessId, req.userId!);

    const state = randomUUID();
    pendingStates.set(state, businessId);
    return reply.redirect(buildCompaniesHouseAuthorizationUrl(state));
  });

  app.get('/connections/companies-house/callback', async (req, reply) => {
    const { code, state } = req.query as { code?: string; state?: string };
    const businessId = state ? pendingStates.get(state) : undefined;
    if (!code || !businessId) return reply.code(400).send({ error: 'Invalid OAuth callback' });
    pendingStates.delete(state!);

    const tokens = await exchangeCompaniesHouseAuthCode(code);
    await upsertConnection({
      businessId,
      provider: 'COMPANIES_HOUSE_FILING',
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresInSeconds: tokens.expires_in,
    });
    return reply.send({ connected: true, provider: 'COMPANIES_HOUSE_FILING' });
  });
}
