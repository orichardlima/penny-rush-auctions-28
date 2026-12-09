CREATE SCHEMA IF NOT EXISTS private;

ALTER FUNCTION public.manager_set_influencer_commission_rates(uuid, numeric, numeric) SET SCHEMA private;

REVOKE ALL ON FUNCTION private.manager_set_influencer_commission_rates(uuid, numeric, numeric) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.manager_set_influencer_commission_rates(uuid, numeric, numeric) TO authenticated, service_role;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE FUNCTION public.manager_set_influencer_commission_rates(
  p_influencer_affiliate_id uuid,
  p_first_rate numeric,
  p_repurchase_rate numeric
)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT private.manager_set_influencer_commission_rates(
    p_influencer_affiliate_id,
    p_first_rate,
    p_repurchase_rate
  );
$$;

REVOKE ALL ON FUNCTION public.manager_set_influencer_commission_rates(uuid, numeric, numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.manager_set_influencer_commission_rates(uuid, numeric, numeric) TO authenticated, service_role;
