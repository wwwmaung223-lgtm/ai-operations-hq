# Autonomous Digital Business System — No-n8n Rebuild

## Rebuild decision

This rebuild does not use n8n. The previous n8n trial/API-key dependency is removed from the design. No Telegram bot or third-party automation API key is required for the core scheduler.

The rebuild starts from a clean implementation branch, while preserving existing repositories, deployments, Workers, databases, and customer data. Nothing in production is deleted, overwritten, paused, migrated, or redeployed by this plan.

## Owner constraints

- Monthly ceiling: USD 15. Prefer free-tier resources and stop before any paid upgrade, billable add-on, or usage-based spend that has not been approved.
- No Netlify.
- No new n8n credentials, Telegram dependency, or paid AI fallback.
- Keep customer and business data private; do not send private records to anonymous public model endpoints.
- Keep Burmese and English support, with responsive mobile and desktop UI.
- Require owner approval for money movement, refunds, external messages, account/security changes, data deletion, schema migrations, merges, and production releases.
- Report only work and tests that are actually verified.

## Rebuild repository

- Repository: `wwwmaung223-lgtm/ai-operations-hq`
- Default branch: `main`
- Rebuild branch: `rebuild/autonomous-business-system-no-n8n`
- The existing Next.js application and Worker services are reference assets, not assumed to be complete.
- All implementation work for this rebuild stays on the rebuild branch until reviewed.

## Current infrastructure facts checked on 2026-11-30

### GitHub
- `ai-operations-hq` is public. GitHub Actions standard hosted runners are free for public repositories; do not store secrets in source files or workflow logs.
- Use Actions only as an optional lightweight scheduler/CI trigger. It is not a durable queue and scheduled runs can be delayed.

### Cloudflare
- Existing account contains 12 Workers, including `ai-team-live`, `agent-team-engine`, `ai-operations-center`, and several unrelated services.
- Only `nexora-backup-agent` currently has a Cron Trigger (`15 0 * * *`). Do not modify or reuse it.
- No Cloudflare Queues currently exist.
- Existing D1 databases are `nexora-staging-20261123` and `order-agent-db`; both are unrelated and must not be repurposed.
- Existing Worker schedules for `ai-team-live` and `agent-team-engine` are empty.
- Cloudflare Workers Free documentation currently lists 100,000 requests/day and 5 Cron Triggers/account. Queues Free includes 10,000 operations/day. D1 Free includes 5 million rows read/day, 100,000 rows written/day, and 5 GB total account storage. These are plan limits, not proof that this account is on the Free plan or that quota is unused.
- Cloudflare Workflows has step and storage billing; do not choose it for the zero-cost baseline until the account-specific cost is understood.

### Supabase
- Dedicated `ai-operations-center` project is inactive.
- Resume was attempted under the owner's free-quota-only authorization and rejected because the account has reached its maximum of two active Free projects.
- No other Supabase project was paused, deleted, upgraded, or repurposed.
- No schema or data was changed. Auth and task-persistence tests remain blocked until an approved database path exists.

## Proposed no-n8n architecture

1. **Owner console:** Next.js application with portfolio overview, task intake, workflow timeline, approvals, artifacts, audit history, and revenue reporting.
2. **Automation runtime:** a dedicated Cloudflare Worker, separate from existing production Workers. It owns task intake, policy checks, bounded execution, idempotency, retry states, and event reporting.
3. **Scheduler:** one new Cron Trigger on the dedicated Worker only after account plan and available quota are verified. GitHub Actions may be used for repository CI, not as the source of truth for job state.
4. **Persistence:** a dedicated data store isolated from unrelated Supabase projects and existing D1 databases. Candidate: a new D1 database within verified Free quota. Do not create it until account billing/plan and the owner's free-only constraint are confirmed.
5. **Queue:** initially avoid adding a Queue. Introduce one only if measured asynchronous workload requires it and free operations quota is confirmed.
6. **AI:** use Workers AI only after checking model availability, inference quotas, and data handling. No paid fallback. Non-AI deterministic code handles schedules, order state, notifications, idempotency, and ledgers.
7. **Business modules:** digital product catalogue and storefront; order/payment event ledger; protected file delivery; content and lead pipeline; subscription entitlement; revenue/cost dashboard.

## Execution sequence

### Stage 1 — Safe application baseline
- Rebuild branch only.
- Inspect and preserve the current UI; make incremental changes.
- Remove assumptions that n8n or Telegram are required.
- Add a system status page that reports configured/unconfigured/blocked states accurately.
- Add no production secrets or external integrations.

### Stage 2 — Data and identity
- Resolve an isolated data store within the Free-only budget.
- Implement owner identity, role checks, RLS or equivalent server-side authorization, task records, workflow events, and audit trail.
- Test create/read/update boundaries with non-production test data.

### Stage 3 — Automation engine
- Add idempotent job creation, bounded retries, timeouts, lease/lock handling, failure/dead-letter state, and replay-safe event history.
- Add one scheduled trigger only after quota verification.
- Verify that retries cannot create duplicate orders or duplicate deliveries.

### Stage 4 — First revenue workflow
- Choose one digital product with a clear buyer and deliverable.
- Validate a payment provider and settlement method before integrating it. Do not assume KPay, PayPal, or any other provider works for the target market.
- Test payment event → one order → one delivery → owner ledger.
- Keep refunds, payout changes, customer messages, and publication behind owner approval.

### Stage 5 — Expansion
- Add SaaS subscriptions, marketing, scheduled content, customer support triage, and portfolio reporting only after the first revenue workflow is verified.

## Hard blockers and stop conditions

- Supabase restore is blocked by the Free active-project cap.
- Cloudflare account plan and remaining free quota are not yet proven; product-level published limits alone are insufficient.
- Existing Workers have no scheduler for this system; existing backup schedule is out of scope.
- No Queue is configured.
- Payment settlement, customer acquisition, and revenue are not verified.
- Stop before any paid upgrade, extra-cost resource, production change, unrelated database use, or destructive action.

## Acceptance criteria

- A signed-in owner can create and inspect tasks.
- Each task has a durable state and timestamped event history.
- Retries are bounded and idempotent.
- No task can access another owner's data.
- External actions and money movement require explicit approval.
- A test order produces exactly one payment record, one order, and one delivery.
- UI status distinguishes implemented, configured, blocked, and verified features.
- Build and relevant tests pass before a preview is presented; production deployment requires separate approval.

## Change log

- 2026-11-30: Created a clean rebuild branch from `main` and documented the no-n8n architecture. No production Worker, database, deployment, secret, or customer data was changed.
