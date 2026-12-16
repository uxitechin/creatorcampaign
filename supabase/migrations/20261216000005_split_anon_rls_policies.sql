-- Scope mixed RLS SELECT policies strictly to authenticated, and add zero-function anon SELECT policies.
ALTER POLICY "Published campaigns publicly readable; owners see own; admins see all"
    ON public.campaigns TO authenticated;

CREATE POLICY "Anon reads published campaigns"
    ON public.campaigns FOR SELECT TO anon
    USING (status::text IN ('PUBLISHED', 'ACTIVE'));

ALTER POLICY "Active categories readable publicly"
    ON public.campaign_categories TO authenticated;

CREATE POLICY "Anon reads active categories"
    ON public.campaign_categories FOR SELECT TO anon
    USING (is_active = TRUE);
