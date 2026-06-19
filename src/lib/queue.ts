import { Queue } from 'bullmq';
import { redisConnection } from './redis';

export const QUEUE_NAMES = {
  VAT_SUBMISSION: 'vat-submission',
  CH_FILING: 'ch-filing',
} as const;

export const vatSubmissionQueue = new Queue(QUEUE_NAMES.VAT_SUBMISSION, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 30_000 },
    removeOnComplete: 500,
    removeOnFail: false, // keep failed filing jobs for manual review — never silently drop a tax submission
  },
});

export const chFilingQueue = new Queue(QUEUE_NAMES.CH_FILING, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 30_000 },
    removeOnComplete: 500,
    removeOnFail: false,
  },
});
