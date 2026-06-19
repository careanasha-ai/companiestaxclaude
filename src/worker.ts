import { Worker } from 'bullmq';
import { redisConnection } from './lib/redis';
import { QUEUE_NAMES } from './lib/queue';
import { processVatSubmissionJob } from './jobs/vat-submission.job';
import { processChFilingJob } from './jobs/ch-filing.job';

const vatWorker = new Worker(QUEUE_NAMES.VAT_SUBMISSION, processVatSubmissionJob, {
  connection: redisConnection,
  concurrency: 5,
});

const chWorker = new Worker(QUEUE_NAMES.CH_FILING, processChFilingJob, {
  connection: redisConnection,
  concurrency: 5,
});

for (const worker of [vatWorker, chWorker]) {
  worker.on('completed', (job) => console.log(`[${worker.name}] completed job ${job.id}`));
  worker.on('failed', (job, err) => console.error(`[${worker.name}] job ${job?.id} failed:`, err.message));
}

console.log('Worker process started, listening for filing submission jobs...');
