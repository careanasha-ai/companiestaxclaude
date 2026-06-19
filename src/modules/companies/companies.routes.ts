import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  getCompanyProfile,
  getFilingHistory,
  getOfficers,
  getUpcomingDeadlines,
  searchCompanies,
} from '../../integrations/companies-house/public-data.client';

const companyNumberParams = z.object({ companyNumber: z.string().min(1) });
const searchQuery = z.object({ q: z.string().min(1) });

/**
 * All routes here are free, unauthenticated lookups - this is the free
 * "data" tier described in the product plan. No payment gating belongs here.
 */
export async function companiesRoutes(app: FastifyInstance) {
  app.get('/companies/search', async (req) => {
    const { q } = searchQuery.parse(req.query);
    return searchCompanies(q);
  });

  app.get('/companies/:companyNumber', async (req) => {
    const { companyNumber } = companyNumberParams.parse(req.params);
    return getCompanyProfile(companyNumber);
  });

  app.get('/companies/:companyNumber/filing-history', async (req) => {
    const { companyNumber } = companyNumberParams.parse(req.params);
    return getFilingHistory(companyNumber);
  });

  app.get('/companies/:companyNumber/officers', async (req) => {
    const { companyNumber } = companyNumberParams.parse(req.params);
    return getOfficers(companyNumber);
  });

  app.get('/companies/:companyNumber/deadlines', async (req) => {
    const { companyNumber } = companyNumberParams.parse(req.params);
    return getUpcomingDeadlines(companyNumber);
  });
}
