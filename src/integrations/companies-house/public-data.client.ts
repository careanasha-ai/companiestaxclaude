import axios, { type AxiosInstance } from 'axios';
import { env } from '../../config/env';

const BASE_URL = 'https://api.company-information.service.gov.uk';

/**
 * Companies House Public Data API.
 * Free, read-only, no accreditation required - just register for an API key at
 * https://developer.company-information.service.gov.uk
 *
 * Auth: HTTP Basic, with the API key as the username and an empty password.
 */
function client(): AxiosInstance {
  if (!env.COMPANIES_HOUSE_API_KEY) {
    throw new Error('COMPANIES_HOUSE_API_KEY is not configured');
  }
  return axios.create({
    baseURL: BASE_URL,
    auth: { username: env.COMPANIES_HOUSE_API_KEY, password: '' },
  });
}

export interface CompanyProfile {
  company_number: string;
  company_name: string;
  company_status: string;
  type: string;
  date_of_creation?: string;
  registered_office_address?: Record<string, string>;
  sic_codes?: string[];
  accounts?: {
    next_due?: string;
    next_made_up_to?: string;
    overdue?: boolean;
  };
  confirmation_statement?: {
    next_due?: string;
    overdue?: boolean;
  };
}

export async function searchCompanies(query: string, itemsPerPage = 10) {
  const { data } = await client().get('/search/companies', {
    params: { q: query, items_per_page: itemsPerPage },
  });
  return data;
}

export async function getCompanyProfile(companyNumber: string): Promise<CompanyProfile> {
  const { data } = await client().get(`/company/${companyNumber}`);
  return data;
}

export async function getFilingHistory(companyNumber: string) {
  const { data } = await client().get(`/company/${companyNumber}/filing-history`);
  return data;
}

export async function getOfficers(companyNumber: string) {
  const { data } = await client().get(`/company/${companyNumber}/officers`);
  return data;
}

/**
 * Convenience helper for the free "upcoming deadlines" dashboard feature -
 * surfaces accounts and confirmation statement due dates from the profile.
 */
export async function getUpcomingDeadlines(companyNumber: string) {
  const profile = await getCompanyProfile(companyNumber);
  return {
    companyNumber,
    companyName: profile.company_name,
    accountsNextDue: profile.accounts?.next_due ?? null,
    accountsOverdue: profile.accounts?.overdue ?? false,
    confirmationStatementNextDue: profile.confirmation_statement?.next_due ?? null,
    confirmationStatementOverdue: profile.confirmation_statement?.overdue ?? false,
  };
}
