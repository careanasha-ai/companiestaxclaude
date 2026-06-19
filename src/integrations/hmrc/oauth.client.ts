import axios from 'axios';
import { env } from '../../config/env';

/**
 * HMRC OAuth 2.0 - "user-restricted" endpoints (VAT, Income Tax, CT) use the
 * authorization code grant: the business signs in with their own HMRC
 * Government Gateway credentials and grants this app the relevant scope.
 * We never see or store their Gateway password - only the resulting tokens.
 *
 * Sandbox works immediately once you register an application on the HMRC
 * Developer Hub. Swapping HMRC_API_BASE_URL to the production host requires
 * the Production Approvals Checklist to have been signed off by HMRC.
 */
const VAT_SCOPE = 'write:vat read:vat';

export function buildHmrcAuthorizationUrl(state: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: env.HMRC_CLIENT_ID ?? '',
    scope: VAT_SCOPE,
    redirect_uri: env.HMRC_REDIRECT_URI ?? '',
    state,
  });
  return `${env.HMRC_API_BASE_URL}/oauth/authorize?${params.toString()}`;
}

export interface HmrcTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export async function exchangeHmrcAuthCode(code: string): Promise<HmrcTokenResponse> {
  const { data } = await axios.post(
    `${env.HMRC_API_BASE_URL}/oauth/token`,
    new URLSearchParams({
      client_id: env.HMRC_CLIENT_ID ?? '',
      client_secret: env.HMRC_CLIENT_SECRET ?? '',
      grant_type: 'authorization_code',
      redirect_uri: env.HMRC_REDIRECT_URI ?? '',
      code,
    }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );
  return data;
}

export async function refreshHmrcToken(refreshToken: string): Promise<HmrcTokenResponse> {
  const { data } = await axios.post(
    `${env.HMRC_API_BASE_URL}/oauth/token`,
    new URLSearchParams({
      client_id: env.HMRC_CLIENT_ID ?? '',
      client_secret: env.HMRC_CLIENT_SECRET ?? '',
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );
  return data;
}
