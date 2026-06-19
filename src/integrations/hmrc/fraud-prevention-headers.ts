import { randomUUID } from 'crypto';
import { env } from '../../config/env';

/**
 * HMRC requires "fraud prevention headers" (Gov-Client-* / Gov-Vendor-*) on
 * every API call by law. HMRC monitors these to protect taxpayer data and
 * will reject submissions, or revoke production credentials, if headers are
 * missing or invalid. See: https://developer.service.hmrc.gov.uk/guides/fraud-prevention/
 *
 * This is a minimal server-side implementation. Several Gov-Client-* headers
 * (device id, screens, browser plugins, timezone) genuinely require data
 * from the end user's browser/device - those must be collected client-side
 * and passed through to this server, not fabricated here.
 */
export interface ClientDeviceContext {
  deviceId: string;
  userAgent: string;
  ipAddress: string;
  timezone?: string; // e.g. "UTC+00:00"
}

export function buildFraudPreventionHeaders(ctx: ClientDeviceContext): Record<string, string> {
  return {
    'Gov-Client-Connection-Method': 'WEB_APP_VIA_SERVER',
    'Gov-Client-Device-ID': ctx.deviceId,
    'Gov-Client-User-IDs': 'os=user',
    'Gov-Client-Timezone': ctx.timezone ?? 'UTC+00:00',
    'Gov-Client-Local-IPs': ctx.ipAddress,
    'Gov-Client-User-Agent': ctx.userAgent,
    'Gov-Vendor-Version': `uk-compliance-platform=${env.HMRC_VENDOR_VERSION}`,
    'Gov-Vendor-Product-Name': env.HMRC_VENDOR_PRODUCT_NAME,
    'Gov-Vendor-Request-ID': randomUUID(),
  };
}
