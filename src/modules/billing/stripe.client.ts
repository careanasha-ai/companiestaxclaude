import Stripe from 'stripe';
import { env } from '../../config/env';

export const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' })
  : null;

export function requireStripe(): Stripe {
  if (!stripe) throw new Error('STRIPE_SECRET_KEY is not configured');
  return stripe;
}

export async function createFilingCheckoutSession(params: {
  priceId: string;
  filingSubmissionId: string;
  successUrl: string;
  cancelUrl: string;
}) {
  const session = await requireStripe().checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price: params.priceId, quantity: 1 }],
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    metadata: { filingSubmissionId: params.filingSubmissionId },
  });
  return session;
}
