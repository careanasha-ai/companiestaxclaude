import { env } from './config/env';
import { buildApp } from './app';

async function main() {
  const app = await buildApp();
  await app.listen({ port: env.PORT, host: '0.0.0.0' });
  app.log.info(`API listening on port ${env.PORT}`);
}

main().catch((err) => {
  console.error('Fatal startup error', err);
  process.exit(1);
});
