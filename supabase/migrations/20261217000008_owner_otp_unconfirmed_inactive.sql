-- Ensure unconfirmed Owner signups remain inactive until OTP verification finalizes the account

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

        IF is_email_confirmed THEN
            INSERT INTO public.notifications (user_id, title, message, link_url)
            VALUES (
                NEW.id,
                'Welcome to CREATORS CAMPAIGN',
                'Businesses Create. Creators Apply. Launch your first promotional campaign to receive creator applications.',
                '/campaigns/new'
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
