-- 1) A sessão atual passou pelo segundo fator?
CREATE OR REPLACE FUNCTION public.session_has_mfa()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;
REVOKE ALL ON FUNCTION public.session_has_mfa() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.session_has_mfa() TO anon, authenticated, service_role;

-- 2) Ponto central: o próprio administrador só tem a permissão com sessão de dois fatores.
--    Chamadas de serviço (sem usuário na sessão) continuam como antes.
CREATE OR REPLACE FUNCTION public.is_admin_user(user_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = user_uuid
    AND is_admin = true
  ) AND (auth.uid() IS DISTINCT FROM user_uuid OR public.session_has_mfa());
$function$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.system_settings
    WHERE setting_key = 'super_admin_user_id'
      AND setting_value = _user_id::text
  ) AND (auth.uid() IS DISTINCT FROM _user_id OR public.session_has_mfa());
$function$;

CREATE OR REPLACE FUNCTION public._is_finance_reader(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT _uid IS NOT NULL AND (
    coalesce(public.is_admin_user(_uid), false)
    OR (public.has_role(_uid, 'finance_director')
        AND (auth.uid() IS DISTINCT FROM _uid OR public.session_has_mfa()))
  )
$function$;

-- 3) Regras de acesso que conferiam profiles.is_admin diretamente passam pelo ponto central.
DO $$
DECLARE
  r record;
  pat text := 'EXISTS \( SELECT 1\s+FROM profiles( p)?\s+WHERE \(\((p|profiles)\.user_id = auth\.uid\(\)\) AND \((p|profiles)\.is_admin = true\)\)\)';
  q text; w text; n int := 0; leftover int;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE concat(qual, ' ', with_check) ~ pat
  LOOP
    q := regexp_replace(r.qual, pat, 'public.is_admin_user(auth.uid())', 'g');
    w := regexp_replace(r.with_check, pat, 'public.is_admin_user(auth.uid())', 'g');
    EXECUTE format('ALTER POLICY %I ON %I.%I %s %s',
      r.policyname, r.schemaname, r.tablename,
      CASE WHEN q IS NOT NULL THEN 'USING (' || q || ')' ELSE '' END,
      CASE WHEN w IS NOT NULL THEN 'WITH CHECK (' || w || ')' ELSE '' END);
    n := n + 1;
  END LOOP;
  SELECT count(*) INTO leftover FROM pg_policies WHERE concat(qual, ' ', with_check) ~ pat;
  IF n = 0 OR leftover > 0 THEN
    RAISE EXCEPTION 'policy rewrite incomplete: changed %, leftover %', n, leftover;
  END IF;
END $$;

-- 4) Funções que conferiam profiles.is_admin diretamente.
DO $$
DECLARE
  f record; def text; newdef text;
BEGIN
  FOR f IN
    SELECT p.oid, p.proname
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('admin_get_cron_jobs_status','generate_partner_evidence_report',
                        'log_admin_action','log_evidence_access','_profiles_lock_document_type')
  LOOP
    def := pg_get_functiondef(f.oid);
    newdef := replace(def,
      'WHERE user_id = auth.uid() AND is_admin = true',
      'WHERE user_id = auth.uid() AND is_admin = true AND public.session_has_mfa()');
    newdef := replace(newdef,
      'p.user_id = auth.uid() AND p.is_admin = true)',
      'p.user_id = auth.uid() AND p.is_admin = true AND public.session_has_mfa())');
    newdef := replace(newdef,
      'p.user_id = auth.uid() AND COALESCE(p.is_admin,false))',
      'p.user_id = auth.uid() AND COALESCE(p.is_admin,false) AND public.session_has_mfa())');
    IF newdef = def THEN
      RAISE EXCEPTION 'function % not rewritten', f.proname;
    END IF;
    EXECUTE newdef;
  END LOOP;
END $$;