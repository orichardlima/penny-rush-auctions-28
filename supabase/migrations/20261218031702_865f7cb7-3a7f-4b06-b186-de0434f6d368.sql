-- 1) Liquidação de pontos: somente servidor (o gatilho chama via points_settle_auction_safe, que roda como dono)
REVOKE EXECUTE ON FUNCTION public.points_settle_auction(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.points_settle_auction(uuid, uuid, text) TO service_role;

-- 2) Contratos indicados: só os da própria rede de indicações, o próprio contrato, ou administrador
DO $$
DECLARE d text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO d
  FROM pg_proc p
  WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'get_referred_contracts_info';
  IF d IS NULL OR position('c.id = ANY(contract_ids)' IN d) = 0 THEN
    RAISE EXCEPTION 'get_referred_contracts_info: definição inesperada';
  END IF;
  IF position('referrer_contract_id' IN d) = 0 THEN
    d := replace(d, 'c.id = ANY(contract_ids)',
      'c.id = ANY(contract_ids) AND ('
      || 'public._request_role() NOT IN (''anon'', ''authenticated'') '
      || 'OR c.user_id = auth.uid() '
      || 'OR coalesce(public.is_admin_user(auth.uid()), false) '
      || 'OR EXISTS (SELECT 1 FROM public.partner_referral_bonuses b '
      || 'JOIN public.partner_contracts mine ON mine.id = b.referrer_contract_id '
      || 'WHERE b.referred_contract_id = c.id AND mine.user_id = auth.uid()))');
    EXECUTE d;
  END IF;
END $$;

-- 3) Situação de aceite de contrato: só a própria (ou administrador)
ALTER FUNCTION public.check_contract_version_status(uuid) RENAME TO _check_contract_version_status_impl;
REVOKE EXECUTE ON FUNCTION public._check_contract_version_status_impl(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._check_contract_version_status_impl(uuid) TO service_role;

CREATE FUNCTION public.check_contract_version_status(p_user_id uuid DEFAULT NULL::uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public._request_role() IN ('anon', 'authenticated')
     AND p_user_id IS NOT NULL
     AND p_user_id IS DISTINCT FROM auth.uid()
     AND NOT coalesce(public.is_admin_user(auth.uid()), false) THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;
  RETURN public._check_contract_version_status_impl(p_user_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.check_contract_version_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_contract_version_status(uuid) TO authenticated, service_role;

-- 4) Tabelas e sequências novas criadas por migrações nascem fechadas para visitantes e contas comuns
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;