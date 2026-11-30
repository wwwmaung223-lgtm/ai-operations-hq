# AI Operations HQ

An owner-directed operations workspace for coordinating digital products, software, automation, and business workflows. The current rebuild removes the n8n API-key dependency and is being developed on an isolated branch.

> **Current status:** A Next.js interface and existing Worker integration are present. The no-n8n rebuild now includes documented architecture, branch CI, and functional navigation for System Health, Security & Approvals, Tasks & Workflows, and AI Team. Durable automation, the new persistence layer, server-enforced approvals, payment processing, and end-to-end delivery are not yet implemented or verified.

## Product direction

The owner should be able to:
1. Submit a business or software task with clear constraints.
2. Inspect existing projects before any changes.
3. Plan and coordinate specialist work.
4. Make changes in an isolated branch or workspace.
5. Run relevant checks and verify outcomes.
6. Save task history, artifacts, decisions, and audit events.
7. Review approvals and business performance from one control center.

## Operating principles

- Evidence over claims: report actions and tests only when tool results confirm them.
- Protect existing work: inspect first, isolate changes, and preserve unrelated projects and data.
- Require owner approval for destructive changes, production deployments, external publication, paid usage, money movement, and security-sensitive actions.
- Use least-privilege credentials; never commit secrets or service-role keys.
- Keep customer and business data private.
- Support Burmese and English, mobile and desktop.
- Prefer free tiers; stop before any paid upgrade or additional cost not approved by the owner.
- Do not depend on n8n, a Telegram bot, or an unavailable third-party automation API key.

## No-n8n rebuild

- Repository: `wwwmaung223-lgtm/ai-operations-hq`
- Rebuild branch: `rebuild/autonomous-business-system-no-n8n`
- Architecture: [No-n8n rebuild plan](docs/rebuild-no-n8n-architecture.md)
- Branch validation: [Rebuild CI workflow](.github/workflows/rebuild-ci.yml)

The existing Worker and database integration is legacy infrastructure under review. It must not be described as the completed new automation engine. The dedicated Operations Supabase project is currently inactive because the account reached its Free active-project limit. No other Supabase project may be paused, deleted, or repurposed without explicit owner approval.

## Current application views

- Overview: existing AI workspace and task summary.
- AI Team: displays only agent records returned by the connected API.
- Tasks & Workflows: displays only task records returned by the connected API.
- System Health: shows audited infrastructure status and known blockers.
- Security & Approvals: documents required owner approval gates. Server-side enforcement is still pending.
- Projects and Results Vault: intentionally marked unavailable until their data sources are implemented.

## Development

Requirements: Node.js 22 or newer and npm.

```bash
npm install
npm run lint
npm run build
npm run dev
```

Do not add environment files, API keys, service-role keys, or customer data to this public repository.

## Release policy

The rebuild branch is not production. Do not merge to `main`, change production Workers, migrate databases, or deploy production without separate explicit owner approval.
