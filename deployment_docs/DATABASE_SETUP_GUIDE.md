# DATABASE SETUP & MIGRATION GUIDE
**Platform**: Creator Promotions & Collaboration Platform  
**Target Engine**: PostgreSQL 15+ (Supabase Staging)  
**Script Location**: `supabase/staging_schema_complete.sql`  

---

## 1. Prerequisites

1. An active account at [supabase.com](https://supabase.com).
2. A dedicated organization for your projects.
3. Access to the Supabase Web Dashboard.

---

## 2. Step 1: Create Staging Supabase Project

> [!IMPORTANT]
> Always maintain complete physical separation between your staging and production databases.

1. Navigate to [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Click **New Project**.
3. Fill out the project creation form:
   - **Name**: `creator-promotions-staging`
   - **Database Password**: Generate and securely record a strong 24-character random password.
   - **Region**: Select the region closest to your primary user base (e.g., `ap-south-1` Mumbai for India / South Asia).
   - **Pricing Plan**: Free Tier or Pro (Staging runs cleanly on Free Tier).
4. Click **Create new project** and wait ~2 minutes for PostgreSQL provisioning to complete.

---

## 3. Step 2: Execute Schema & Migration Script

1. In the Supabase Dashboard left navigation bar, click on **SQL Editor**.
2. Click **+ New query**.
3. Open the file [supabase/staging_schema_complete.sql](file:///c:/Users/pavan/OneDrive/Desktop/UXI_Works/promotions_CC/supabase/staging_schema_complete.sql) in your editor and copy its entire contents.
4. Paste the SQL script into the Supabase SQL Editor.
5. Click **Run** (or press `Ctrl+Enter`).
6. Confirm that the execution status displays:
   `Success. No rows returned.`

---

## 4. Step 3: Verify Database Tables & RLS Policies

In the left navigation bar, open **Table Editor** and verify that all **13 tables** have been created:

| Table Name | Description | RLS Status |
|---|---|---|
| `public.profiles` | Core user accounts & roles (`CREATOR`, `PUBLISHER`, `SUPER_ADMIN`) | Enabled |
| `public.creator_profiles` | Creator bio, categories, languages, pricing | Enabled |
| `public.creator_social_accounts` | Instagram/YouTube follower metrics & proof URLs | Enabled |
| `public.follower_history` | Historical timeline of follower growth | Enabled |
| `public.publisher_profiles` | Brand & Agency organization metadata | Enabled |
| `public.campaigns` | Promotional campaign briefs, budgets, and status | Enabled |
| `public.campaign_applications` | Creator applications with frozen snapshot metrics | Enabled |
| `public.campaign_invitations` | Direct brand-to-creator invitations | Enabled |
| `public.application_status_history` | Audit trail of application stage transitions | Enabled |
| `public.notifications` | In-app user notification alerts | Enabled |
| `public.audit_logs` | Immutable governance audit trail | Enabled |
| `public.moderation_reports` | Trust & safety dispute queue | Enabled |
| `public.platform_settings` | Global governance switches & commission settings | Enabled |

---

## 5. Step 4: Storage Buckets Setup

The platform allows creators to upload profile avatars and follower screenshot proofs:

1. Click on **Storage** in the Supabase Dashboard.
2. Click **New Bucket**:
   - **Bucket Name**: `avatars-staging`
   - **Public Bucket**: Toggle **ON** (Public avatar images)
   - Click **Save**.
3. Click **New Bucket** again:
   - **Bucket Name**: `verifications-staging`
   - **Public Bucket**: Toggle **ON**
   - Click **Save**.

---

## 6. Step 5: Database Backup & Recovery Strategy

### Automated Backups
- Supabase automatically performs **daily backups** of your PostgreSQL database on all projects.

### Manual SQL Dump (Recommended before major staging tests)
You can take a point-in-time snapshot of your staging database at any time using the `pg_dump` CLI:
```bash
pg_dump -h db.[STAGING-PROJECT-ID].supabase.co -U postgres -d postgres -F c -b -v -f staging_backup_$(date +%Y%m%d).dump
```

### Staging Reset Routine
If you need to wipe test data and return to clean factory defaults during testing, simply open the SQL Editor and re-run:
```sql
TRUNCATE TABLE public.campaign_applications, public.campaigns, public.creator_profiles, public.publisher_profiles, public.profiles CASCADE;
```
Then re-execute the seed queries in `supabase/staging_schema_complete.sql`.
