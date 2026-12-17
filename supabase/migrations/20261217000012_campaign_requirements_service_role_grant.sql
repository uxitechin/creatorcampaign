-- Ensure server-side service_role routes can read and manage campaign_requirements reliably.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_requirements TO service_role;
