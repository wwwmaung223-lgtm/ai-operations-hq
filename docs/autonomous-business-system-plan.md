# Autonomous Digital Business System — Foundation Plan

## Goal

Build one owner-controlled operating system for a portfolio of digital businesses: digital products, a digital storefront, and subscription software. The system should automate repeatable operations continuously while keeping the owner in control of money movement, security-sensitive changes, external communications, and production releases.

## Operating constraints

- Monthly spend ceiling: USD 15. Begin with existing free tiers and existing resources; do not enable paid services or create billable resources without owner approval.
- Preserve existing projects and data. Inspect before changing; use isolated Git branches and preview deployments.
- Never delete user data, modify production database schemas, merge to main, or deploy to production without explicit approval.
- Do not reuse unrelated Supabase projects, Cloudflare databases, backup buckets, or customer data.
- Do not rely on Telegram or a new n8n API key. The n8n instance is not currently verifiable through the connected tools.
- Do not use Netlify.
- Keep AI inference free-first; block automatic paid fallback. Treat anonymous public AI endpoints as unsuitable for private/customer data.
- Revenue is not guaranteed by automation. Validate a real offer, traffic source, checkout, fulfillment, and support before describing the system as income-producing.

## Existing verified assets (2026-11-30)

### Control plane
- GitHub: wwwmaung223-lgtm/ai-operations-hq, default branch main.
- Existing Next.js 16 / React 19 app in app/page.tsx; current UI calls https://ai-team-live.myintaung7432.workers.dev.
- Existing app supports Supabase Auth, owner task/agent/task-history reads, a streaming run endpoint, and a provider status check in the UI.
- File attachment UI explicitly states that file-to-agent processing is not enabled.
- Several navigation items are presentation-only; no verified complete project, workflow, or results-vault views yet.
- Repository README and architecture docs explicitly describe this as a foundation, not a completed autonomous execution pipeline.
- Vercel project ai-operations-hq exists. Latest deployment is READY but is a preview (target is null), not a verified production deployment. SSO protection is enabled for deployments except custom domains.
- Existing branches include feat/secure-github-app-connection, feat/github-app-integration-foundation, feat/global-ai-collective-live-status, and mobile/auth fixes. No open PR was returned by the current GitHub issue/PR search.

### AI runtime
- Cloudflare Worker ai-team-live exists and exposes auth, agents, tasks, results, upload, image, collective-status, and run endpoints.
- Its settings bind Workers AI, an OpenRouter secret, and a Supabase URL/key. The configured Supabase URL points to ai-operations-center.
- The provider status code advertises anonymous-free-first routing, Workers AI fallback, and automatic paid fallback disabled. This must be verified with runtime tests before relying on it.
- Worker has no Cron Trigger. It is request-driven, not a complete 24/7 background scheduler.
- Separate Worker agent-team-engine exists. It sequentially calls a small Workers AI model for 12 role prompts; it has no Cron Trigger, durable task queue, persistent orchestration, or project execution adapter. Do not treat its role loop as a production multi-agent system.
- Older Worker ai-operations-center also exists; its page reports that model execution is not enabled until a provider is configured.
- Worker source/settings inspection was read-only; no secrets were retrieved or changed.

### Data and automation
- Supabase project ai-operations-center (sxcdvexgooaxlhqglmqf) is currently INACTIVE. It is the database target configured by ai-team-live. Authentication and task persistence therefore cannot be assumed to work until this project is safely resumed and tested.
- Other active Supabase projects exist for unrelated work. They must not be repurposed.
- Cloudflare Worker nexora-backup-agent has a daily schedule, but it targets a separate D1 database named order-agent-db and its own R2/KV bindings. It is unrelated backup infrastructure and must not be reused for this system.
- The connected toolset does not expose an n8n connector/session, so the reported n8n cloud instance and its workflows remain unverified.

## Target architecture

1. Owner control plane (Next.js / Vercel): portfolio overview, task intake, approvals, project registry, workflow status, evidence, audit history, and revenue metrics.
2. Orchestration API (Cloudflare Worker): authenticated task intake, policy checks, idempotency, task state transitions, bounded retries, and event logging.
3. Durable scheduler/queue: scheduled content preparation, order fulfillment checks, subscription renewal checks, retries, and health checks. Select the lowest-cost supported Cloudflare/Supabase primitive after the data project is available; no new paid resources without approval.
4. Data layer (dedicated Operations Supabase project): owner-scoped projects, tasks, workflow runs, artifacts, approvals, products, orders, subscriptions, payment events, and audit records. RLS and server-side authorization are mandatory.
5. AI routing: free-first, explicit model/provider allowlist, per-task budget ceiling, no paid fallback, no private customer data sent to anonymous providers.
6. Business modules: (a) digital products/storefront and delivery; (b) SaaS tenant/subscription entitlements; (c) content/marketing pipeline and lead capture; (d) finance/revenue reporting.
7. Human approval gates: payment/refund actions, supplier orders, external messages, account/security changes, data deletion, migrations, merging, and production deployment.

## Delivery phases and acceptance criteria

### Phase 0 — Infrastructure audit (in progress)
- Confirm repository, branches, deployments, runtime routes/bindings, database status, and automation access.
- Record all unrelated systems that must remain untouched.
- Do not make production changes.

### Phase 1 — Restore a safe development baseline
- Obtain owner approval before resuming the inactive Operations Supabase project if resumption may consume quota or incur cost.
- Verify auth, RLS, table ownership, storage, provider health, and existing task/run persistence.
- Add isolated preview-only environment separation and health diagnostics.
- Acceptance: authenticated owner can create/read a task, observe a run, and retrieve its evidence without cross-user access.

### Phase 2 — Reliable orchestration
- Persist tasks and events; implement idempotency, bounded retries, timeout handling, dead-letter state, and scheduled jobs.
- Separate planning from execution; tools operate only in approved project scopes and isolated branches.
- Acceptance: a failed job can resume safely without duplicate orders, duplicate deliveries, or lost audit history.

### Phase 3 — Revenue MVP
- Launch one validated digital product with a public product page, checkout/payment confirmation, order record, and automated file delivery.
- Add a SaaS entitlement/subscription module only after the first checkout and fulfillment flow is verified.
- Payment provider must support the owner's target customer markets and settlement method; do not assume KPay, PayPal, or any provider is integrated until tested.
- Acceptance: test purchase → verified payment event → one order → one delivery → owner-visible ledger and audit trail.

### Phase 4 — Growth and portfolio operations
- Scheduled content drafts and owner-approved publishing; SEO/analytics; lead capture; customer support triage; revenue/cost dashboards.
- Add further stores/software only after the first product has verified demand and support/fulfillment reliability.

## Current blockers before live automation

1. The Operations Supabase project is paused/inactive.
2. The AI runtime has no scheduled background trigger and no verified durable queue.
3. The existing 12-role Worker is a sequential prompt loop, not a durable software-building agent.
4. The current app's attachment processing and several navigation modules are not implemented end-to-end.
5. n8n connectivity and workflows are not available for inspection in this session.
6. Payment and customer-acquisition integrations have not been verified.

## Change log

- 2026-11-30: Read-only audit completed across connected GitHub, Vercel, Supabase project metadata, and Cloudflare Worker inventory/source/settings.
- 2026-11-30: Created this plan on isolated branch feat/autonomous-business-system-foundation; no production code, database, Worker, schedule, deployment, or secret was changed.
