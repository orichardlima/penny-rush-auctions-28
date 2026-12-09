CREATE OR REPLACE FUNCTION public.manager_set_influencer_commission_rates(
  p_influencer_affiliate_id uuid,
  p_first_rate numeric,
  p_repurchase_rate numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_manager_affiliate_id uuid;
  v_old_first numeric;
  v_old_repurchase numeric;
  v_new_first numeric;
  v_new_repurchase numeric;
  v_influencer_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória' USING ERRCODE = '42501';
  END IF;

  SELECT a.id INTO v_manager_affiliate_id
  FROM public.affiliates a
  WHERE a.user_id = auth.uid()
    AND a.role = 'manager'
    AND a.status = 'active'
  LIMIT 1;

  IF v_manager_affiliate_id IS NULL THEN
    RAISE EXCEPTION 'Apenas um gerente ativo pode configurar comissões de influencers' USING ERRCODE = '42501';
  END IF;

  IF p_influencer_affiliate_id IS NULL THEN
    RAISE EXCEPTION 'Influencer não informado' USING ERRCODE = '22023';
  END IF;

  IF p_first_rate IS NULL OR p_repurchase_rate IS NULL
     OR p_first_rate < 0 OR p_first_rate > 80
     OR p_repurchase_rate < 0 OR p_repurchase_rate > 20 THEN
    RAISE EXCEPTION 'Taxas inválidas: primeira compra deve ficar entre 0 e 80; recompra entre 0 e 20' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.affiliate_managers am
    WHERE am.manager_affiliate_id = v_manager_affiliate_id
      AND am.influencer_affiliate_id = p_influencer_affiliate_id
  ) THEN
    RAISE EXCEPTION 'Este influencer não pertence à sua rede' USING ERRCODE = '42501';
  END IF;

  SELECT a.commission_rate, a.repurchase_commission_rate, a.role
  INTO v_old_first, v_old_repurchase, v_influencer_role
  FROM public.affiliates a
  WHERE a.id = p_influencer_affiliate_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Influencer não encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF v_influencer_role <> 'influencer' THEN
    RAISE EXCEPTION 'A conta vinculada precisa ter o papel de influencer' USING ERRCODE = '22023';
  END IF;

  v_new_first := round(p_first_rate, 2);
  v_new_repurchase := round(p_repurchase_rate, 2);

  IF v_old_first = v_new_first AND v_old_repurchase IS NOT DISTINCT FROM v_new_repurchase THEN
    RETURN jsonb_build_object(
      'updated', false,
      'influencer_affiliate_id', p_influencer_affiliate_id,
      'commission_rate', v_new_first,
      'repurchase_commission_rate', v_new_repurchase
    );
  END IF;

  UPDATE public.affiliates
  SET commission_rate = v_new_first,
      repurchase_commission_rate = v_new_repurchase
  WHERE id = p_influencer_affiliate_id;

  INSERT INTO public.affiliate_manager_audit (
    manager_affiliate_id,
    influencer_affiliate_id,
    action_type,
    performed_by,
    old_value,
    new_value,
    notes
  ) VALUES (
    v_manager_affiliate_id,
    p_influencer_affiliate_id,
    'commission_rates_changed',
    auth.uid(),
    jsonb_build_object(
      'commission_rate', v_old_first,
      'repurchase_commission_rate', v_old_repurchase
    ),
    jsonb_build_object(
      'commission_rate', v_new_first,
      'repurchase_commission_rate', v_new_repurchase
    ),
    'Válido somente para compras futuras; comissões históricas preservadas'
  );

  RETURN jsonb_build_object(
    'updated', true,
    'influencer_affiliate_id', p_influencer_affiliate_id,
    'commission_rate', v_new_first,
    'repurchase_commission_rate', v_new_repurchase
  );
END;
$$;

