import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { createFilingCheckoutSession, requireStripe } from './stripe.client';
import { requireAuth } from '../auth/require-auth';
import { enqueueFiling } from '../filings/filings.service';

const checkoutSchema = z.object({ filingSubmissionId: z.string() });

const PRICE_BY_TYPE: Record<string, string | undefined> = {
  VAT_RETURN: env.STRIPE_PRICE_VAT_SUBMISSION,
  CH_ACCOUNTS: env.STRIPE_PRICE_CH_ACCOUNTS_SUBMISSION,
};

export async function billingRoutes(app: FastifyInstance) {
  app.post('/billing/checkout', { preHandler: requireAuth }, async (req, reply) => {
    const { filingSubmissionId } = checkoutSchema.parse(req.body);
    const filing = await prisma.filingSubmission.findUnique({ where: { id: filingSubmissionId } });
    if (!filing) return reply.code(404).send({ error: 'Filing not found' });

    const priceId = PRICE_BY_TYPE[filing.type];
    if (!priceId) return reply.code(400).send({ error: `No price configured for filing type ${filing.type}` });

    const session = await createFilingCheckoutSession({
      priceId,
      filingSubmissionId,
      successUrl: `${req.headers.origin ?? ''}/filings/${filingSubmissionId}?paid=true`,
      cancelUrl: `${req.headers.origin ?? ''}/filings/${filingSubmissionId}?paid=false`,
    });

    return reply.send({ checkoutUrl: session.url });
  });

  // Stripe requires the raw body for signature verification - register this
  // route with `config: { rawBody: true }` or an equivalent raw-body plugin
  // in app.ts before relying on this handler.
  app.post('/billing/webhook', { config: { rawBody: true } }, async (req, reply) => {
    const signature = req.headers['stripe-signature'];
    if (!signature || !env.STRIPE_WEBHOOK_SECRET) {
      return reply.code(400).send({ error: 'Missing Stripe signature or webhook secret' });
    }

    const event = requireStripe().webhooks.constructEvent(
      req.rawBody as string | Buffer,
      signature as string,
      env.STRIPE_WEBHOOK_SECRET,
    );

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as { metadata?: { filingSubmissionId?: string }; payment_intent?: string };
      const filingSubmissionId = session.metadata?.filingSubmissionId;
      if (filingSubmissionId) {
        await prisma.filingSubmission.update({
          where: { id: filingSubmissionId },
          data: { status: 'QUEUED', paidAt: new Date() },
        });
        await prisma.usageEvent.upsert({
          where: { filingSubmissionId },
          create: {
            filingSubmissionId,
            amountPence: 0, // backfilled from the Stripe line item in a follow-up pass
            paid: true,
            stripePaymentIntentId: session.payment_intent,
          },
          update: { paid: true, stripePaymentIntentId: session.payment_intent },
        });
        await enqueueFiling(filingSubmissionId);
      }
    }

    return reply.send({ received: true });
  });
}
