CREATE OR REPLACE FUNCTION public._signup_phone_is_fake(p_phone text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT regexp_replace(coalesce(p_phone,''),'\D','','g') IN ('11987654321','11999999999') OR right(regexp_replace(coalesce(p_phone,''),'\D','','g'),8) ~ '^([0-9])\1{7}$' OR right(regexp_replace(coalesce(p_phone,''),'\D','','g'),8) IN ('12345678','23456789','87654321','98765432'); $$;
REVOKE ALL ON FUNCTION public._signup_phone_is_fake(text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public._signup_phone_is_fake(text) TO service_role;
CREATE INDEX IF NOT EXISTS profiles_signup_phone_normalized_idx ON public.profiles ((regexp_replace(coalesce(phone,''),'\D','','g')));
CREATE OR REPLACE FUNCTION public._signup_validate_phone(p_phone text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_phone text:=regexp_replace(coalesce(p_phone,''),'\D','','g'); v_limit integer:=2; v_setting text; BEGIN
IF length(v_phone) NOT IN (10,11) OR public._signup_phone_is_fake(v_phone) THEN RAISE EXCEPTION 'Informe um telefone válido para o cadastro'; END IF;
SELECT setting_value INTO v_setting FROM public.system_settings WHERE setting_key='signup_max_accounts_per_phone';
IF v_setting ~ '^[1-9]$|^10$' THEN v_limit:=v_setting::integer; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('signup-phone:'||v_phone,0));
IF (SELECT count(*) FROM public.profiles WHERE regexp_replace(coalesce(phone,''),'\D','','g')=v_phone) >= v_limit THEN RAISE EXCEPTION 'Este telefone atingiu o limite de contas. Use outro telefone ou entre em contato com a equipe'; END IF; END $$;
REVOKE ALL ON FUNCTION public._signup_validate_phone(text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public._signup_validate_phone(text) TO service_role;
CREATE OR REPLACE FUNCTION public.enforce_complete_signup() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $function$
DECLARE m jsonb:=coalesce(NEW.raw_user_meta_data,'{}'::jsonb); cpf_clean text; is_pj boolean:=upper(coalesce(m->>'document_type','CPF'))='CNPJ'; BEGIN
IF coalesce(NEW.raw_app_meta_data->>'provider','email')<>'email' THEN RAISE EXCEPTION 'Cadastro permitido somente pelo formulário do site'; END IF;
IF public._is_blocked_email(NEW.email) THEN RAISE EXCEPTION 'E-mail temporário não é aceito. Use um e-mail pessoal.'; END IF;
cpf_clean:=regexp_replace(coalesce(m->>'cpf',''),'\D','','g');
IF is_pj THEN
IF NOT public._is_valid_cnpj(cpf_clean) THEN RAISE EXCEPTION 'CNPJ inválido'; END IF;
IF length(coalesce(trim(m->>'company_name'),''))<3 THEN RAISE EXCEPTION 'Cadastro incompleto: informe a razão social'; END IF;
ELSE
IF NOT public._is_valid_cpf(cpf_clean) THEN RAISE EXCEPTION 'CPF inválido'; END IF;
IF length(coalesce(trim(m->>'full_name'),''))<3 THEN RAISE EXCEPTION 'Cadastro incompleto: informe o nome completo'; END IF;
IF coalesce(m->>'birth_date','') !~ '^\d{4}-\d{2}-\d{2}$' THEN RAISE EXCEPTION 'Cadastro incompleto: informe a data de nascimento'; END IF;
END IF;
IF EXISTS(SELECT 1 FROM public.profiles WHERE regexp_replace(coalesce(cpf,''),'\D','','g')=cpf_clean) THEN RAISE EXCEPTION 'duplicate key: % já cadastrado',CASE WHEN is_pj THEN 'CNPJ' ELSE 'CPF' END; END IF;
IF length(regexp_replace(coalesce(m->>'phone',''),'\D','','g')) NOT IN (10,11) OR length(regexp_replace(coalesce(m->>'cep',''),'\D','','g'))<>8 OR coalesce(trim(m->>'street'),'')='' OR coalesce(trim(m->>'number'),'')='' OR coalesce(trim(m->>'neighborhood'),'')='' OR coalesce(trim(m->>'city'),'')='' OR length(coalesce(trim(m->>'state'),''))<>2 OR coalesce(m->>'bettor_contract_accepted','false')<>'true' THEN RAISE EXCEPTION 'Cadastro incompleto: preencha todos os dados no site'; END IF;
PERFORM public._signup_validate_phone(m->>'phone'); RETURN NEW; END;
$function$;
REVOKE ALL ON FUNCTION public.enforce_complete_signup() FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.enforce_complete_signup() TO service_role;
CREATE TABLE public.signup_risk_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE, reasons text[] NOT NULL, email_notified_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.signup_risk_events TO service_role;
ALTER TABLE public.signup_risk_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX signup_risk_events_pending_idx ON public.signup_risk_events(created_at) WHERE email_notified_at IS NULL;
CREATE OR REPLACE FUNCTION public._signup_suspicion_reasons(p_name text,p_email text,p_phone text,p_phone_matches bigint,p_address_matches bigint,p_recent_signups bigint) RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT array_remove(ARRAY[CASE WHEN lower(coalesce(p_name,'')||' '||coalesce(p_email,'')) ~ '(probe|worker|joneltmp)' THEN 'Padrão de conta de teste' END, CASE WHEN public._signup_phone_is_fake(p_phone) THEN 'Telefone com padrão inválido' END,CASE WHEN p_phone_matches>=2 THEN 'Telefone compartilhado' END,CASE WHEN p_address_matches>=3 THEN 'Endereço repetido em cadastros recentes' END,CASE WHEN p_recent_signups>=5 THEN 'Volume de cadastros em 10 minutos' END],NULL); $$;
REVOKE ALL ON FUNCTION public._signup_suspicion_reasons(text,text,text,bigint,bigint,bigint) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public._signup_suspicion_reasons(text,text,text,bigint,bigint,bigint) TO service_role;
CREATE OR REPLACE FUNCTION public._record_signup_risk() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_reasons text[]; BEGIN
IF coalesce(NEW.is_bot,false) THEN RETURN NEW; END IF;
v_reasons:=public._signup_suspicion_reasons(NEW.full_name,NEW.email,NEW.phone,(SELECT count(*) FROM public.profiles p WHERE NOT coalesce(p.is_bot,false) AND regexp_replace(coalesce(p.phone,''),'\D','','g')=regexp_replace(coalesce(NEW.phone,''),'\D','','g') AND coalesce(NEW.phone,'')<>''),(SELECT count(*) FROM public.profiles p WHERE NOT coalesce(p.is_bot,false) AND p.created_at BETWEEN now()-interval '24 hours' AND now() AND lower(trim(p.street))=lower(trim(NEW.street)) AND trim(p.number)=trim(NEW.number) AND p.cep=NEW.cep AND coalesce(NEW.street,'')<>''),(SELECT count(*) FROM public.profiles p WHERE NOT coalesce(p.is_bot,false) AND p.created_at BETWEEN now()-interval '10 minutes' AND now()));
IF cardinality(v_reasons)>0 THEN INSERT INTO public.signup_risk_events(user_id,reasons) VALUES(NEW.user_id,v_reasons) ON CONFLICT(user_id) DO NOTHING; END IF;
RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public._record_signup_risk() FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public._record_signup_risk() TO service_role;
CREATE TRIGGER trg_record_signup_risk AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public._record_signup_risk();
CREATE OR REPLACE FUNCTION public.admin_get_signup_risks(p_offset integer DEFAULT 0,p_limit integer DEFAULT 50) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF public._request_role()<>'authenticated' OR NOT public.is_admin_user(auth.uid()) THEN RAISE EXCEPTION 'not_authorized' USING ERRCODE='42501'; END IF;
IF p_offset IS NULL OR p_offset<0 OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid_pagination'; END IF;
RETURN jsonb_build_object('total',(SELECT count(*) FROM public.signup_risk_events),'items',(SELECT coalesce(jsonb_agg(t ORDER BY t.created_at DESC,t.id),'[]'::jsonb) FROM (SELECT e.id,e.user_id,e.reasons,e.created_at,e.email_notified_at,p.full_name AS display_name,left(split_part(p.email,'@',1),2)||'***@'||split_part(p.email,'@',2) AS masked_email,coalesce(p.is_blocked,false) AS operations_blocked FROM public.signup_risk_events e LEFT JOIN public.profiles p ON p.user_id=e.user_id ORDER BY e.created_at DESC,e.id OFFSET p_offset LIMIT p_limit) t)); END $$;
REVOKE ALL ON FUNCTION public.admin_get_signup_risks(integer,integer) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.admin_get_signup_risks(integer,integer) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public._enqueue_signup_risk_alert() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_ids jsonb; v_email text; v_ticket uuid; BEGIN
PERFORM pg_advisory_xact_lock(hashtextextended('signup-risk-alert',0));
SELECT jsonb_agg(id) INTO v_ids FROM (SELECT id FROM public.signup_risk_events WHERE email_notified_at IS NULL ORDER BY created_at LIMIT 200) x;
IF v_ids IS NULL THEN RETURN; END IF;
SELECT email INTO v_email FROM public.profiles WHERE is_admin=true AND NOT coalesce(is_blocked,false) AND NOT coalesce(is_bot,false) ORDER BY user_id LIMIT 1;
IF v_email IS NULL THEN RETURN; END IF;
v_ticket:=public.create_internal_function_ticket('send-email');
PERFORM net.http_post(url:='https://tlcdidkkxigofdhxnzzo.supabase.co/functions/v1/send-email',headers:=jsonb_build_object('Content-Type','application/json'),body:=jsonb_build_object('type','signup_security_alert','to',v_email,'ticket',v_ticket,'data',jsonb_build_object('eventIds',v_ids)),timeout_milliseconds:=60000);
END $$;
REVOKE ALL ON FUNCTION public._enqueue_signup_risk_alert() FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public._enqueue_signup_risk_alert() TO service_role;