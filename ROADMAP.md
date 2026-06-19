# Roadmap

## Phase 0 — Foundations (this scaffold)
- [x] Auth (register/login, JWT)
- [x] Companies House free-tier lookups (search, profile, filing history,
      officers, upcoming deadlines)
- [x] Data model: User, Business, Connection, FilingSubmission, UsageEvent
- [x] OAuth connection flow skeletons (HMRC, Companies House filing)
- [x] Stripe checkout + webhook → enqueue job on payment
- [x] BullMQ queues + worker process skeleton
- [ ] Encrypt OAuth tokens at rest (KMS-backed envelope encryption)
- [ ] Rate limiting on free-tier endpoints (Companies House public API has
      its own rate limits you'll inherit)
- [ ] Structured audit log table (who submitted what, when, with what
      external reference) — needed before handling real filings

## Phase 1 — Launch the free tier
- [ ] Frontend: company search, dashboard, filing deadline reminders
      (email/SMS) — no accreditation needed, can ship immediately
- [ ] Basic usage analytics to validate demand before sinking time into
      accreditation

## Phase 2 — VAT (MTD) submissions — DO THIS APPLICATION TODAY
External dependency, apply now since it gates everything:
- [ ] Register an application on the HMRC Developer Hub
      (https://developer.service.hmrc.gov.uk) — sandbox access is instant
- [ ] Build and test against the VAT (MTD) API in sandbox
      (https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/vat-api)
- [ ] Implement real fraud-prevention header collection client-side (device
      ID, screen resolution, browser plugins, etc. — see HMRC's fraud
      prevention guide) and thread it through to
      `src/integrations/hmrc/fraud-prevention-headers.ts`
- [ ] Submit the Production Approvals Checklist
- [ ] Swap `HMRC_API_BASE_URL` to the production host once approved

## Phase 3 — Data ingestion (feeds VAT figures + accounts prep)
- [ ] Xero, QuickBooks, Sage connectors (all standard OAuth2, well documented)
- [ ] Shopify (Admin API, OAuth app + webhooks for orders)
- [ ] WooCommerce (REST API, consumer key/secret)
- [ ] eBay (Sell API, OAuth2)
- [ ] Reconciliation engine: transactions → VAT return figures

## Phase 4 — Companies House accounts/confirmation statement filing
External dependency, also apply early — longest lead time:
- [ ] Apply for a Companies House test account / software filing partner
      status (start via the Companies House developer forum or
      softwareprovider@companieshouse.gov.uk)
- [ ] Obtain the Technical Interface Specification (TIS) docs for the
      relevant accounts types (iXBRL format)
- [ ] Build and submit test filings for Companies House review
- [ ] Get issued live package credentials
- [ ] Implement `submitAccountsFiling` in
      `src/integrations/companies-house/filing-oauth.client.ts` for real
- [ ] Consider an Arelle (Python, open source) sidecar service for iXBRL
      generation/validation rather than hand-rolling XBRL tagging in JS —
      it's the tool regulators themselves use to validate XBRL

## Phase 5 — Corporation Tax (CT600)
- [ ] Same style of accreditation as Phase 4, joint filing with accounts
- [ ] Tax computation logic — this is the most legally/technically complex
      piece; get an accountant's sign-off on the computation logic before
      launch, not just a developer's

## Notes on sequencing
Phases 2 and 4 should be **applied for in parallel, starting now** —
accreditation lead time is the real bottleneck, not engineering time. Phase 1
can ship and start generating users/revenue (free tier; upsell once paid
submissions go live) while accreditation is in progress.
