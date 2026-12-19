ALTER POLICY "MFA admins read signup risk events" ON public.signup_risk_events USING ((SELECT public.is_admin_user(auth.uid())));
CREATE OR REPLACE FUNCTION public._signup_phone_limit_reached(p_count bigint,p_limit integer) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT p_count >= p_limit; $$;
REVOKE ALL ON FUNCTION public._signup_phone_limit_reached(bigint,integer) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public._signup_phone_limit_reached(bigint,integer) TO service_role;
CREATE OR REPLACE FUNCTION public._signup_validate_phone(p_phone text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_phone text:=regexp_replace(coalesce(p_phone,''),'\D','','g'); v_limit integer:=2; v_setting text; BEGIN
IF length(v_phone) NOT IN (10,11) OR public._signup_phone_is_fake(v_phone) THEN RAISE EXCEPTION 'Informe um telefone válido para o cadastro'; END IF;
SELECT setting_value INTO v_setting FROM public.system_settings WHERE setting_key='signup_max_accounts_per_phone';
IF v_setting ~ '^[1-9]$|^10$' THEN v_limit:=v_setting::integer; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('signup-phone:'||v_phone,0));
IF public._signup_phone_limit_reached((SELECT count(*) FROM public.profiles WHERE regexp_replace(coalesce(phone,''),'\D','','g')=v_phone),v_limit) THEN RAISE EXCEPTION 'Este telefone atingiu o limite de contas. Use outro telefone ou entre em contato com a equipe'; END IF; END $$;
REVOKE ALL ON FUNCTION public._signup_validate_phone(text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public._signup_validate_phone(text) TO service_role;
SELECT cron.schedule('signup-risk-alert-hourly','17 * * * *','SELECT public._enqueue_signup_risk_alert();');