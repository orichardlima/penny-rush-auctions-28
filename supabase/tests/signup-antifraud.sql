-- Controlled checks: temporary signup table, no Auth accounts or financial movements.
BEGIN;
CREATE TEMP TABLE signup_guard_test(email text, raw_app_meta_data jsonb, raw_user_meta_data jsonb);
CREATE TRIGGER guard BEFORE INSERT ON signup_guard_test FOR EACH ROW EXECUTE FUNCTION public.enforce_complete_signup();
DO $$ DECLARE m jsonb; doc text; phone text; caught boolean; BEGIN
  IF NOT public._signup_phone_is_fake('(11) 98765-4321') THEN RAISE EXCEPTION 'known fake phone accepted'; END IF;
  IF NOT public._signup_phone_is_fake('11999999999') THEN RAISE EXCEPTION 'repeated digits accepted'; END IF;
  IF public._signup_phone_is_fake('61981234560') THEN RAISE EXCEPTION 'normal phone rejected'; END IF;
  IF public._signup_phone_limit_reached(0,2) OR public._signup_phone_limit_reached(1,2)
    OR NOT public._signup_phone_limit_reached(2,2) OR NOT public._signup_phone_limit_reached(3,2)
    OR NOT public._signup_phone_limit_reached(1,1) THEN RAISE EXCEPTION 'account limit boundary failed'; END IF;
  IF NOT public._is_blocked_email('controlled-test@euploading.com') OR public._is_blocked_email('controlled-test@gmail.com') THEN RAISE EXCEPTION 'domain rule failed'; END IF;
  IF public.system_setting_is_public('signup_max_accounts_per_phone') THEN RAISE EXCEPTION 'private setting exposed'; END IF;
  SELECT x INTO doc FROM unnest(ARRAY['11222333000181','11444777000161','12345678000195']) x
    WHERE public._is_valid_cnpj(x) AND NOT EXISTS(SELECT 1 FROM public.profiles WHERE regexp_replace(coalesce(cpf,''),'\D','','g')=x) LIMIT 1;
  SELECT x INTO phone FROM unnest(ARRAY['61981234560','61981234561','61981234562']) x
    WHERE NOT EXISTS(SELECT 1 FROM public.profiles WHERE regexp_replace(coalesce(profiles.phone,''),'\D','','g')=x) LIMIT 1;
  IF doc IS NULL OR phone IS NULL THEN RAISE EXCEPTION 'controlled fixture already in use'; END IF;
  m:=jsonb_build_object('document_type','CNPJ','company_name','Empresa fictícia de teste','cpf',doc,'phone',phone,'cep','70000000','street','Rua de teste','number','1','neighborhood','Centro','city','Brasília','state','DF','bettor_contract_accepted','true');
  -- CNPJ needs no birth date or personal representative. Only the temporary table is written.
  INSERT INTO signup_guard_test VALUES('controlled-test@gmail.com','{"provider":"email"}',m);
  caught:=false;
  BEGIN INSERT INTO signup_guard_test VALUES('controlled-test@gmail.com','{"provider":"email"}',m||'{"phone":"11987654321"}');
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%telefone válido%' THEN RAISE; END IF; caught:=true; END;
  IF NOT caught THEN RAISE EXCEPTION 'signup trigger accepted fake phone'; END IF;
  caught:=false;
  BEGIN INSERT INTO signup_guard_test VALUES('controlled-test@euploading.com','{"provider":"email"}',m);
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%temporário%' THEN RAISE; END IF; caught:=true; END;
  IF NOT caught THEN RAISE EXCEPTION 'signup trigger accepted disposable domain'; END IF;
  IF cardinality(public._signup_suspicion_reasons('Cliente','cliente@gmail.com',phone,1,1,1))<>0 THEN RAISE EXCEPTION 'ordinary client flagged'; END IF;
  IF cardinality(public._signup_suspicion_reasons('Probe Worker','probe@gmail.com','11987654321',2,3,5))<>5 THEN RAISE EXCEPTION 'risk classification failed'; END IF;
  IF cardinality(public._signup_suspicion_reasons('Cliente','cliente@gmail.com',phone,2,1,1))<>1 THEN RAISE EXCEPTION 'shared phone threshold failed'; END IF;
  IF cardinality(public._signup_suspicion_reasons('Cliente','cliente@gmail.com',phone,1,2,4))<>0 THEN RAISE EXCEPTION 'below-threshold volume flagged'; END IF;
END $$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}',true);
DO $$ DECLARE caught boolean:=false; BEGIN
  BEGIN PERFORM public.admin_get_signup_risks(); EXCEPTION WHEN insufficient_privilege THEN caught:=true; END;
  IF NOT caught THEN RAISE EXCEPTION 'ordinary account read admin report'; END IF;
  IF EXISTS(SELECT 1 FROM public.signup_risk_events) THEN RAISE EXCEPTION 'ordinary account read risk table'; END IF;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"c793d66c-06c5-4fdf-9c2c-0baedd2694f6","role":"authenticated","aal":"aal1"}',true);
DO $$ DECLARE caught boolean:=false; BEGIN
  BEGIN PERFORM public.admin_get_signup_risks(); EXCEPTION WHEN insufficient_privilege THEN caught:=true; END;
  IF NOT caught THEN RAISE EXCEPTION 'admin without MFA read report'; END IF;
  IF EXISTS(SELECT 1 FROM public.signup_risk_events) THEN RAISE EXCEPTION 'admin without MFA read risk table'; END IF;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"c793d66c-06c5-4fdf-9c2c-0baedd2694f6","role":"authenticated","aal":"aal2"}',true);
DO $$ DECLARE r jsonb; caught boolean:=false; BEGIN
  r:=public.admin_get_signup_risks();
  IF r->'items' IS NULL OR (r->>'total')::integer<3 THEN RAISE EXCEPTION 'MFA admin report unavailable'; END IF;
  IF r::text LIKE '%11987654321%' THEN RAISE EXCEPTION 'report exposed phone'; END IF;
  BEGIN PERFORM public.admin_get_signup_risks(-1,50); EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'invalid_pagination' THEN RAISE; END IF; caught:=true; END;
  IF NOT caught THEN RAISE EXCEPTION 'invalid pagination accepted'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname LIKE '\_signup%' AND (has_function_privilege('anon',oid,'EXECUTE') OR has_function_privilege('authenticated',oid,'EXECUTE'))) THEN RAISE EXCEPTION 'signup helper exposed'; END IF;
  IF has_function_privilege('anon','public.admin_get_signup_risks(integer,integer)','EXECUTE') THEN RAISE EXCEPTION 'anonymous report exposed'; END IF;
END $$;
ROLLBACK;