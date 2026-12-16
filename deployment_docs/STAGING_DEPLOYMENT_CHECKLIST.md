# STAGING DEPLOYMENT CHECKLIST & RESPONSIBILITY MATRIX
**Platform**: Creator Promotions & Collaboration Platform  
**Target**: Staging Environment Deployment  

---

## 1. Responsibility Overview

To ensure clean execution without unauthorized access, tasks are divided strictly between:
- **Prepared by Antigravity (Automated / Ready in Codebase)**: All code, build configurations, migration SQL, test runners, and configuration templates.
- **Project Owner Action**: Actions requiring personal account credentials, credit cards, third-party cloud logins (Supabase, Google Cloud, Vercel/Netlify).

---

## 2. 12-Step Deployment Checklist

| Step | Task Name | Prepared in Codebase | Project Owner Action | Required Credentials | Verification Method |
|---|---|---|---|---|---|
| **01** | **Supabase Project Creation** | Pre-tested client code in `src/lib/supabase/client.ts` | Log in to [supabase.com](https://supabase.com) and create project `creator-promotions-staging` | Supabase Account | Staging Project Dashboard accessible; Project URL & Anon Key obtained |
| **02** | **Database Schema Setup** | Complete DDL script ready in `supabase/staging_schema_complete.sql` | Open Supabase SQL Editor, paste `staging_schema_complete.sql` and click **Run** | Supabase Admin | Check Table Editor: 13 tables (`profiles`, `campaigns`, `campaign_applications`, etc.) visible |
| **03** | **Database Row-Level Security** | Complete RLS policies embedded in `supabase/staging_schema_complete.sql` | Executed automatically with schema script | Supabase Admin | Check Authentication $\to$ Policies: RLS shown as "Enabled" on all 13 tables |
| **04** | **Storage Configuration** | Bucket names defined in `.env.staging.example` | Go to Storage $\to$ Create Buckets: `avatars-staging` (Public) and `verifications-staging` (Public) | Supabase Admin | Buckets created and visible in Storage Explorer |
| **05** | **Google OAuth Setup** | Documented in `deployment_docs/GOOGLE_OAUTH_SETUP_GUIDE.md` | Create OAuth Client in Google Cloud Console; add staging redirect URI; paste credentials into Supabase Auth $\to$ Providers $\to$ Google | Google Cloud Console & Supabase | "Continue with Google" button completes login in staging |
| **06** | **GitHub Repository Prep** | Git repository initialized locally with clean `.gitignore` | Create private GitHub repository (e.g. `creator-promotions-staging`); run `git remote add origin <url>` and `git push -u origin master` | GitHub Account / SSH Key | Repository visible on GitHub with clean code and no committed `.env` files |
| **07** | **Hosting Provider Setup** | `next.config.ts` optimized for Vercel/Netlify | Log in to Vercel/Netlify; click "Add New Project" $\to$ "Import Git Repository" | Vercel or Netlify Account | Project imported; framework preset detected as Next.js |
| **08** | **Environment Variables Entry** | Template ready in `.env.staging.example` | Copy variables from `.env.staging.example` into Vercel/Netlify Environment Variables dashboard | Hosting Project Admin | All 10 staging variables saved in dashboard |
| **09** | **Frontend Deployment** | Production build tested (`npm run build` exits 0) | Click "Deploy" button in Vercel/Netlify | Hosting Project Admin | Build logs show `Compiled successfully` and `Generating static pages (42/42)` |
| **10** | **Backend / API Deployment** | Server actions and dynamic segments compiled (`/campaigns/[id]`) | Automatically bundled into serverless functions by hosting platform | Hosting Project Admin | Route navigation returns HTTP 200 with dynamic rendering |
| **11** | **Domain & HTTPS Config** | HSTS security headers configured in `next.config.ts` | Assign custom staging subdomain (e.g. `staging.creatorcollab.com`) or use free `*.vercel.app` domain with automatic Let's Encrypt SSL | DNS Registrar / Vercel | Green padlock visible in browser; HTTP redirects to HTTPS |
| **12** | **Post-Deployment Smoke Test** | 20-check automated suite in `tests/staging_smoke_tester.mjs` | Run smoke test against staging URL and perform real creator/publisher signups | Browser / Tester Session | All 20 smoke checks pass; creator and publisher accounts create real DB rows |

---

## 3. Staging Sign-Off Criteria

Before releasing the staging URL to external creators and agency partners for beta testing:
- [ ] Database contains 0 production customer records.
- [ ] Creator registration successfully writes to `public.profiles` and `public.creator_profiles`.
- [ ] Publisher campaign creation appears in Super Admin `/admin/campaigns` queue.
- [ ] Super Admin approval makes campaign visible in `/creator/explore`.
- [ ] Creator 1-Click apply creates row in `public.campaign_applications` with frozen snapshot.
- [ ] Publisher shortlisting updates creator's status to `SHORTLISTED` and sends notification.
- [ ] Browser console has 0 fatal unhandled JavaScript exceptions.
