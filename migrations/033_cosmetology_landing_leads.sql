ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS lead_source text,
  ADD COLUMN IF NOT EXISTS landing_details jsonb;

UPDATE public.contact_messages
SET lead_source = 'pg-diploma-cosmetology-aesthetic-medicine'
WHERE lead_source IS NULL
  AND course ILIKE '%cosmetology%aesthetic medicine%'
  AND message LIKE 'Programme enquiry. Qualification: %. City: %. Preferred contact time: %.';

CREATE INDEX IF NOT EXISTS idx_contact_messages_lead_source_created
  ON public.contact_messages (lead_source, created_at DESC)
  WHERE lead_source IS NOT NULL;

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Landing leads require server access" ON public.contact_messages;
CREATE POLICY "Landing leads require server access" ON public.contact_messages
  AS RESTRICTIVE FOR ALL TO public
  USING (lead_source IS NULL)
  WITH CHECK (lead_source IS NULL);

NOTIFY pgrst, 'reload schema';
