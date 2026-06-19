import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyRawBody from 'fastify-raw-body';
import { authRoutes } from './modules/auth/auth.routes';
import { companiesRoutes } from './modules/companies/companies.routes';
import { connectionsRoutes } from './modules/connections/connections.routes';
import { filingsRoutes } from './modules/filings/filings.routes';
import { billingRoutes } from './modules/billing/billing.routes';

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });
  await app.register(helmet);
  await app.register(fastifyRawBody, {
    field: 'rawBody',
    global: false,
    runFirst: true,
  });

  app.get('/health', async () => ({ status: 'ok' }));

  await app.register(authRoutes);
  await app.register(companiesRoutes); // free tier - no payment gating
  await app.register(connectionsRoutes);
  await app.register(filingsRoutes);
  await app.register(billingRoutes);

  return app;
}
