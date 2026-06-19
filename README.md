# UK Compliance Platform

Cloud-based platform for UK Companies House and HMRC compliance: free company
data lookups, plus paid VAT (MTD) and Companies House accounts/confirmation
statement filing submissions. Built for individual businesses filing on their
own behalf (each business authorises its own HMRC/Companies House account via
OAuth — this platform never acts as a registered HMRC agent).

See `ROADMAP.md` for the phased build plan and the external accreditation
steps this depends on.

## Stack

- **API**: Node.js + TypeScript + Fastify
- **DB**: PostgreSQL + Prisma
- **Queue**: Redis + BullMQ (filing submissions are async — acknowledged,
  processed, then polled/webhooked for status)
- **Billing**: Stripe (per-filing payment, gates job enqueueing)
- **Deploy**: Railway (two services from this repo: `web` and `worker`)

## Project layout

```
src/
  config/        env validation
  lib/           prisma, redis connection config, bullmq queues
  modules/
    auth/        register/login, JWT
    companies/   FREE TIER — Companies House public data lookups
    connections/ OAuth flows for HMRC + Companies House filing
    filings/     create draft filings, enqueue once paid
    billing/     Stripe checkout + webhook
  integrations/
    companies-house/  public-data.client.ts (free), filing-oauth.client.ts (accredited)
    hmrc/              oauth.client.ts, vat.client.ts, fraud-prevention-headers.ts
    accounting/        Xero/QuickBooks/Sage — stubs, phase 3
    ecommerce/         Shopify/WooCommerce/eBay — stubs, phase 3
  jobs/          BullMQ job processors, run in the worker process
prisma/schema.prisma
```

## Local development

```bash
cp .env.example .env          # fill in at least COMPANIES_HOUSE_API_KEY to start
docker compose up -d          # postgres + redis
npm install
npm run prisma:migrate:dev
npm run dev                   # web server on :3000
npm run dev:worker            # separate terminal — job processor
```

The free tier works immediately with just a Companies House API key
(register at https://developer.company-information.service.gov.uk — instant,
no approval process). Everything under `/connections/*` and the filing
submission flow needs the accreditation steps in `ROADMAP.md` completed
first.

## Deploying to Railway

This repo is designed to become **two Railway services** pointing at the
same GitHub repo:

1. **web** — build command from `railway.json` (default), start command
   `npm run prisma:migrate && npm run start`
2. **worker** — same repo, override the start command to `npm run start:worker`
   in the Railway service settings, no need for a separate `railway.json`

Add a Railway Postgres and Redis plugin, then copy their connection strings
into `DATABASE_URL` and `REDIS_URL` on both services. Add the rest of the
`.env.example` variables as they become available (Companies House key first,
then HMRC/Stripe once accredited).

## Security notes

- OAuth access/refresh tokens are stored in the `Connection` table as plain
  strings in this scaffold for readability. **Encrypt them at rest** (e.g.
  envelope encryption via a KMS) before handling real customer credentials.
- Stripe webhook signature verification requires the raw request body — this
  is already wired up via `fastify-raw-body` on the `/billing/webhook` route.
  Don't remove that.
- HMRC's fraud-prevention headers are a legal requirement, not an optional
  nicety — see `src/integrations/hmrc/fraud-prevention-headers.ts`. Several
  fields need real browser/device data passed through from the client, not
  the placeholder values currently in the job processor.
