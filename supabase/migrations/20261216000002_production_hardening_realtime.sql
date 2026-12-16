-- =========================================================================
-- CREATORS CAMPAIGN — PRODUCTION HARDENING, RLS, TRIGGERS & REALTIME
-- Safe idempotent migration enforcing least-privilege access & Realtime.
-- =========================================================================

-- Ensure platform_settings row exists with CREATORS CAMPAIGN defaults
ALTER TABLE public.platform_settings
    ADD COLUMN IF NOT EXISTS require_campaign_approval BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS allow_owner_registration BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS min_campaign_budget NUMERIC(10, 2) NOT NULL DEFAULT 500,
    ADD COLUMN IF NOT EXISTS support_email TEXT NOT NULL DEFAULT 'support@creatorscampaign.com';

INSERT INTO public.platform_settings (
    id,
    platform_name,
    require_campaign_approval,
    allow_owner_registration,
    maintenance_mode,
    min_campaign_budget,
    support_email
)
VALUES (
    'global_settings',
    'CREATORS CAMPAIGN',
    TRUE,
    TRUE,
    FALSE,
    500,
    'support@creatorscampaign.com'
)
ON CONFLICT (id) DO NOTHING;

-- Seed baseline promotion categories idempotently
INSERT INTO public.campaign_categories (name, slug, description, is_active)
VALUES
    ('Food & Cafes', 'food-cafes', 'Restaurants, cloud kitchens, specialty coffee bars, and artisanal beverage launches.', TRUE),
    ('Fashion & Beauty', 'fashion-beauty', 'Skincare drops, apparel collections, grooming kits, and seasonal lookbooks.', TRUE),
    ('Tech & Gadgets', 'tech-gadgets', 'Consumer audio, smart home devices, desk gear, and software product demos.', TRUE),
    ('Lifestyle & Daily Vlogs', 'lifestyle-vlogs', 'Day-in-the-life reels, home decor features, and product integrations.', TRUE),
    ('Fitness & Wellness', 'fitness-wellness', 'Activewear, nutrition bars, boutique studio passes, and wellness retreats.', TRUE),
    ('Travel & Hospitality', 'travel-hospitality', 'Boutique hotels, weekend resorts, experiential stays, and local city guides.', TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Performance & data-integrity indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_status_created ON public.campaigns(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_owner ON public.campaigns(owner_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_publisher ON public.campaigns(publisher_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_category ON public.campaigns(category);
CREATE INDEX IF NOT EXISTS idx_applications_campaign ON public.campaign_applications(campaign_id);
CREATE INDEX IF NOT EXISTS idx_applications_owner ON public.campaign_applications(owner_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.campaign_applications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications(user_id, created_at DESC);

-- Prevent duplicate applications per campaign by normalized email
CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_applicant_email
    ON public.campaign_applications (campaign_id, LOWER(TRIM(email)))
    WHERE COALESCE(TRIM(email), '') <> '';

-- Safe public view omitting owner_id / publisher_id / moderation internals
CREATE OR REPLACE VIEW public.public_campaigns
WITH (security_invoker = true) AS
SELECT
    id,
    title,
    brand_name,
    category,
    description,
    platform,
    campaign_type,
    location,
    budget,
    budget_mode,
    required_influencer_count,
    filled_slots,
    start_date,
    application_deadline,
    required_timings,
    content_instructions,
    special_requirements,
    status,
    applications_count,
    created_at
FROM public.campaigns
WHERE status::text IN ('PUBLISHED', 'ACTIVE');

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_publisher_profiles_updated_at ON public.publisher_profiles;
CREATE TRIGGER trg_publisher_profiles_updated_at BEFORE UPDATE ON public.publisher_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER trg_campaigns_updated_at BEFORE UPDATE ON public.campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.campaign_applications;
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.campaign_applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.campaign_categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.campaign_categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_updated_at BEFORE UPDATE ON public.platform_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Hardened auth user provisioning:
-- Security: raw_user_meta_data can NEVER grant ADMIN or SUPER_ADMIN.
-- Admin role is assigned strictly via raw_app_meta_data or privileged backend RPC.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    app_role TEXT;
    assigned_role public.user_role;
    user_full_name TEXT;
    org_name TEXT;
    pub_type_str TEXT;
    assigned_pub_type public.publisher_type;
BEGIN
    app_role := UPPER(COALESCE(NEW.raw_app_meta_data->>'role', ''));
    IF app_role IN ('ADMIN', 'SUPER_ADMIN') THEN
        assigned_role := 'ADMIN';
    ELSE
        assigned_role := 'OWNER';
    END IF;

    user_full_name := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
        SPLIT_PART(COALESCE(NEW.email, 'user@creatorscampaign.com'), '@', 1)
    );

    INSERT INTO public.profiles (id, email, full_name, display_name, phone, city, role, is_active, is_suspended)
    VALUES (
        NEW.id,
        LOWER(COALESCE(NEW.email, '')),
        user_full_name,
        SPLIT_PART(user_full_name, ' ', 1),
        NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data->>'city'), ''),
        assigned_role,
        TRUE,
        FALSE
    )
    ON CONFLICT (id) DO NOTHING;

    IF assigned_role = 'OWNER' THEN
        org_name := COALESCE(
            NULLIF(TRIM(NEW.raw_user_meta_data->>'business_name'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'organization_name'), ''),
            user_full_name || ' Studio'
        );
        pub_type_str := UPPER(COALESCE(NEW.raw_user_meta_data->>'business_type', NEW.raw_user_meta_data->>'publisher_type', 'BRAND'));
        IF pub_type_str IN ('BRAND', 'AGENCY', 'COORDINATOR') THEN
            assigned_pub_type := pub_type_str::public.publisher_type;
        ELSE
            assigned_pub_type := 'BRAND';
        END IF;

        INSERT INTO public.publisher_profiles (user_id, organization_name, publisher_type, city, phone, verified)
        VALUES (
            NEW.id,
            org_name,
            assigned_pub_type,
            NULLIF(TRIM(NEW.raw_user_meta_data->>'city'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), ''),
            FALSE
        )
        ON CONFLICT (user_id) DO NOTHING;

        INSERT INTO public.notifications (user_id, title, message, link_url)
        VALUES (
            NEW.id,
            'Welcome to CREATORS CAMPAIGN',
            'Businesses Create. Creators Apply. Launch your first promotional campaign to receive creator applications.',
            '/campaigns/new'
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Atomic counters + live notification on creator application
CREATE OR REPLACE FUNCTION public.sync_campaign_counters_and_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    target_campaign_id UUID;
    owner_user_id UUID;
    camp_title TEXT;
BEGIN
    target_campaign_id := COALESCE(NEW.campaign_id, OLD.campaign_id);

    UPDATE public.campaigns c
    SET
        applications_count = (
            SELECT COUNT(*)::INTEGER FROM public.campaign_applications a WHERE a.campaign_id = target_campaign_id
        ),
        filled_slots = (
            SELECT COUNT(*)::INTEGER FROM public.campaign_applications a WHERE a.campaign_id = target_campaign_id AND a.status = 'ACCEPTED'
        )
    WHERE c.id = target_campaign_id;

    IF TG_OP = 'INSERT' THEN
        SELECT p.user_id, c.title
        INTO owner_user_id, camp_title
        FROM public.campaigns c
        JOIN public.publisher_profiles p ON p.id = COALESCE(c.owner_id, c.publisher_id)
        WHERE c.id = NEW.campaign_id;

        IF owner_user_id IS NOT NULL THEN
            INSERT INTO public.notifications (user_id, title, message, link_url)
            VALUES (
                owner_user_id,
                'New Creator Application',
                COALESCE(NULLIF(TRIM(NEW.full_name), ''), 'A creator') || ' applied to "' || COALESCE(camp_title, 'your campaign') || '".',
                '/influencers/interested'
            );
        END IF;
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_campaign_counters_and_notify ON public.campaign_applications;
CREATE TRIGGER trg_sync_campaign_counters_and_notify
    AFTER INSERT OR UPDATE OF status OR DELETE ON public.campaign_applications
    FOR EACH ROW EXECUTE FUNCTION public.sync_campaign_counters_and_notify();

-- Prevent Owners from bypassing Admin approval by publishing their own campaigns directly
CREATE OR REPLACE FUNCTION public.enforce_campaign_status_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF public.is_admin() OR current_setting('role', true) = 'service_role' THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status::text IN ('PUBLISHED', 'ACTIVE') THEN
            NEW.status := 'PENDING_APPROVAL';
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.status::text IN ('PUBLISHED', 'ACTIVE', 'REJECTED')
           AND OLD.status::text NOT IN ('PUBLISHED', 'ACTIVE') THEN
            RAISE EXCEPTION 'Only an administrator can publish or reject campaigns.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_campaign_status_guard ON public.campaigns;
CREATE TRIGGER trg_enforce_campaign_status_guard
    BEFORE INSERT OR UPDATE ON public.campaigns
    FOR EACH ROW EXECUTE FUNCTION public.enforce_campaign_status_guard();

-- =========================================================================
-- LEAST-PRIVILEGE GRANTS & ROW-LEVEL SECURITY
-- =========================================================================
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;

-- Anon can ONLY read non-sensitive columns of published campaigns, active categories, and non-secret settings
GRANT SELECT (
    id, title, brand_name, category, description, platform, campaign_type,
    location, budget, budget_mode, required_influencer_count, filled_slots,
    start_date, application_deadline, required_timings, content_instructions,
    special_requirements, status, applications_count, created_at, updated_at
) ON public.campaigns TO anon;
GRANT SELECT ON public.public_campaigns TO anon, authenticated;
GRANT SELECT ON public.campaign_categories TO anon, authenticated;
GRANT SELECT ON public.platform_settings TO anon, authenticated;

-- Authenticated Owner / Admin grants (enforced strictly row-by-row via RLS)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.publisher_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT SELECT, UPDATE ON public.campaign_applications TO authenticated;
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.campaign_categories TO authenticated;
GRANT INSERT, UPDATE ON public.platform_settings TO authenticated;
GRANT SELECT ON public.contact_messages TO authenticated;

-- Enable RLS on all exposed public tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publisher_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Clear existing public policies before applying hardened set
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

-- Profiles: Users read/update own profile (cannot change own role/suspension); Admins read/manage all
CREATE POLICY "Profiles readable by self or admin"
    ON public.profiles FOR SELECT TO authenticated
    USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Profiles updatable by self without role escalation or admin"
    ON public.profiles FOR UPDATE TO authenticated
    USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
    WITH CHECK (
        (SELECT public.is_admin())
        OR (
            id = (SELECT auth.uid())
            AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
            AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
            AND is_suspended = (SELECT p.is_suspended FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
        )
    );

-- Creator Profiles (legacy compatibility): Self or Admin
CREATE POLICY "Creator profiles readable by self or admin"
    ON public.creator_profiles FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

-- Publisher Profiles (Owners): NO anon read! Only self or Admin
CREATE POLICY "Owners view and manage own publisher profile or admin"
    ON public.publisher_profiles FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Owners update own publisher profile or admin"
    ON public.publisher_profiles FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
    WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

-- Campaign Categories: Public reads active categories; Admin manages inserts/updates/deletes
CREATE POLICY "Active categories readable publicly"
    ON public.campaign_categories FOR SELECT TO anon, authenticated
    USING (is_active = TRUE OR (SELECT public.is_admin()));

CREATE POLICY "Admins insert categories"
    ON public.campaign_categories FOR INSERT TO authenticated
    WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "Admins update categories"
    ON public.campaign_categories FOR UPDATE TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "Admins delete categories"
    ON public.campaign_categories FOR DELETE TO authenticated
    USING ((SELECT public.is_admin()));

-- Campaigns: Public sees PUBLISHED/ACTIVE only; Owners see & manage only own; Admin manages all
CREATE POLICY "Published campaigns publicly readable; owners see own; admins see all"
    ON public.campaigns FOR SELECT TO anon, authenticated
    USING (
        status::text IN ('PUBLISHED', 'ACTIVE')
        OR owner_id = (SELECT public.my_publisher_id())
        OR publisher_id = (SELECT public.my_publisher_id())
        OR (SELECT public.is_admin())
    );

CREATE POLICY "Owners insert own campaigns or admin"
    ON public.campaigns FOR INSERT TO authenticated
    WITH CHECK (
        (
            (owner_id = (SELECT public.my_publisher_id()) OR owner_id IS NULL)
            AND publisher_id = (SELECT public.my_publisher_id())
        )
        OR (SELECT public.is_admin())
    );

CREATE POLICY "Owners update own campaigns or admin"
    ON public.campaigns FOR UPDATE TO authenticated
    USING (
        owner_id = (SELECT public.my_publisher_id())
        OR publisher_id = (SELECT public.my_publisher_id())
        OR (SELECT public.is_admin())
    )
    WITH CHECK (
        (
            (owner_id = (SELECT public.my_publisher_id()) OR owner_id IS NULL)
            AND publisher_id = (SELECT public.my_publisher_id())
        )
        OR (SELECT public.is_admin())
    );

CREATE POLICY "Owners delete own drafts or admin"
    ON public.campaigns FOR DELETE TO authenticated
    USING (
        ((owner_id = (SELECT public.my_publisher_id()) OR publisher_id = (SELECT public.my_publisher_id())) AND status = 'DRAFT')
        OR (SELECT public.is_admin())
    );

-- Campaign Applications: Zero public/anon access; Owners view/decide only own campaign applications; Admin sees all
CREATE POLICY "Applications readable only by owning business owner or admin"
    ON public.campaign_applications FOR SELECT TO authenticated
    USING (
        owner_id = (SELECT public.my_publisher_id())
        OR campaign_id IN (
            SELECT c.id FROM public.campaigns c
            WHERE c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id())
        )
        OR (SELECT public.is_admin())
    );

CREATE POLICY "Owners update own application decisions or admin"
    ON public.campaign_applications FOR UPDATE TO authenticated
    USING (
        owner_id = (SELECT public.my_publisher_id())
        OR campaign_id IN (
            SELECT c.id FROM public.campaigns c
            WHERE c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id())
        )
        OR (SELECT public.is_admin())
    )
    WITH CHECK (
        owner_id = (SELECT public.my_publisher_id())
        OR campaign_id IN (
            SELECT c.id FROM public.campaigns c
            WHERE c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id())
        )
        OR (SELECT public.is_admin())
    );

-- Notifications: Self or Admin
CREATE POLICY "Users read own notifications or admin"
    ON public.notifications FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "Users mark own notifications read or admin"
    ON public.notifications FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
    WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

-- Audit Logs: Admin only
CREATE POLICY "Admins read and insert audit logs"
    ON public.audit_logs FOR SELECT TO authenticated
    USING ((SELECT public.is_admin()));

CREATE POLICY "Admins insert audit logs"
    ON public.audit_logs FOR INSERT TO authenticated
    WITH CHECK ((SELECT public.is_admin()));

-- Platform Settings: Public read; Admin insert/update
CREATE POLICY "Settings readable publicly"
    ON public.platform_settings FOR SELECT TO anon, authenticated
    USING (TRUE);

CREATE POLICY "Admins insert platform settings"
    ON public.platform_settings FOR INSERT TO authenticated
    WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "Admins update platform settings"
    ON public.platform_settings FOR UPDATE TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

-- Contact messages: Admin read only (public inserts via server API)
CREATE POLICY "Admins read contact messages"
    ON public.contact_messages FOR SELECT TO authenticated
    USING ((SELECT public.is_admin()));

-- =========================================================================
-- SUPABASE REALTIME PUBLICATION
-- =========================================================================
DO $$
DECLARE
    tbl TEXT;
    target_tables TEXT[] := ARRAY['campaigns', 'campaign_applications', 'notifications', 'campaign_categories', 'publisher_profiles', 'platform_settings'];
BEGIN
    FOREACH tbl IN ARRAY target_tables LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = tbl
        ) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
        END IF;
    END LOOP;
END $$;
