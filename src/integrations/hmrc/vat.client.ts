import axios from 'axios';
import { env } from '../../config/env';
import { buildFraudPreventionHeaders, type ClientDeviceContext } from './fraud-prevention-headers';

export interface VatReturnPayload {
  periodKey: string;
  vatDueSales: number;
  vatDueAcquisitions: number;
  totalVatDue: number;
  vatReclaimedCurrPeriod: number;
  netVatDue: number;
  totalValueSalesExVAT: number;
  totalValuePurchasesExVAT: number;
  totalValueGoodsSuppliedExVAT: number;
  totalAcquisitionsExVAT: number;
  finalised: true;
}

/**
 * Wraps HMRC's VAT (MTD) API. vrn = VAT Registration Number.
 * Docs: https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/vat-api
 */
export function vatClient(accessToken: string, deviceContext: ClientDeviceContext) {
  const http = axios.create({
    baseURL: env.HMRC_API_BASE_URL,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.hmrc.1.0+json',
      ...buildFraudPreventionHeaders(deviceContext),
    },
  });

  return {
    async getObligations(vrn: string, from: string, to: string) {
      const { data } = await http.get(`/organisations/vat/${vrn}/obligations`, {
        params: { from, to },
      });
      return data;
    },

    async submitReturn(vrn: string, payload: VatReturnPayload) {
      const { data } = await http.post(`/organisations/vat/${vrn}/returns`, payload);
      return data as { processingDate: string; paymentIndicator?: string; formBundleNumber: string };
    },

    async getLiabilities(vrn: string, from: string, to: string) {
      const { data } = await http.get(`/organisations/vat/${vrn}/liabilities`, {
        params: { from, to },
      });
      return data;
    },
  };
}
