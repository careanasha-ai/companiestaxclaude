import type { Job } from 'bullmq';
import { prisma } from '../lib/prisma';
import { getActiveConnection } from '../modules/connections/connections.service';
import { vatClient, type VatReturnPayload } from '../integrations/hmrc/vat.client';
import { refreshHmrcToken } from '../integrations/hmrc/oauth.client';

export interface VatSubmissionJobData {
  filingSubmissionId: string;
}

export async function processVatSubmissionJob(job: Job<VatSubmissionJobData>) {
  const { filingSubmissionId } = job.data;

  const filing = await prisma.filingSubmission.findUnique({ where: { id: filingSubmissionId } });
  if (!filing) throw new Error(`Filing ${filingSubmissionId} not found`);

  await prisma.filingSubmission.update({ where: { id: filing.id }, data: { status: 'SUBMITTING' } });

  const connection = await getActiveConnection(filing.businessId, 'HMRC_VAT');
  if (!connection?.accessToken || !connection.refreshToken) {
    await prisma.filingSubmission.update({
      where: { id: filing.id },
      data: { status: 'FAILED', errorDetail: 'No active HMRC VAT connection for this business' },
    });
    throw new Error('No active HMRC VAT connection');
  }

  const business = await prisma.business.findUniqueOrThrow({ where: { id: filing.businessId } });
  if (!business.vatNumber) {
    await prisma.filingSubmission.update({
      where: { id: filing.id },
      data: { status: 'FAILED', errorDetail: 'Business has no VAT registration number on file' },
    });
    throw new Error('Missing VAT number');
  }

  try {
    // Token refresh - HMRC access tokens are short-lived (typically 4 hours).
    const refreshed = await refreshHmrcToken(connection.refreshToken);

    // Device context for fraud prevention headers should be captured from the
    // end user's browser session at submission time and threaded through here,
    // not hardcoded. Placeholder values shown for scaffold purposes only.
    const client = vatClient(refreshed.access_token, {
      deviceId: 'replace-with-persisted-device-id',
      userAgent: 'uk-compliance-platform/0.1.0',
      ipAddress: '0.0.0.0',
    });

    const result = await client.submitReturn(business.vatNumber, filing.payload as unknown as VatReturnPayload);

    await prisma.filingSubmission.update({
      where: { id: filing.id },
      data: {
        status: 'SUBMITTED',
        externalRef: result.formBundleNumber,
        submittedAt: new Date(),
        completedAt: new Date(),
      },
    });
  } catch (err) {
    await prisma.filingSubmission.update({
      where: { id: filing.id },
      data: { status: 'FAILED', errorDetail: err instanceof Error ? err.message : 'Unknown error' },
    });
    throw err; // let BullMQ's retry/backoff policy handle re-attempts
  }
}
