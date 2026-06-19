import { prisma } from '../../lib/prisma';
import { vatSubmissionQueue, chFilingQueue } from '../../lib/queue';
import type { FilingType } from '@prisma/client';

export async function createDraftFiling(businessId: string, type: FilingType, payload: unknown) {
  return prisma.filingSubmission.create({
    data: { businessId, type, payload: payload as object, status: 'AWAITING_PAYMENT' },
  });
}

/**
 * Called once payment is confirmed (see billing.routes.ts webhook handler).
 * Routes the job to the correct queue based on filing type.
 */
export async function enqueueFiling(filingSubmissionId: string) {
  const filing = await prisma.filingSubmission.findUnique({ where: { id: filingSubmissionId } });
  if (!filing) throw new Error(`Filing ${filingSubmissionId} not found`);

  if (filing.type === 'VAT_RETURN') {
    await vatSubmissionQueue.add('submit-vat-return', { filingSubmissionId });
  } else if (filing.type === 'CH_ACCOUNTS' || filing.type === 'CH_CONFIRMATION_STATEMENT') {
    await chFilingQueue.add('submit-ch-filing', { filingSubmissionId });
  } else {
    throw new Error(`No queue configured for filing type ${filing.type}`);
  }
}

export async function getFiling(filingSubmissionId: string) {
  return prisma.filingSubmission.findUnique({ where: { id: filingSubmissionId } });
}
