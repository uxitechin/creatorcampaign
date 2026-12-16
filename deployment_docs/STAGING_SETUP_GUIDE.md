# STAGING SETUP GUIDE
**Platform**: Creator Promotions & Collaboration Platform  
**Target Environment**: Cloud Staging (Pre-Production)  
**Status**: Ready for Deployment Configuration  

---

## 1. Overview & Architecture

The Creator Promotions & Collaboration Platform connects Content Creators, Campaign Publishers (Brands, Marketing Agencies, and Independent Coordinators), and Super Admin Governance Officers.

The platform is built on:
- **Frontend & App Framework**: Next.js 16.4.6 with React 19.3.0 (Turbopack compiler)
- **Styling**: Tailwind CSS v4 with `@tailwindcss/postcss`
- **Database Engine**: PostgreSQL 15+ (Hosted via Supabase Staging)
- **Authentication**: Supabase Auth with Google OAuth 2.0 & Email/Password
- **Storage**: Supabase Storage Buckets (`avatars`, `verifications`, `campaign-briefs`)
- **Hosting Tier**: Vercel (Recommended), Netlify, or AWS Amplify

---

## 2. Infrastructure Isolation Principles

1. **Strict Staging Isolation**:
   - The staging environment MUST point to its own independent Supabase project (`creator-promotions-staging`).
   - NEVER share databases or storage buckets between staging and production.
2. **Secret Separation**:
   - All server-side secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`) must only be entered into the hosting provider's encrypted environment variables dashboard.
   - Client-accessible variables (`NEXT_PUBLIC_*`) contain non-sensitive identifiers only.
3. **Resilient Local Mock Fallback**:
   - The platform includes `NEXT_PUBLIC_ENABLE_MOCK_FALLBACK=true`. If the staging database is temporarily unreachable during network migrations, the interface gracefully falls back to local reactive storage so testers are never blocked with white screens.

---

## 3. Deployment Topology & Hosting Recommendations

### Option A: Vercel (Recommended for Next.js 16)
Next.js 16.4.6 is natively optimized for Vercel:
- **Build Command**: `npm run build`
- **Output Directory**: Automatically detected (`.next`)
- **Node.js Version**: 20.x or 22.x
- **Install Command**: `npm install`
- **Edge Functions / Server Actions**: Supported out-of-the-box

### Option B: Netlify
- **Build Command**: `npm run build`
- **Publish Directory**: `.next`
- **Plugin**: `@netlify/plugin-nextjs`

---

## 4. Step-by-Step Staging Launch Sequence

```mermaid
flowchart TD
    A["1. Create Supabase Staging Project"] --> B["2. Execute supabase/staging_schema_complete.sql"]
    B --> C["3. Create Storage Buckets (avatars, verifications)"]
    C --> D["4. Configure Google Cloud OAuth Credentials"]
    D --> E["5. Push Codebase to GitHub (master/staging)"]
    E --> F["6. Connect Repository to Vercel/Netlify Staging"]
    F --> G["7. Enter Environment Variables from .env.staging.example"]
    G --> H["8. Trigger Staging Deployment Build"]
    H --> I["9. Run Post-Deployment Smoke Test (20 Points)"]
```

---

## 5. Staging URL & Verification

Once deployed:
1. Note your generated staging URL (e.g. `https://staging-creatorpromotions.vercel.app`).
2. Run the automated 20-point smoke verification suite against the staging domain using `tests/staging_smoke_tester.mjs`.
3. Provide staging credentials to beta testing creators and publishers.
