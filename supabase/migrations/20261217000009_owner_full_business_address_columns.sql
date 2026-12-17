-- Expand existing publisher_profiles with complete business address & account_status columns
-- Update handle_new_user and add transactional finalize_owner_registration_v2 RPC.
-- Additive and non-destructive.

ALTER TABLE public.publisher_profiles
    ADD COLUMN IF NOT EXISTS full_name TEXT,
    ADD COLUMN IF NOT EXISTS address_line_1 TEXT,
    ADD COLUMN IF NOT EXISTS address_line_2 TEXT,
    ADD COLUMN IF NOT EXISTS state TEXT,
    ADD COLUMN IF NOT EXISTS postal_code TEXT,
    ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'India',
    ADD COLUMN IF NOT EXISTS work_email TEXT,
    ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION';

DO $$ BEGIN
    ALTER TABLE public.publisher_profiles
        ADD CONSTRAINT publisher_profiles_account_status_check
        CHECK (account_status IN ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

UPDATE public.publisher_profiles pub
SET full_name = COALESCE(pub.full_name, prof.full_name),
    work_email = COALESCE(pub.work_email, LOWER(prof.email)),
    account_status = CASE
        WHEN prof.is_suspended THEN 'SUSPENDED'
        WHEN prof.is_active THEN 'ACTIVE'
        ELSE 'PENDING_VERIFICATION'
    END
FROM public.profiles prof
WHERE prof.id = pub.user_id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_publisher_profiles_work_email_unique
    ON public.publisher_profiles (LOWER(work_email))
    WHERE work_email IS NOT NULL;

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
    is_email_confirmed BOOLEAN;
BEGIN
    app_role := UPPER(COALESCE(NEW.raw_app_meta_data->>'role', ''));
    IF app_role IN ('ADMIN', 'SUPER_ADMIN') THEN
        assigned_role := 'ADMIN';
    ELSE
        assigned_role := 'OWNER';
    END IF;

    is_email_confirmed := (NEW.email_confirmed_at IS NOT NULL);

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
        is_email_confirmed OR (assigned_role = 'ADMIN'),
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

        INSERT INTO public.publisher_profiles (
            user_id, full_name, organization_name, publisher_type,
            address_line_1, address_line_2, city, state, postal_code, country,
            website_url, work_email, phone, verified, account_status
        )
        VALUES (
            NEW.id,
            user_full_name,
            org_name,
            assigned_pub_type,
            NULLIF(TRIM(NEW.raw_user_meta_data->>'address_line_1'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'address_line_2'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'city'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'state'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'postal_code'), ''),
            COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'country'), ''), 'India'),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'website_url'), ''),
            LOWER(COALESCE(NEW.email, '')),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), ''),
            FALSE,
            CASE WHEN is_email_confirmed THEN 'ACTIVE' ELSE 'PENDING_VERIFICATION' END
        )
        ON CONFLICT (user_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.finalize_owner_registration_v2(
    p_user_id UUID,
    p_full_name TEXT,
    p_business_name TEXT,
    p_business_type TEXT,
    p_address_line_1 TEXT,
    p_address_line_2 TEXT,
    p_city TEXT,
    p_state TEXT,
    p_postal_code TEXT,
    p_country TEXT,
    p_website_url TEXT,
    p_phone TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    auth_rec RECORD;
    clean_full_name TEXT;
    clean_business_name TEXT;
    clean_address_1 TEXT;
    clean_address_2 TEXT;
    clean_city TEXT;
    clean_state TEXT;
    clean_postal TEXT;
    clean_country TEXT;
    clean_website TEXT;
    clean_phone TEXT;
    assigned_role public.user_role := 'OWNER';
    existing_role_text TEXT;
    assigned_pub_type public.publisher_type;
    out_publisher_id UUID;
BEGIN
    SELECT id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data
    INTO auth_rec
    FROM auth.users
    WHERE id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'AUTH_USER_NOT_FOUND';
    END IF;

    IF auth_rec.email_confirmed_at IS NULL THEN
        RAISE EXCEPTION 'EMAIL_NOT_CONFIRMED';
    END IF;

    SELECT role::text INTO existing_role_text
    FROM public.profiles
    WHERE id = p_user_id;

    IF UPPER(COALESCE(existing_role_text, auth_rec.raw_app_meta_data->>'role', '')) IN ('ADMIN', 'SUPER_ADMIN') THEN
        assigned_role := 'ADMIN';
    END IF;

    clean_full_name := COALESCE(
        NULLIF(TRIM(p_full_name), ''),
        NULLIF(TRIM(auth_rec.raw_user_meta_data->>'full_name'), ''),
        SPLIT_PART(COALESCE(auth_rec.email, 'owner@creatorscampaign.com'), '@', 1)
    );
    clean_business_name := COALESCE(
        NULLIF(TRIM(p_business_name), ''),
        NULLIF(TRIM(auth_rec.raw_user_meta_data->>'business_name'), ''),
        clean_full_name || ' Studio'
    );
    clean_address_1 := COALESCE(NULLIF(TRIM(p_address_line_1), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'address_line_1'), ''));
    clean_address_2 := COALESCE(NULLIF(TRIM(p_address_line_2), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'address_line_2'), ''));
    clean_city := COALESCE(NULLIF(TRIM(p_city), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'city'), ''));
    clean_state := COALESCE(NULLIF(TRIM(p_state), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'state'), ''));
    clean_postal := COALESCE(NULLIF(TRIM(p_postal_code), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'postal_code'), ''));
    clean_country := COALESCE(NULLIF(TRIM(p_country), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'country'), ''), 'India');
    clean_website := COALESCE(NULLIF(TRIM(p_website_url), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'website_url'), ''));
    clean_phone := COALESCE(NULLIF(TRIM(p_phone), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'phone'), ''));

    assigned_pub_type := CASE UPPER(COALESCE(p_business_type, auth_rec.raw_user_meta_data->>'business_type', 'BRAND'))
        WHEN 'AGENCY' THEN 'AGENCY'::public.publisher_type
        WHEN 'COORDINATOR' THEN 'COORDINATOR'::public.publisher_type
        ELSE 'BRAND'::public.publisher_type
    END;

    INSERT INTO public.profiles (
        id, email, full_name, display_name, phone, city, role, is_active, is_suspended, created_at, updated_at
    )
    VALUES (
        p_user_id,
        LOWER(COALESCE(auth_rec.email, '')),
        clean_full_name,
        SPLIT_PART(clean_full_name, ' ', 1),
        clean_phone,
        clean_city,
        assigned_role,
        TRUE,
        FALSE,
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        display_name = EXCLUDED.display_name,
        phone = EXCLUDED.phone,
        city = EXCLUDED.city,
        role = CASE
            WHEN public.profiles.role::text IN ('ADMIN', 'SUPER_ADMIN') THEN public.profiles.role
            ELSE 'OWNER'::public.user_role
        END,
        is_active = TRUE,
        is_suspended = FALSE,
        updated_at = NOW();

    INSERT INTO public.publisher_profiles (
        user_id, full_name, organization_name, publisher_type,
        address_line_1, address_line_2, city, state, postal_code, country,
        website_url, work_email, phone, verified, account_status, created_at, updated_at
    )
    VALUES (
        p_user_id,
        clean_full_name,
        clean_business_name,
        assigned_pub_type,
        clean_address_1,
        clean_address_2,
        clean_city,
        clean_state,
        clean_postal,
        clean_country,
        clean_website,
        LOWER(COALESCE(auth_rec.email, '')),
        clean_phone,
        FALSE,
        'ACTIVE',
        NOW(),
        NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        organization_name = EXCLUDED.organization_name,
        publisher_type = EXCLUDED.publisher_type,
        address_line_1 = EXCLUDED.address_line_1,
        address_line_2 = EXCLUDED.address_line_2,
        city = EXCLUDED.city,
        state = EXCLUDED.state,
        postal_code = EXCLUDED.postal_code,
        country = EXCLUDED.country,
        website_url = EXCLUDED.website_url,
        work_email = EXCLUDED.work_email,
        phone = EXCLUDED.phone,
        account_status = 'ACTIVE',
        updated_at = NOW()
    RETURNING id INTO out_publisher_id;

    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE user_id = p_user_id) THEN
        INSERT INTO public.notifications (user_id, title, message, link_url)
        VALUES (
            p_user_id,
            'Welcome to CREATORS CAMPAIGN',
            'Businesses Create. Creators Apply. Launch your first promotional campaign to receive creator applications.',
            '/campaigns/new'
        );
    END IF;

    RETURN jsonb_build_object(
        'user_id', p_user_id,
        'publisher_id', out_publisher_id,
        'email', LOWER(COALESCE(auth_rec.email, '')),
        'role', assigned_role::text,
        'account_status', 'ACTIVE',
        'is_active', TRUE
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.finalize_owner_registration_v2(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_owner_registration_v2(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