REVOKE ALL ON FUNCTION public.manager_set_influencer_commission_rates(uuid, numeric, numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.manager_set_influencer_commission_rates(uuid, numeric, numeric) TO authenticated, service_role;

DROP FUNCTION public.get_manager_influencer_metrics(uuid);

CREATE FUNCTION public.get_manager_influencer_metrics(p_manager_affiliate_id uuid)
RETURNS TABLE(
  link_id uuid,
  influencer_affiliate_id uuid,
  influencer_user_id uuid,
  affiliate_code text,
  full_name text,
  email text,
  status text,
  override_rate numeric,
  recruited_at timestamp with time zone,
  total_clicks bigint,
  total_signups bigint,
  unique_buyers bigint,
  conversion_rate numeric,
  total_sales numeric,
  total_commission numeric,
  total_override numeric,
  commission_rate numeric,
  repurchase_commission_rate numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_affiliate_id uuid;
BEGIN
  SELECT id INTO v_caller_affiliate_id
  FROM public.affiliates
  WHERE user_id = auth.uid()
  LIMIT 1;

  IF v_caller_affiliate_id IS NULL OR (v_caller_affiliate_id <> p_manager_affiliate_id AND NOT is_admin_user(auth.uid())) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  RETURN QUERY
  SELECT
    am.id AS link_id,
    am.influencer_affiliate_id,
    a.user_id AS influencer_user_id,
    a.affiliate_code,
    COALESCE(p.full_name, 'Sem nome') AS full_name,
    COALESCE(p.email, '') AS email,
    am.status,
    am.override_rate,
    a.recruited_at,
    COALESCE((SELECT COUNT(*) FROM public.affiliate_referrals ar
              WHERE ar.affiliate_id = am.influencer_affiliate_id), 0) AS total_clicks,
    COALESCE((SELECT COUNT(*) FROM public.affiliate_referrals ar
              WHERE ar.affiliate_id = am.influencer_affiliate_id AND ar.referred_user_id IS NOT NULL), 0) AS total_signups,
    COALESCE((SELECT COUNT(DISTINCT ac.referred_user_id) FROM public.affiliate_commissions ac
              WHERE ac.affiliate_id = am.influencer_affiliate_id), 0) AS unique_buyers,
    CASE
      WHEN COALESCE((SELECT COUNT(*) FROM public.affiliate_referrals ar
                     WHERE ar.affiliate_id = am.influencer_affiliate_id), 0) = 0 THEN 0
      ELSE ROUND(
        (COALESCE((SELECT COUNT(DISTINCT ac.referred_user_id) FROM public.affiliate_commissions ac
                   WHERE ac.affiliate_id = am.influencer_affiliate_id), 0)::numeric * 100.0) /
        NULLIF((SELECT COUNT(*) FROM public.affiliate_referrals ar
                WHERE ar.affiliate_id = am.influencer_affiliate_id), 0), 2)
    END AS conversion_rate,
    COALESCE((SELECT SUM(ac.purchase_amount) FROM public.affiliate_commissions ac
              WHERE ac.affiliate_id = am.influencer_affiliate_id), 0) AS total_sales,
    COALESCE((SELECT SUM(ac.commission_amount) FROM public.affiliate_commissions ac
              WHERE ac.affiliate_id = am.influencer_affiliate_id), 0) AS total_commission,
    COALESCE((SELECT SUM(ac.commission_amount) FROM public.affiliate_commissions ac
              WHERE ac.affiliate_id = p_manager_affiliate_id
                AND ac.referred_user_id IN (
                  SELECT DISTINCT ac2.referred_user_id
                  FROM public.affiliate_commissions ac2
                  WHERE ac2.affiliate_id = am.influencer_affiliate_id
                )), 0) AS total_override,
    a.commission_rate,
    a.repurchase_commission_rate
  FROM public.affiliate_managers am
  JOIN public.affiliates a ON a.id = am.influencer_affiliate_id
  LEFT JOIN public.profiles p ON p.user_id = a.user_id
  WHERE am.manager_affiliate_id = p_manager_affiliate_id
  ORDER BY am.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_manager_influencer_metrics(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_manager_influencer_metrics(uuid) TO authenticated, service_role;
