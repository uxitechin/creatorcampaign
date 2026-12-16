# STAGING ENVIRONMENT VARIABLES SPECIFICATION
**Platform**: Creator Promotions & Collaboration Platform  
**Environment**: Staging  
**File Reference**: `.env.staging.example`  

---

## 1. Classification & Scope Matrix

Every environment variable utilized by the platform is cataloged below, classified by access scope, security sensitivity, and system domain.

| Variable Name | Classification | Domain | Security Level | Required? | Description & Source |
|---|---|---|---|---|---|
| `NEXT_PUBLIC_APP_ENV` | Frontend Public | App Meta | Public | **Yes** | Explicitly set to `'staging'`. Signals UI badges and logging level. |
| `NEXT_PUBLIC_SITE_URL` | Frontend Public | App Meta | Public | **Yes** | Public staging domain (e.g. `https://staging.creatorpromotions.com`). Used for OAuth redirect origin and meta tags. |
| `PORT` | Backend Runtime | Hosting | Public | Optional | Node server listener port (defaults to 3000). |
| `NEXT_PUBLIC_SUPABASE_URL` | Frontend Public | Database/Auth | Public | **Yes** | Staging Supabase Project URL (`https://<staging-id>.supabase.co`). Obtained from Supabase Dashboard $\to$ Settings $\to$ API. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Frontend Public | Database/Auth | Public Key | **Yes** | Staging Supabase anon public key. Safe for client-side API calls governed by Row Level Security. |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend Private | Database/Auth | **CRITICAL SECRET** | **Yes** | Staging Supabase elevated service role key. **NEVER expose in client-side code** or prefix with `NEXT_PUBLIC_`. |
| `DATABASE_URL` | Backend Private | Database | **CRITICAL SECRET** | Recommended | PostgreSQL direct connection pooler URI (`postgresql://postgres:<pw>@db.<staging-id>.supabase.co:5432/postgres`). |
| `NEXT_PUBLIC_STORAGE_BUCKET_AVATARS` | Frontend Public | Storage | Public | **Yes** | Name of Supabase Storage bucket for user profile photos (`avatars-staging`). |
| `NEXT_PUBLIC_STORAGE_BUCKET_SCREENSHOTS` | Frontend Public | Storage | Public | **Yes** | Storage bucket for creator follower proof screenshots (`verifications-staging`). |
| `NEXT_PUBLIC_STORAGE_BUCKET_BRIEFS` | Frontend Public | Storage | Public | Optional | Storage bucket for downloadable campaign briefs (`campaign-briefs-staging`). |
| `GOOGLE_CLIENT_ID` | Backend / Auth | Authentication | Sensitive | **Yes** | Staging Google Cloud OAuth Client ID (ends in `.apps.googleusercontent.com`). |
| `GOOGLE_CLIENT_SECRET` | Backend Private | Authentication | **CRITICAL SECRET** | **Yes** | Google Cloud OAuth Client Secret. Entered in Supabase Dashboard $\to$ Auth Providers. |
| `EMAIL_SERVICE_PROVIDER` | Backend Private | Email Service | Config | Optional | Transactional email vendor (e.g. `resend`, `sendgrid`, `postmark`). |
| `RESEND_API_KEY` | Backend Private | Email Service | **CRITICAL SECRET** | Optional | API key for automated transactional email dispatch on application status updates. |
| `SYSTEM_FROM_EMAIL` | Backend Private | Email Service | Public | Optional | Verified sender address (e.g. `notifications@staging.creatorpromotions.com`). |
| `NEXT_PUBLIC_ENABLE_MOCK_FALLBACK` | Frontend Public | Reliability | Config | Recommended | Boolean (`true`). Prevents UI crashes by falling back to pre-seeded state if cloud DB drops during test sessions. |
| `NEXT_PUBLIC_SENTRY_DSN` | Frontend Public | Monitoring | Public | Optional | Sentry error monitoring DSN string for remote crash reporting. |

---

## 2. Server-Side vs Client-Side Security Guarantees

### Crucial Security Invariant
> [!CAUTION]
> In Next.js, any variable prefixed with `NEXT_PUBLIC_` is inlined into the client JavaScript bundle during build time and is readable by anyone inspecting browser source code.
> 
> The following variables MUST NEVER have the `NEXT_PUBLIC_` prefix:
> - `SUPABASE_SERVICE_ROLE_KEY`
> - `DATABASE_URL`
> - `GOOGLE_CLIENT_SECRET`
> - `RESEND_API_KEY`

---

## 3. Configuration Template (.env.staging)

```bash
# Environment
NEXT_PUBLIC_APP_ENV=staging
NEXT_PUBLIC_SITE_URL=https://staging.yourdomain.com
PORT=3000

# Supabase Staging Project
NEXT_PUBLIC_SUPABASE_URL=https://your-staging-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.your-staging-project.supabase.co:5432/postgres

# Storage
NEXT_PUBLIC_STORAGE_BUCKET_AVATARS=avatars-staging
NEXT_PUBLIC_STORAGE_BUCKET_SCREENSHOTS=verifications-staging

# Auth Providers
GOOGLE_CLIENT_ID=your-staging-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-secret-here

# Email (Optional)
EMAIL_SERVICE_PROVIDER=resend
RESEND_API_KEY=re_your_api_key_here
SYSTEM_FROM_EMAIL=notifications@staging.yourdomain.com

# Resilience
NEXT_PUBLIC_ENABLE_MOCK_FALLBACK=true
```
