-- =========================================================================
-- CREATOR PROMOTIONS & COLLABORATION PLATFORM
-- COMPLETE DATABASE SCHEMA, TRIGGERS & ROW-LEVEL SECURITY (RLS) POLICIES
-- Target: PostgreSQL 15+ / Supabase
-- =========================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. ENUM TYPES
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('CREATOR', 'PUBLISHER', 'SUPER_ADMIN');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE publisher_type AS ENUM ('BRAND', 'AGENCY', 'COORDINATOR');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE platform_type AS ENUM ('INSTAGRAM', 'YOUTUBE', 'OTHER');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE campaign_type AS ENUM ('PAID', 'BARTER', 'HYBRID');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE shoot_type AS ENUM (
        'HOME_SHOOT', 'STUDIO_SHOOT', 'OUTDOOR_SHOOT',
        'FACE_TO_CAMERA', 'VOICEOVER', 'PRODUCT_REVIEW',
        'UNBOXING', 'EVENT_COVERAGE', 'CUSTOM'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE visibility_type AS ENUM ('PUBLIC', 'SELECTED_CATEGORIES', 'INVITE_ONLY');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE campaign_status AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'PAUSED', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE application_status AS ENUM (
        'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'CAMPAIGN_CLOSED'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 3. CORE PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    city TEXT,
    bio TEXT,
    role user_role NOT NULL DEFAULT 'CREATOR',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    suspension_reason TEXT,
    flagged_for_review BOOLEAN NOT NULL DEFAULT FALSE,
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. CREATOR PROFILES TABLE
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

-- 5. SOCIAL MEDIA ACCOUNTS TABLE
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

-- 6. FOLLOWER STATS HISTORY TABLE
CREATE TABLE IF NOT EXISTS public.follower_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    social_account_id UUID NOT NULL REFERENCES public.creator_social_accounts(id) ON DELETE CASCADE,
    follower_count INTEGER NOT NULL DEFAULT 0,
    subscriber_count INTEGER NOT NULL DEFAULT 0,
    reach_count INTEGER DEFAULT 0,
    screenshot_url TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. PUBLISHER SPECIFIC PROFILE TABLE
CREATE TABLE IF NOT EXISTS public.publisher_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    organization_name TEXT NOT NULL,
    publisher_type publisher_type NOT NULL DEFAULT 'BRAND',
    website_url TEXT,
    city TEXT,
    state TEXT,
    country TEXT DEFAULT 'India',
    phone TEXT,
    industry TEXT,
    services TEXT,
    represented_brands TEXT,
    description TEXT,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. CAMPAIGNS TABLE
CREATE TABLE IF NOT EXISTS public.campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    publisher_id UUID NOT NULL REFERENCES public.publisher_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    brand_name TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    campaign_type campaign_type NOT NULL DEFAULT 'PAID',
    banner_url TEXT,
    platform platform_type NOT NULL DEFAULT 'INSTAGRAM',
    languages TEXT[] DEFAULT '{}',
    location TEXT NOT NULL,
    is_remote BOOLEAN NOT NULL DEFAULT TRUE,
    min_followers INTEGER NOT NULL DEFAULT 0,
    max_followers INTEGER,
    required_creator_categories TEXT[] DEFAULT '{}',
    required_gender TEXT,
    required_city TEXT,
    min_engagement_rate NUMERIC(4, 2),
    preferred_experience TEXT,
    shoot_types shoot_type[] DEFAULT '{}',
    custom_shoot_requirements TEXT,
    reels_count INTEGER NOT NULL DEFAULT 0,
    stories_count INTEGER NOT NULL DEFAULT 0,
    posts_count INTEGER NOT NULL DEFAULT 0,
    video_duration_seconds INTEGER,
    other_deliverables TEXT,
    budget_min NUMERIC(10, 2) NOT NULL DEFAULT 0,
    budget_max NUMERIC(10, 2) NOT NULL DEFAULT 0,
    product_details TEXT,
    start_date DATE,
    application_deadline TIMESTAMPTZ NOT NULL,
    shoot_date DATE,
    submission_deadline TIMESTAMPTZ,
    content_instructions TEXT,
    special_requirements TEXT,
    contact_instructions TEXT,
    visibility visibility_type NOT NULL DEFAULT 'PUBLIC',
    status campaign_status NOT NULL DEFAULT 'PENDING_APPROVAL',
    moderation_status TEXT DEFAULT 'PENDING_REVIEW',
    rejection_reason TEXT,
    moderated_by TEXT,
    moderated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. CAMPAIGN APPLICATIONS & FROZEN SNAPSHOTS
CREATE TABLE IF NOT EXISTS public.campaign_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
    status application_status NOT NULL DEFAULT 'SUBMITTED',
    snapshot_followers INTEGER NOT NULL DEFAULT 0,
    snapshot_subscribers INTEGER NOT NULL DEFAULT 0,
    snapshot_reach INTEGER DEFAULT 0,
    snapshot_expected_price NUMERIC(10, 2),
    snapshot_profile JSONB NOT NULL,
    creator_pitch TEXT,
    creator_quote_price NUMERIC(10, 2),
    publisher_notes TEXT,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_creator_campaign UNIQUE (campaign_id, creator_id)
);

-- 10. CAMPAIGN INVITATIONS TABLE
CREATE TABLE IF NOT EXISTS public.campaign_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
    invited_by UUID REFERENCES public.publisher_profiles(id) ON DELETE SET NULL,
    custom_message TEXT,
    offered_fee NUMERIC(10, 2),
    status TEXT NOT NULL DEFAULT 'INVITED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at TIMESTAMPTZ,
    CONSTRAINT uq_creator_invitation UNIQUE (campaign_id, creator_id)
);

