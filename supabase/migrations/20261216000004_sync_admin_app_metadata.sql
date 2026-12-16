-- Sync ADMIN role from auth.users.raw_app_meta_data on UPDATE as well as INSERT
CREATE OR REPLACE FUNCTION public.sync_admin_role_from_app_metadata()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    app_role TEXT;
BEGIN
    app_role := UPPER(COALESCE(NEW.raw_app_meta_data->>'role', ''));
    IF app_role IN ('ADMIN', 'SUPER_ADMIN') THEN
        UPDATE public.profiles SET role = 'ADMIN' WHERE id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_app_metadata_updated
    AFTER UPDATE OF raw_app_meta_data ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.sync_admin_role_from_app_metadata();

REVOKE EXECUTE ON FUNCTION public.sync_admin_role_from_app_metadata() FROM PUBLIC, anon, authenticated;

UPDATE public.profiles p
SET role = 'ADMIN'
FROM auth.users u
WHERE p.id = u.id
  AND UPPER(COALESCE(u.raw_app_meta_data->>'role', '')) IN ('ADMIN', 'SUPER_ADMIN');
