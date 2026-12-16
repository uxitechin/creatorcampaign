-- =========================================================================
-- ADDITIVE MIGRATION: GUEST INFLUENCER APPLICATIONS -> OWNER ROUTING
-- Non-destructive migration preserving all existing tables & rows.
-- =========================================================================

-- 1. Extend campaign_status enum safely with PUBLISHED, REJECTED, COMPLETED
DO $$ BEGIN
    ALTER TYPE campaign_status ADD VALUE IF NOT EXISTS 'PUBLISHED';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TYPE campaign_status ADD VALUE IF NOT EXISTS 'REJECTED';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TYPE campaign_status ADD VALUE IF NOT EXISTS 'COMPLETED';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Campaign Categories Table
CREATE TABLE IF NOT EXISTS public.campaign_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.campaign_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Categories readable publicly" ON public.campaign_categories;
CREATE POLICY "Categories readable publicly"
    ON public.campaign_categories FOR SELECT TO anon, authenticated
    USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage categories" ON public.campaign_categories;
CREATE POLICY "Admins manage categories"
    ON public.campaign_categories FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 3. Additive Campaign Columns for Public & Owner Portals
ALTER TABLE public.campaigns
    ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.publisher_profiles(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS budget NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS budget_mode TEXT NOT NULL DEFAULT 'FIXED' CHECK (budget_mode IN ('FIXED', 'NEGOTIABLE')),
    ADD COLUMN IF NOT EXISTS required_influencer_count INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS filled_slots INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS required_timings TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS applications_count INTEGER NOT NULL DEFAULT 0;

UPDATE public.campaigns SET owner_id = publisher_id WHERE owner_id IS NULL;

-- 4. Additive Guest Influencer Columns on campaign_applications
ALTER TABLE public.campaign_applications
    ALTER COLUMN creator_id DROP NOT NULL,
    ALTER COLUMN snapshot_followers SET DEFAULT 0,
    ALTER COLUMN snapshot_profile SET DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.publisher_profiles(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS full_name TEXT,
    ADD COLUMN IF NOT EXISTS mobile_number TEXT,
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS location TEXT,
    ADD COLUMN IF NOT EXISTS instagram_url TEXT,
    ADD COLUMN IF NOT EXISTS instagram_followers INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS youtube_url TEXT,
    ADD COLUMN IF NOT EXISTS youtube_subscribers INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS other_social_links TEXT,
    ADD COLUMN IF NOT EXISTS campaign_budget NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS expected_charges NUMERIC(10, 2),
    ADD COLUMN IF NOT EXISTS budget_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS availability TEXT,
    ADD COLUMN IF NOT EXISTS preferred_timings TEXT,
    ADD COLUMN IF NOT EXISTS additional_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_applications_owner ON public.campaign_applications(owner_id);

-- 5. Strict RLS Updates: Public cannot read applications; Owners read only their own
DROP POLICY IF EXISTS "Active campaigns publicly viewable" ON public.campaigns;
CREATE POLICY "Active campaigns publicly viewable"
    ON public.campaigns FOR SELECT TO anon, authenticated
    USING (status IN ('ACTIVE', 'PUBLISHED') OR publisher_id = public.my_publisher_id() OR owner_id = public.my_publisher_id() OR public.is_admin());

DROP POLICY IF EXISTS "Applications viewable by creator, owning publisher, or admin" ON public.campaign_applications;
CREATE POLICY "Applications viewable only by owning business owner or admin"
    ON public.campaign_applications FOR SELECT TO authenticated
    USING (
        owner_id = public.my_publisher_id()
        OR campaign_id IN (SELECT id FROM public.campaigns WHERE publisher_id = public.my_publisher_id() OR owner_id = public.my_publisher_id())
        OR public.is_admin()
    );
