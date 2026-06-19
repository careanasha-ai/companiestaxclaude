import { z } from 'zod';
import 'dotenv/config';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),

  COMPANIES_HOUSE_API_KEY: z.string().optional(),

  COMPANIES_HOUSE_FILING_CLIENT_ID: z.string().optional(),
  COMPANIES_HOUSE_FILING_CLIENT_SECRET: z.string().optional(),
  COMPANIES_HOUSE_FILING_REDIRECT_URI: z.string().optional(),
  COMPANIES_HOUSE_FILING_BASE_URL: z.string().default('https://identity.company-information.service.gov.uk'),

  HMRC_CLIENT_ID: z.string().optional(),
  HMRC_CLIENT_SECRET: z.string().optional(),
  HMRC_REDIRECT_URI: z.string().optional(),
  HMRC_API_BASE_URL: z.string().default('https://test-api.service.hmrc.gov.uk'),
  HMRC_VENDOR_VERSION: z.string().default('0.1.0'),
  HMRC_VENDOR_PRODUCT_NAME: z.string().default('uk-compliance-platform'),

  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_VAT_SUBMISSION: z.string().optional(),
  STRIPE_PRICE_CH_ACCOUNTS_SUBMISSION: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);
