import type { Job } from 'bullmq';
import { prisma } from '../lib/prisma';

export interface ChFilingJobData {
  filingSubmissionId: string;
}

/**
 * Stub pending Companies House software filing partner accreditation - see
 * src/integrations/companies-house/filing-oauth.client.ts for the
 * accreditation steps this is blocked on. Wire up the real iXBRL submission
 * once test-account access and the Technical Interface Specification are in
 * hand.
 */
export async function processChFilingJob(job: Job<ChFilingJobData>) {
  const { filingSubmissionId } = job.data;
  await prisma.filingSubmission.update({
    where: { id: filingSubmissionId },
    data: {
      status: 'FAILED',
      errorDetail: 'Companies House filing submission not yet implemented - pending accreditation',
    },
  });
  throw new Error('Companies House filing submission not yet implemented');
}
