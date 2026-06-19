import axios from 'axios';
import { env } from '../../config/env';

/**
 * Companies House accounts/confirmation-statement filing is NOT available
 * via the free public-data API key. It requires:
 *   1. Applying for a Companies House test account
 *   2. Building against their Technical Interface Specification (iXBRL)
 *   3. Submitting test filings for review
 *   4. Being issued live "package" credentials once approved
 * See: https://www.gov.uk/government/publications/technical-interface-specifications-for-companies-house-software
 *
 * Once accredited, end users still authorise individual filings via this
 * OAuth 2.0 flow (separate from the public data API key).
 */
const FILING_SCOPES = ['https://api.company-information.service.gov.uk/company/officer-list'];

export function buildCompaniesHouseAuthorizationUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.COMPANIES_HOUSE_FILING_CLIENT_ID ?? '',
    redirect_uri: env.COMPANIES_HOUSE_FILING_REDIRECT_URI ?? '',
    response_type: 'code',
    scope: FILING_SCOPES.join(' '),
    state,
  });
  return `${env.COMPANIES_HOUSE_FILING_BASE_URL}/oauth2/authorise?${params.toString()}`;
}

export interface CompaniesHouseTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export async function exchangeCompaniesHouseAuthCode(code: string): Promise<CompaniesHouseTokenResponse> {
  const { data } = await axios.post(
    `${env.COMPANIES_HOUSE_FILING_BASE_URL}/oauth2/token`,
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: env.COMPANIES_HOUSE_FILING_CLIENT_ID ?? '',
      client_secret: env.COMPANIES_HOUSE_FILING_CLIENT_SECRET ?? '',
      redirect_uri: env.COMPANIES_HOUSE_FILING_REDIRECT_URI ?? '',
    }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );
  return data;
}

/**
 * Placeholder for the actual filing submission call. The real payload is an
 * iXBRL document built against the Technical Interface Specification, sent
 * through the Transactions API as a multi-step envelope. This needs to be
 * filled in once test-account access and the TIS documents are obtained -
 * the exact submission shape isn't publicly documented outside that process.
 */
export async function submitAccountsFiling(_accessToken: string, _ixbrlDocument: Buffer) {
  throw new Error(
    'Not yet implemented - requires Companies House software filing partner accreditation ' +
      'and the Technical Interface Specification for the relevant accounts type.',
  );
}
