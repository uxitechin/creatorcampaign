-- Atomic transaction helper to finalize Owner profile & publisher_profiles ONLY after email OTP verification.
-- Additive and non-destructive.

CREATE OR REPLACE FUNCTION public.finalize_owner_registration(
    p_user_id UUID,
    p_full_name TEXT,
    p_business_name TEXT,
    p_business_type TEXT,
    p_city TEXT,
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
    clean_city TEXT;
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
    clean_city := COALESCE(NULLIF(TRIM(p_city), ''), NULLIF(TRIM(auth_rec.raw_user_meta_data->>'city'), ''));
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
        user_id, organization_name, publisher_type, city, phone, verified, created_at, updated_at
    )
    VALUES (
        p_user_id,
        clean_business_name,
        assigned_pub_type,
        clean_city,
        clean_phone,
        FALSE,
        NOW(),
        NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
        organization_name = EXCLUDED.organization_name,
        publisher_type = EXCLUDED.publisher_type,
        city = EXCLUDED.city,
        phone = EXCLUDED.phone,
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
        'is_active', TRUE
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.finalize_owner_registration(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_owner_registration(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
