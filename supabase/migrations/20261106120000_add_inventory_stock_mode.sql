BEGIN;
ALTER TABLE public.inventory
  ADD COLUMN IF NOT EXISTS stock_mode text NOT NULL DEFAULT 'detailed'
    CHECK (stock_mode IN ('detailed', 'on_request')),
  ALTER COLUMN quantity DROP NOT NULL;

CREATE OR REPLACE VIEW public.public_inventory
WITH (security_barrier = true, security_invoker = false) AS
SELECT
  id, slug, title, brand, product_type, pricing_mode,
  CASE WHEN stock_mode <> 'on_request' AND contact_visibility = 'public' AND pricing_mode = 'exact_price'
    THEN pricing_note ELSE NULL END AS pricing_note,
  CASE WHEN stock_mode <> 'on_request' AND entry_version = 0 THEN description ELSE NULL END AS description,
  CASE WHEN stock_mode <> 'on_request' THEN flavor ELSE NULL END AS flavor, nicotine, puff, e_liquid, production_date_text,
  CASE WHEN stock_mode <> 'on_request' AND contact_visibility = 'public' AND pricing_mode = 'exact_price'
    THEN price ELSE NULL END AS price,
  CASE WHEN stock_mode <> 'on_request' THEN quantity ELSE NULL END AS quantity,
  CASE WHEN stock_mode <> 'on_request' AND moq_public THEN moq ELSE NULL END AS moq,
  market, featured_markets, market_access_note, warehouse_location, images,
  status, contact_visibility, is_featured, is_urgent_clearance,
  CASE WHEN stock_mode <> 'on_request' THEN last_verified_at ELSE NULL END AS last_verified_at,
  created_at, updated_at,
  entry_version, model_name, product_highlight,
  CASE WHEN stock_mode <> 'on_request' AND jsonb_typeof(stock_rows) = 'array' THEN
    (SELECT jsonb_agg(jsonb_build_object(
      'flavor', row->>'flavor', 'configuration', row->>'configuration',
      'nicotine', row->>'nicotine', 'quantity', row->'quantity'
    )) FROM jsonb_array_elements(stock_rows) AS row)
    ELSE NULL END AS stock_rows,
  stock_notes,
  CASE WHEN jsonb_typeof(product_parameters) = 'array' THEN
    (SELECT jsonb_agg(jsonb_build_object('name', pair->>'name', 'value', pair->>'value'))
      FROM jsonb_array_elements(product_parameters) AS pair)
    ELSE NULL END AS product_parameters,
  moq_public, stock_mode
FROM public.inventory WHERE status IN ('active', 'sold');

ALTER VIEW public.public_inventory OWNER TO postgres;
REVOKE ALL ON public.public_inventory FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_inventory TO anon, authenticated, service_role;
COMMENT ON VIEW public.public_inventory IS
  'Public inventory only: reviewed fields; prices and MOQ masked; no source documents or internal fields. Legacy content remains compatible.';
NOTIFY pgrst, 'reload schema';
COMMIT;
