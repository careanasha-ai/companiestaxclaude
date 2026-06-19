import { env } from '../config/env';

// BullMQ bundles its own copy of ioredis internally. Passing connection
// options (rather than an ioredis client instance we construct ourselves)
// avoids a type/version mismatch between the two copies of the package.
const url = new URL(env.REDIS_URL);

export const redisConnection = {
  host: url.hostname,
  port: Number(url.port || 6379),
  username: url.username || undefined,
  password: url.password || undefined,
  maxRetriesPerRequest: null,
};