-- 11. APPLICATION STATUS HISTORY TABLE
CREATE TABLE IF NOT EXISTS public.application_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES public.campaign_applications(id) ON DELETE CASCADE,
    previous_status application_status NOT NULL,
    new_status application_status NOT NULL,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. IN-PLATFORM NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. SAVED CAMPAIGNS TABLE
CREATE TABLE IF NOT EXISTS public.saved_campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_saved_creator_campaign UNIQUE (creator_id, campaign_id)
);

-- 14. CREATOR ACTIVITIES TABLE
CREATE TABLE IF NOT EXISTS public.creator_activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    link_url TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. CREATOR SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.creator_settings (
    creator_id UUID PRIMARY KEY REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
    profile_visibility TEXT NOT NULL DEFAULT 'PUBLIC',
    show_phone_to_accepted BOOLEAN NOT NULL DEFAULT TRUE,
    email_notifications_applications BOOLEAN NOT NULL DEFAULT TRUE,
    email_notifications_campaigns BOOLEAN NOT NULL DEFAULT TRUE,
    email_digest TEXT NOT NULL DEFAULT 'DAILY',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. SUPER ADMIN AUDIT LOGS (IMMUTABLE)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    actor_role user_role NOT NULL DEFAULT 'SUPER_ADMIN',
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    previous_value TEXT,
    new_value TEXT,
    reason TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. MODERATION REPORTS & TRUST DISPUTES
CREATE TABLE IF NOT EXISTS public.moderation_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reporter_name TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    entity_title TEXT NOT NULL,
    reason TEXT NOT NULL,
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- 18. PLATFORM CONFIGURATION & SETTINGS
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id TEXT PRIMARY KEY DEFAULT 'global_settings',
    platform_name TEXT NOT NULL DEFAULT 'CreatorCollab',
    campaign_moderation_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    allow_creator_registration BOOLEAN NOT NULL DEFAULT TRUE,
    allow_publisher_registration BOOLEAN NOT NULL DEFAULT TRUE,
    default_campaign_visibility visibility_type NOT NULL DEFAULT 'PUBLIC',
    allowed_platforms platform_type[] NOT NULL DEFAULT ARRAY['INSTAGRAM', 'YOUTUBE']::platform_type[],
    min_payout_amount NUMERIC(10, 2) NOT NULL DEFAULT 500,
    maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- UPDATED_AT TRIGGER & SIGNUP PROVISIONING TRIGGER
-- =========================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_creator_profiles_updated_at ON public.creator_profiles;
CREATE TRIGGER trg_creator_profiles_updated_at BEFORE UPDATE ON public.creator_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_publisher_profiles_updated_at ON public.publisher_profiles;
CREATE TRIGGER trg_publisher_profiles_updated_at BEFORE UPDATE ON public.publisher_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER trg_campaigns_updated_at BEFORE UPDATE ON public.campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.campaign_applications;
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.campaign_applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_creator_settings_updated_at ON public.creator_settings;
CREATE TRIGGER trg_creator_settings_updated_at BEFORE UPDATE ON public.creator_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision profile + role sub-profile when a new user signs up via Supabase Auth
-- Security: Self-signup metadata can only request CREATOR or PUBLISHER (never SUPER_ADMIN).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    requested_role TEXT;
    assigned_role user_role;
    user_full_name TEXT;
    org_name TEXT;
    pub_type_str TEXT;
    assigned_pub_type publisher_type;
    new_creator_id UUID;
BEGIN
    requested_role := UPPER(COALESCE(NEW.raw_user_meta_data->>'role', 'CREATOR'));
    IF requested_role = 'PUBLISHER' THEN
        assigned_role := 'PUBLISHER';
    ELSE
        assigned_role := 'CREATOR';
    END IF;

    user_full_name := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
        SPLIT_PART(NEW.email, '@', 1)
    );

    INSERT INTO public.profiles (id, email, full_name, display_name, avatar_url, role)
    VALUES (
        NEW.id,
        NEW.email,
        user_full_name,
        SPLIT_PART(user_full_name, ' ', 1),
        NEW.raw_user_meta_data->>'avatar_url',
        assigned_role
    )
    ON CONFLICT (id) DO NOTHING;

    IF assigned_role = 'CREATOR' THEN
        INSERT INTO public.creator_profiles (user_id, profile_completion_percentage)
        VALUES (NEW.id, 15)
        ON CONFLICT (user_id) DO NOTHING
        RETURNING id INTO new_creator_id;

        IF new_creator_id IS NOT NULL THEN
            INSERT INTO public.creator_settings (creator_id)
            VALUES (new_creator_id)
            ON CONFLICT (creator_id) DO NOTHING;
        END IF;

        INSERT INTO public.notifications (user_id, title, message, link_url)
        VALUES (
            NEW.id,
            'Welcome to CreatorCollab!',
            'Explore active brand campaigns anytime. Complete your profile whenever you are ready.',
            '/creator/explore'
        );
    ELSIF assigned_role = 'PUBLISHER' THEN
        org_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'organization_name'), ''), user_full_name || ' Studio');
        pub_type_str := UPPER(COALESCE(NEW.raw_user_meta_data->>'publisher_type', 'BRAND'));
        IF pub_type_str IN ('BRAND', 'AGENCY', 'COORDINATOR') THEN
            assigned_pub_type := pub_type_str::publisher_type;
        ELSE
            assigned_pub_type := 'BRAND';
        END IF;

        INSERT INTO public.publisher_profiles (user_id, organization_name, publisher_type, verified)
        VALUES (NEW.id, org_name, assigned_pub_type, FALSE)
        ON CONFLICT (user_id) DO NOTHING;

        INSERT INTO public.notifications (user_id, title, message, link_url)
        VALUES (
            NEW.id,
            'Welcome to Brand & Agency Workspace!',
            'Your publisher workspace is ready. Launch your first campaign and review creator applications.',
            '/publisher/dashboard'
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- =========================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follower_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publisher_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'SUPER_ADMIN' AND is_active = TRUE AND is_suspended = FALSE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.my_creator_id()
RETURNS UUID AS $$
    SELECT id FROM public.creator_profiles WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.my_publisher_id()
RETURNS UUID AS $$
    SELECT id FROM public.publisher_profiles WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Drop & recreate policies cleanly so script is idempotent
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
    END LOOP;
END $$;

-- 1. Profiles
CREATE POLICY "Profiles readable by authenticated users"
    ON public.profiles FOR SELECT TO authenticated
    USING (is_active = TRUE OR id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE TO authenticated
    USING (id = auth.uid() OR public.is_admin())
    WITH CHECK (
        (id = auth.uid() AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()))
        OR public.is_admin()
    );

-- 2. Creator Profiles
CREATE POLICY "Creator profiles readable by authenticated users"
    ON public.creator_profiles FOR SELECT TO authenticated
    USING (TRUE);

CREATE POLICY "Creators manage own creator profile"
    ON public.creator_profiles FOR ALL TO authenticated
    USING (user_id = auth.uid() OR public.is_admin())
    WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 3. Creator Social Accounts
CREATE POLICY "Social accounts readable by authenticated users"
    ON public.creator_social_accounts FOR SELECT TO authenticated
    USING (TRUE);

CREATE POLICY "Creators manage own social accounts"
    ON public.creator_social_accounts FOR ALL TO authenticated
    USING (creator_id = public.my_creator_id() OR public.is_admin())
    WITH CHECK (creator_id = public.my_creator_id() OR public.is_admin());

-- 4. Follower History
CREATE POLICY "Follower history readable by authenticated users"
    ON public.follower_history FOR SELECT TO authenticated
    USING (TRUE);

CREATE POLICY "Creators insert own follower history"
    ON public.follower_history FOR INSERT TO authenticated
    WITH CHECK (
        social_account_id IN (SELECT id FROM public.creator_social_accounts WHERE creator_id = public.my_creator_id())
        OR public.is_admin()
    );

-- 5. Publisher Profiles
CREATE POLICY "Publisher profiles publicly viewable"
    ON public.publisher_profiles FOR SELECT TO anon, authenticated
    USING (TRUE);

CREATE POLICY "Publishers manage own publisher profile"
    ON public.publisher_profiles FOR ALL TO authenticated
    USING (user_id = auth.uid() OR public.is_admin())
    WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 6. Campaigns
CREATE POLICY "Active campaigns publicly viewable"
    ON public.campaigns FOR SELECT TO anon, authenticated
    USING (status = 'ACTIVE' OR publisher_id = public.my_publisher_id() OR public.is_admin());

CREATE POLICY "Publishers insert own campaigns"
    ON public.campaigns FOR INSERT TO authenticated
    WITH CHECK (publisher_id = public.my_publisher_id() OR public.is_admin());

CREATE POLICY "Publishers update own campaigns or admin"
    ON public.campaigns FOR UPDATE TO authenticated
    USING (publisher_id = public.my_publisher_id() OR public.is_admin())
    WITH CHECK (publisher_id = public.my_publisher_id() OR public.is_admin());

CREATE POLICY "Publishers delete own draft campaigns or admin"
    ON public.campaigns FOR DELETE TO authenticated
    USING ((publisher_id = public.my_publisher_id() AND status = 'DRAFT') OR public.is_admin());

-- 7. Campaign Applications
CREATE POLICY "Applications viewable by creator, owning publisher, or admin"
    ON public.campaign_applications FOR SELECT TO authenticated
    USING (
        creator_id = public.my_creator_id()
        OR campaign_id IN (SELECT id FROM public.campaigns WHERE publisher_id = public.my_publisher_id())
        OR public.is_admin()
    );

CREATE POLICY "Creators submit applications to active campaigns"
    ON public.campaign_applications FOR INSERT TO authenticated
    WITH CHECK (
        creator_id = public.my_creator_id()
        AND EXISTS (SELECT 1 FROM public.campaigns WHERE id = campaign_id AND status = 'ACTIVE')
    );

CREATE POLICY "Creators withdraw or publishers review applications"
    ON public.campaign_applications FOR UPDATE TO authenticated
    USING (
        creator_id = public.my_creator_id()
        OR campaign_id IN (SELECT id FROM public.campaigns WHERE publisher_id = public.my_publisher_id())
        OR public.is_admin()
    );

-- 8. Campaign Invitations
CREATE POLICY "Invitations viewable by creator, publisher, or admin"
    ON public.campaign_invitations FOR SELECT TO authenticated
    USING (
        creator_id = public.my_creator_id()
        OR invited_by = public.my_publisher_id()
        OR public.is_admin()
    );

CREATE POLICY "Publishers create invitations for own campaigns"
    ON public.campaign_invitations FOR INSERT TO authenticated
    WITH CHECK (
        invited_by = public.my_publisher_id()
        AND campaign_id IN (SELECT id FROM public.campaigns WHERE publisher_id = public.my_publisher_id())
    );

CREATE POLICY "Creator or publisher updates invitation"
    ON public.campaign_invitations FOR UPDATE TO authenticated
    USING (
        creator_id = public.my_creator_id()
        OR invited_by = public.my_publisher_id()
        OR public.is_admin()
    );

-- 9. Application Status History
CREATE POLICY "Status history readable by stakeholders or admin"
    ON public.application_status_history FOR SELECT TO authenticated
    USING (
        application_id IN (
            SELECT id FROM public.campaign_applications
            WHERE creator_id = public.my_creator_id()
               OR campaign_id IN (SELECT id FROM public.campaigns WHERE publisher_id = public.my_publisher_id())
        )
        OR public.is_admin()
    );

CREATE POLICY "Stakeholders insert status history"
    ON public.application_status_history FOR INSERT TO authenticated
    WITH CHECK (changed_by = auth.uid() OR public.is_admin());

-- 10. Notifications
CREATE POLICY "Users view and update own notifications"
    ON public.notifications FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users mark own notifications read"
    ON public.notifications FOR UPDATE TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admin or self can insert notifications"
    ON public.notifications FOR INSERT TO authenticated
    WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 11. Saved Campaigns
CREATE POLICY "Creators manage own saved campaigns"
    ON public.saved_campaigns FOR ALL TO authenticated
    USING (creator_id = public.my_creator_id() OR public.is_admin())
    WITH CHECK (creator_id = public.my_creator_id() OR public.is_admin());

-- 12. Creator Activities
CREATE POLICY "Creators manage own activities"
    ON public.creator_activities FOR ALL TO authenticated
    USING (creator_id = public.my_creator_id() OR public.is_admin())
    WITH CHECK (creator_id = public.my_creator_id() OR public.is_admin());

-- 13. Creator Settings
CREATE POLICY "Creators manage own settings"
    ON public.creator_settings FOR ALL TO authenticated
    USING (creator_id = public.my_creator_id() OR public.is_admin())
    WITH CHECK (creator_id = public.my_creator_id() OR public.is_admin());

-- 14. Audit Logs
CREATE POLICY "Only super admins view audit logs"
    ON public.audit_logs FOR SELECT TO authenticated
    USING (public.is_admin());

CREATE POLICY "Only super admins insert audit logs"
    ON public.audit_logs FOR INSERT TO authenticated
    WITH CHECK (public.is_admin());

-- 15. Moderation Reports
CREATE POLICY "Reporters and admins view moderation reports"
    ON public.moderation_reports FOR SELECT TO authenticated
    USING (reporter_id = auth.uid() OR public.is_admin());

CREATE POLICY "Authenticated users create moderation reports"
    ON public.moderation_reports FOR INSERT TO authenticated
    WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "Admins resolve moderation reports"
    ON public.moderation_reports FOR UPDATE TO authenticated
    USING (public.is_admin());

-- 16. Platform Settings
CREATE POLICY "Platform settings readable by everyone"
    ON public.platform_settings FOR SELECT TO anon, authenticated
    USING (TRUE);

CREATE POLICY "Only admins update platform settings"
    ON public.platform_settings FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Seed default platform settings
INSERT INTO public.platform_settings (
    id,
    platform_name,
    campaign_moderation_enabled,
    allow_creator_registration,
    allow_publisher_registration,
    default_campaign_visibility,
    allowed_platforms,
    min_payout_amount,
    maintenance_mode
)
VALUES (
    'global_settings',
    'CreatorCollab',
    TRUE,
    TRUE,
    TRUE,
    'PUBLIC',
    ARRAY['INSTAGRAM', 'YOUTUBE']::platform_type[],
    500,
    FALSE
)
ON CONFLICT (id) DO NOTHING;

-- =========================================================================
-- SCHEMA & TABLE GRANTS FOR SUPABASE API ROLES (anon, authenticated, service_role)
-- =========================================================================
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;
