-- =========================================================================
-- CREATOR PROMOTIONS & COLLABORATION PLATFORM
-- Complete PostgreSQL Schema for Supabase
-- =========================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ENUMS
CREATE TYPE user_role AS ENUM ('CREATOR', 'PUBLISHER', 'SUPER_ADMIN');
CREATE TYPE publisher_type AS ENUM ('BRAND', 'AGENCY', 'COORDINATOR');
CREATE TYPE platform_type AS ENUM ('INSTAGRAM', 'YOUTUBE', 'OTHER');
CREATE TYPE campaign_type AS ENUM ('PAID', 'BARTER', 'HYBRID');
CREATE TYPE shoot_type AS ENUM (
    'HOME_SHOOT', 'STUDIO_SHOOT', 'OUTDOOR_SHOOT',
    'FACE_TO_CAMERA', 'VOICEOVER', 'PRODUCT_REVIEW',
    'UNBOXING', 'EVENT_COVERAGE', 'CUSTOM'
);
CREATE TYPE visibility_type AS ENUM ('PUBLIC', 'SELECTED_CATEGORIES', 'INVITE_ONLY');
CREATE TYPE campaign_status AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'PAUSED', 'CLOSED');
CREATE TYPE application_status AS ENUM (
    'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'CAMPAIGN_CLOSED'
);

-- 2. PROFILES TABLE (Extends auth.users or standalone mock)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    city TEXT,
    bio TEXT,
    role user_role NOT NULL DEFAULT 'CREATOR',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CREATOR SPECIFIC PROFILE
CREATE TABLE IF NOT EXISTS public.creator_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    categories TEXT[] DEFAULT '{}',
    languages TEXT[] DEFAULT '{}',
    expected_price_min NUMERIC(10, 2) DEFAULT 0,
    expected_price_max NUMERIC(10, 2) DEFAULT 0,
    contact_preferences TEXT DEFAULT 'In-Platform / WhatsApp',
    profile_completion_percentage INTEGER NOT NULL DEFAULT 20,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SOCIAL MEDIA ACCOUNTS & STATS (Req #6, #7)
CREATE TABLE IF NOT EXISTS public.creator_social_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
    platform platform_type NOT NULL,
    handle TEXT NOT NULL,
    profile_url TEXT NOT NULL,
    current_followers INTEGER NOT NULL DEFAULT 0,
    current_subscribers INTEGER NOT NULL DEFAULT 0,
    avg_reach INTEGER DEFAULT 0,
    last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    verification_screenshot_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_creator_platform UNIQUE (creator_id, platform)
);

-- 5. FOLLOWER STATS HISTORY (Req #7: Auditable timeline instead of overwriting)
CREATE TABLE IF NOT EXISTS public.follower_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    social_account_id UUID NOT NULL REFERENCES public.creator_social_accounts(id) ON DELETE CASCADE,
    follower_count INTEGER NOT NULL,
    subscriber_count INTEGER NOT NULL DEFAULT 0,
    reach_count INTEGER DEFAULT 0,
    screenshot_url TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PUBLISHER SPECIFIC PROFILE (Req #4.B: Brand, Agency, Coordinator)
CREATE TABLE IF NOT EXISTS public.publisher_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    organization_name TEXT NOT NULL,
    publisher_type publisher_type NOT NULL DEFAULT 'BRAND',
    website_url TEXT,
    city TEXT,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. CAMPAIGNS TABLE (Sections A-H, Req #10)
CREATE TABLE IF NOT EXISTS public.campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    publisher_id UUID NOT NULL REFERENCES public.publisher_profiles(id) ON DELETE CASCADE,
    
    -- Section A: Campaign Basics
    title TEXT NOT NULL,
    brand_name TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    campaign_type campaign_type NOT NULL DEFAULT 'PAID',
    banner_url TEXT,
    
    -- Section B: Platform and Location
    platform platform_type NOT NULL DEFAULT 'INSTAGRAM',
    languages TEXT[] DEFAULT '{}',
    location TEXT NOT NULL,
    is_remote BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Section C: Creator Requirements (Mandatory vs Preferred)
    min_followers INTEGER NOT NULL DEFAULT 0,
    max_followers INTEGER,
    required_creator_categories TEXT[] DEFAULT '{}',
    required_gender TEXT,
    required_city TEXT,
    min_engagement_rate NUMERIC(4, 2),
    preferred_experience TEXT,
    
    -- Section D: Shoot and Production Requirements
    shoot_types shoot_type[] DEFAULT '{}',
    custom_shoot_requirements TEXT,
    
    -- Section E: Deliverables
    reels_count INTEGER NOT NULL DEFAULT 0,
    stories_count INTEGER NOT NULL DEFAULT 0,
    posts_count INTEGER NOT NULL DEFAULT 0,
    video_duration_seconds INTEGER,
    other_deliverables TEXT,
    
    -- Section F: Compensation
    budget_min NUMERIC(10, 2) NOT NULL DEFAULT 0,
    budget_max NUMERIC(10, 2) NOT NULL DEFAULT 0,
    product_details TEXT,
    
    -- Section G: Schedule and Instructions
    start_date DATE,
    application_deadline TIMESTAMPTZ NOT NULL,
    shoot_date DATE,
    submission_deadline TIMESTAMPTZ,
    content_instructions TEXT,
    special_requirements TEXT,
    contact_instructions TEXT,
    
    -- Section H: Visibility & State
    visibility visibility_type NOT NULL DEFAULT 'PUBLIC',
    status campaign_status NOT NULL DEFAULT 'ACTIVE',
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. CAMPAIGN APPLICATIONS & IMMUTABLE SNAPSHOTS (Req #11)
CREATE TABLE IF NOT EXISTS public.campaign_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
    status application_status NOT NULL DEFAULT 'SUBMITTED',
    
    -- Mandatory snapshot of creator metrics at the exact instant of application
    snapshot_followers INTEGER NOT NULL,
    snapshot_subscribers INTEGER NOT NULL DEFAULT 0,
    snapshot_reach INTEGER DEFAULT 0,
    snapshot_expected_price NUMERIC(10, 2),
    snapshot_profile JSONB NOT NULL, -- Full frozen copy of creator details, handles, categories, location
    
    -- Campaign specific pitch/answers
    creator_pitch TEXT,
    creator_quote_price NUMERIC(10, 2),
    publisher_notes TEXT,
    
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_creator_campaign UNIQUE (campaign_id, creator_id)
);

-- 9. IN-PLATFORM NOTIFICATIONS (Req #14)
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for lightning fast filtering (Req #9)
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_platform ON public.campaigns(platform);
CREATE INDEX IF NOT EXISTS idx_campaigns_category ON public.campaigns(category);
CREATE INDEX IF NOT EXISTS idx_campaigns_min_followers ON public.campaigns(min_followers);
CREATE INDEX IF NOT EXISTS idx_campaigns_location ON public.campaigns(location);
CREATE INDEX IF NOT EXISTS idx_applications_campaign_status ON public.campaign_applications(campaign_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_creator ON public.campaign_applications(creator_id);
