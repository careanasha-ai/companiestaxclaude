import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../auth/require-auth';
import { createDraftFiling, getFiling } from './filings.service';
import { prisma } from '../../lib/prisma';

const createFilingSchema = z.object({
  businessId: z.string(),
  type: z.enum(['VAT_RETURN', 'CH_ACCOUNTS', 'CH_CONFIRMATION_STATEMENT', 'CT600']),
  payload: z.record(z.unknown()),
});

export async function filingsRoutes(app: FastifyInstance) {
  app.post('/filings', { preHandler: requireAuth }, async (req, reply) => {
    const body = createFilingSchema.parse(req.body);
    const business = await prisma.business.findFirst({
      where: { id: body.businessId, userId: req.userId! },
    });
    if (!business) return reply.code(404).send({ error: 'Business not found' });

    const filing = await createDraftFiling(body.businessId, body.type, body.payload);
    // Client should follow up with POST /billing/checkout using filing.id to
    // obtain a Stripe checkout URL - the filing only gets queued once paid.
    return reply.code(201).send(filing);
  });

  app.get('/filings/:id', { preHandler: requireAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const filing = await getFiling(id);
    if (!filing) return reply.code(404).send({ error: 'Filing not found' });
    return filing;
  });
}
