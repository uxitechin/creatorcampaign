-- =========================================================================
-- CREATORS CAMPAIGN — BASE SCHEMA (Idempotent / Non-Destructive)
-- Preserves existing records if run on an already-seeded staging DB.
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
    CREATE TYPE public.user_role AS ENUM ('CREATOR', 'PUBLISHER', 'SUPER_ADMIN', 'OWNER', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'OWNER';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'ADMIN';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.publisher_type AS ENUM ('BRAND', 'AGENCY', 'COORDINATOR');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.platform_type AS ENUM ('INSTAGRAM', 'YOUTUBE', 'BOTH', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TYPE public.platform_type ADD VALUE IF NOT EXISTS 'BOTH';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.campaign_type AS ENUM ('PAID', 'BARTER', 'HYBRID');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.visibility_type AS ENUM ('PUBLIC', 'SELECTED_CATEGORIES', 'INVITE_ONLY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.campaign_status AS ENUM (
        'DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'ACTIVE', 'PAUSED', 'REJECTED', 'CLOSED', 'COMPLETED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.application_status AS ENUM (
        'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'CAMPAIGN_CLOSED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. PROFILES (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    city TEXT,
    bio TEXT,
    role public.user_role NOT NULL DEFAULT 'OWNER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    suspension_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CREATOR PROFILES (retained for backward compatibility)
CREATE TABLE IF NOT EXISTS public.creator_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    categories TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. BUSINESS OWNER PROFILES (publisher_profiles)
CREATE TABLE IF NOT EXISTS public.publisher_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    organization_name TEXT NOT NULL,
    publisher_type public.publisher_type NOT NULL DEFAULT 'BRAND',
    website_url TEXT,
    city TEXT,
    phone TEXT,
    description TEXT,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. CAMPAIGN CATEGORIES
CREATE TABLE IF NOT EXISTS public.campaign_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. CAMPAIGNS
CREATE TABLE IF NOT EXISTS public.campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    publisher_id UUID NOT NULL REFERENCES public.publisher_profiles(id) ON DELETE CASCADE,
    owner_id UUID REFERENCES public.publisher_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    brand_name TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    campaign_type public.campaign_type NOT NULL DEFAULT 'PAID',
    platform public.platform_type NOT NULL DEFAULT 'INSTAGRAM',
    location TEXT NOT NULL,
    budget NUMERIC(10, 2) NOT NULL DEFAULT 0,
    budget_mode TEXT NOT NULL DEFAULT 'FIXED' CHECK (budget_mode IN ('FIXED', 'NEGOTIABLE')),
    required_influencer_count INTEGER NOT NULL DEFAULT 1,
    filled_slots INTEGER NOT NULL DEFAULT 0,
    start_date DATE,
    application_deadline TIMESTAMPTZ NOT NULL,
    required_timings TEXT NOT NULL DEFAULT '',
    content_instructions TEXT DEFAULT '',
    special_requirements TEXT DEFAULT '',
    visibility public.visibility_type NOT NULL DEFAULT 'PUBLIC',
    status public.campaign_status NOT NULL DEFAULT 'PENDING_APPROVAL',
    moderation_status TEXT DEFAULT 'PENDING_REVIEW',
    rejection_reason TEXT,
    moderated_by TEXT,
    moderated_at TIMESTAMPTZ,
    applications_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. CAMPAIGN APPLICATIONS (Guest Creators without login + legacy snapshot support)
CREATE TABLE IF NOT EXISTS public.campaign_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    creator_id UUID REFERENCES public.creator_profiles(id) ON DELETE SET NULL,
    owner_id UUID REFERENCES public.publisher_profiles(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    mobile_number TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    instagram_url TEXT,
    instagram_followers INTEGER NOT NULL DEFAULT 0,
    youtube_url TEXT,
    youtube_subscribers INTEGER NOT NULL DEFAULT 0,
    other_social_links TEXT,
    campaign_budget NUMERIC(10, 2) NOT NULL DEFAULT 0,
    expected_charges NUMERIC(10, 2),
    budget_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    availability TEXT NOT NULL DEFAULT '',
    preferred_timings TEXT NOT NULL DEFAULT '',
    additional_notes TEXT,
    status public.application_status NOT NULL DEFAULT 'SUBMITTED',
    snapshot_followers INTEGER NOT NULL DEFAULT 0,
    snapshot_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL DEFAULT 'ADMIN',
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    previous_value TEXT,
    new_value TEXT,
    reason TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. PLATFORM SETTINGS
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id TEXT PRIMARY KEY DEFAULT 'global_settings',
    platform_name TEXT NOT NULL DEFAULT 'CREATORS CAMPAIGN',
    require_campaign_approval BOOLEAN NOT NULL DEFAULT TRUE,
    allow_owner_registration BOOLEAN NOT NULL DEFAULT TRUE,
    maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
    min_campaign_budget NUMERIC(10, 2) NOT NULL DEFAULT 500,
    support_email TEXT NOT NULL DEFAULT 'support@creatorscampaign.com',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. CONTACT INQUIRIES
CREATE TABLE IF NOT EXISTS public.contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper functions (defined before policies)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = (SELECT auth.uid())
          AND role::text IN ('ADMIN', 'SUPER_ADMIN')
          AND is_active = TRUE
          AND is_suspended = FALSE
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.my_publisher_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT id FROM public.publisher_profiles WHERE user_id = (SELECT auth.uid()) LIMIT 1;
$$;
