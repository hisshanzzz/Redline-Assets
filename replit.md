# Redline

A B2B compliance intelligence platform for Sri Lanka's Personal Data Protection Act (PDPA No. 9 of 2022, as amended by Act No. 22 of 2025). Redline ingests company policy documents, analyses them against PDPA rules using Claude (claude-sonnet-4-6), and monitors incoming regulatory changes — surfacing compliance risk with a clear compliant / at-risk / non-compliant / needs-clarification classification.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/redline run dev` — run the React frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`, `AI_INTEGRATIONS_ANTHROPIC_API_KEY`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite + Tailwind CSS v4 + wouter (routing) + TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Anthropic claude-sonnet-4-6 via Replit AI Integrations (`@workspace/integrations-anthropic-ai`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle schema: `pdpa_rules`, `policies`, `compliance_reports`, `regulation_updates`
- `artifacts/api-server/src/lib/compliance-agent.ts` — all Claude-powered agent stages
- `artifacts/api-server/src/routes/` — Express route handlers (rules, policies, reports, regulations, audit, dashboard)
- `artifacts/redline/src/` — React frontend

## Architecture decisions

- OpenAPI-first: all types flow from `lib/api-spec/openapi.yaml` → Orval codegen → typed hooks + Zod schemas
- Agent logic is pure TypeScript in `compliance-agent.ts` — no Python layer needed
- Anthropic integration uses Replit AI Integrations proxy (no user-provided API key required)
- `batchProcess` utility used in `/audit/run` for rate-limit-safe parallel Claude calls
- Regulation processing is a 3-stage pipeline: filter relevance → extract requirement → match policies

## Product

- **Dashboard** — compliance health overview, activity feed, coverage ratio
- **Policies** — upload policy text, analyze individually against PDPA rules
- **PDPA Rules** — manage the rule database
- **Regulations Monitor** — submit regulation updates, process through AI pipeline
- **Reports** — browse historical compliance reports
- **Run Audit** — global audit across all policies

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `batchProcess` concurrency is set to 2 for the full audit — increase only if rate limits allow
- DB timestamps come back as `Date` objects from Drizzle; JSON-serialize to `.toISOString()` before sending in API responses (see `serializeRegulation` helper)
- Strip JSON fences from Claude responses before `JSON.parse` — see `stripJsonFences()` in compliance-agent.ts

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
