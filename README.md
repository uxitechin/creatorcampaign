# CREATORS CAMPAIGN

**Businesses Create. Creators Apply.**

Production multi-portal promotional campaign marketplace built with Next.js 16, React 19, Tailwind CSS v4, and Supabase.

## Monorepo Applications

- `apps/public` (`@promo/public`): Public Creator Marketplace (`https://creatorscampaign.vercel.app`) — No login required to browse campaigns and submit applications directly.
- `apps/owner` (`@promo/owner`): Business Owner Portal (`https://owner-creatorscampaign.vercel.app`) — Authenticated Business Owner workspace to create campaigns, submit for admin review, and accept/reject creator applications.
- `apps/admin` (`@promo/admin`): Admin Governance Portal (`https://admin-creatorscampaign.vercel.app`) — Restricted Administrator portal to govern business owners, approve/reject campaigns, manage categories, and monitor platform analytics.

## Shared Workspace Packages

- `packages/shared-types`: Shared TypeScript contracts.
- `packages/shared-ui`: Shared UI components, Claymorphism styling, and brand marks.
- `packages/supabase`: Supabase SSR, browser, and proxy role-guard clients.
- `packages/validations`: Shared Zod validation schemas.

## Environment Configuration

Configure environment variables per Vercel project (never commit `.env*` secrets):

- Public (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)
- Owner (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)
- Admin (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)
