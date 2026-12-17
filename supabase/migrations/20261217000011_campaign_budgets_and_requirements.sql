-- Campaign budget modes (FIXED | NEGOTIABLE | PROFILE_BASED), custom promotion types,
-- normalized campaign_requirements table with RLS, and structured custom_answers + snapshot on applications.

ALTER TABLE public.campaigns
    ADD COLUMN IF NOT EXISTS custom_promotion_type TEXT,
    ADD COLUMN IF NOT EXISTS budget_max NUMERIC(10, 2);

DO $$
DECLARE
    c_name TEXT;
BEGIN
    FOR c_name IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.campaigns'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%budget_mode%'
    LOOP
        EXECUTE format('ALTER TABLE public.campaigns DROP CONSTRAINT %I', c_name);
    END LOOP;
END $$;

ALTER TABLE public.campaigns
    ADD CONSTRAINT campaigns_budget_mode_check
    CHECK (budget_mode IN ('FIXED', 'NEGOTIABLE', 'PROFILE_BASED'));

CREATE TABLE IF NOT EXISTS public.campaign_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    input_type TEXT NOT NULL CHECK (
        input_type IN (
            'SHORT_TEXT',
            'LONG_TEXT',
            'NUMBER',
            'EMAIL',
            'PHONE',
            'URL',
            'YES_NO',
            'SINGLE_SELECT',
            'MULTI_SELECT',
            'DATE'
        )
    ),
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaign_requirements_campaign_order
    ON public.campaign_requirements (campaign_id, display_order);

ALTER TABLE public.campaign_requirements ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.campaign_requirements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.campaign_requirements TO authenticated;

CREATE POLICY campaign_requirements_select_public
    ON public.campaign_requirements
    FOR SELECT
    TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_requirements.campaign_id
              AND c.status::text IN ('PUBLISHED', 'ACTIVE')
        )
    );

CREATE POLICY campaign_requirements_select_owner
    ON public.campaign_requirements
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_requirements.campaign_id
              AND (c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id()))
        )
    );

CREATE POLICY campaign_requirements_insert_owner
    ON public.campaign_requirements
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_requirements.campaign_id
              AND (c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id()))
        )
    );

CREATE POLICY campaign_requirements_update_owner
    ON public.campaign_requirements
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_requirements.campaign_id
              AND (c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id()))
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_requirements.campaign_id
              AND (c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id()))
        )
    );

CREATE POLICY campaign_requirements_delete_owner
    ON public.campaign_requirements
    FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_requirements.campaign_id
              AND (c.owner_id = (SELECT public.my_publisher_id()) OR c.publisher_id = (SELECT public.my_publisher_id()))
        )
    );

CREATE POLICY campaign_requirements_admin_all
    ON public.campaign_requirements
    FOR ALL
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

ALTER TABLE public.campaign_applications
    ALTER COLUMN email SET DEFAULT '',
    ALTER COLUMN email DROP NOT NULL,
    ALTER COLUMN location SET DEFAULT '',
    ALTER COLUMN location DROP NOT NULL,
    ALTER COLUMN availability SET DEFAULT '',
    ALTER COLUMN availability DROP NOT NULL,
    ALTER COLUMN preferred_timings SET DEFAULT '',
    ALTER COLUMN preferred_timings DROP NOT NULL;

ALTER TABLE public.campaign_applications
    ADD COLUMN IF NOT EXISTS budget_mode TEXT NOT NULL DEFAULT 'FIXED',
    ADD COLUMN IF NOT EXISTS custom_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS requirements_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$ BEGIN
    ALTER TABLE public.campaign_applications
        ADD CONSTRAINT campaign_applications_budget_mode_check
        CHECK (budget_mode IN ('FIXED', 'NEGOTIABLE', 'PROFILE_BASED'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_applicant_mobile
    ON public.campaign_applications (campaign_id, regexp_replace(mobile_number, '[^0-9]', '', 'g'))
    WHERE length(regexp_replace(mobile_number, '[^0-9]', '', 'g')) >= 8;

CREATE OR REPLACE VIEW public.public_campaigns AS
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
    created_at,
    custom_promotion_type,
    budget_max
FROM public.campaigns
WHERE status::text = ANY (ARRAY['PUBLISHED'::text, 'ACTIVE'::text]);
