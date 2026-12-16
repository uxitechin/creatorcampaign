# CREATORS CAMPAIGN

**Businesses Create. Creators Apply.**

Production multi-portal promotional campaign marketplace built with Next.js 16.4.6, React 19.3.0, Tailwind CSS v4, and Supabase.

## Monorepo Applications

- `apps/public` (`@promo/public`): **Influencer Marketplace** (Orange + Cream Claymorphism) — Browse published campaigns and apply directly without registration.
- `apps/owner` (`@promo/owner`): **Business Owner Portal** (Orange + Cream Claymorphism) — Authenticated Business Owner workspace to create campaigns, submit for admin review, and accept/reject creator applications.
- `apps/admin` (`@promo/admin`): **Admin Governance Portal** (Refined Neumorphism) — Restricted Administrator portal to govern business owners, approve/reject campaigns, manage categories, and monitor platform analytics.

## Shared Workspace Packages

- `packages/shared-types`: Shared TypeScript contracts and database row mappers.
- `packages/shared-ui`: Shared UI components (`BrandMark`, `LegoPressButton`, `OwnerActionButton`, `GradientExploreButton`, `DisconnectedNoticeModal`).
- `packages/supabase`: Supabase SSR, browser, server-admin, security rate-limit/CSP helpers, and Next.js 16 proxy role guards.
- `packages/validations`: Shared Zod schemas.

## Environment Configuration Templates

Copy each portal's `.env.example` template to `.env.local` for local runs, or configure the corresponding environment variables in your hosting dashboard (never commit real secrets or `.env.local`):

- Root overview: `.env.example`
- Influencer Marketplace: `apps/public/.env.example`
- Business Owner Portal: `apps/owner/.env.example`
- Admin Portal: `apps/admin/.env.example`

Notice `apps/admin` additionally requires `NEXT_PUBLIC_OWNER_PORTAL_URL` so Owner invitation emails redirect to the deployed Owner portal.

## Supabase Migrations

Version-controlled SQL migrations live in `supabase/migrations/`:

1. `20261215000001_creators_campaign_base.sql`
2. `20261216000002_production_hardening_realtime.sql`
3. `20261216000003_advisor_remediation.sql`
4. `20261216000004_sync_admin_app_metadata.sql`
5. `20261216000005_split_anon_rls_policies.sql`

## Independent Verification Commands

Run from repository root:

```bash
npm install
npm --workspaces --if-present run lint
```

Verify each app from its own directory:

```bash
cd apps/public && npx tsc --noEmit && npm run build
cd apps/owner && npx tsc --noEmit && npm run build
cd apps/admin && npx tsc --noEmit && npm run build
```

## Manual Deployment Notes (Monorepo)

Deploy three independent projects connected to this repository (`main` branch):

| Portal | Root Directory | Framework |
| :--- | :--- | :--- |
| Influencer Marketplace | `apps/public` | Next.js |
| Business Owner Portal | `apps/owner` | Next.js |
| Admin Governance Portal | `apps/admin` | Next.js |

For each project, enable **Include source files outside of the Root Directory**, leave **Output Directory** at framework default (handled automatically without explicit override), and add the environment variables listed in each app's `.env.example`.
