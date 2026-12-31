ALTER TABLE public.partner_plan_additions ADD COLUMN expires_at timestamptz NOT NULL DEFAULT (now()+interval '1 hour');
CREATE FUNCTION public.partner_cancel_plan_addition(p_user_id uuid,p_addition_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF public._request_role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service only' USING ERRCODE='42501'; END IF;
 UPDATE public.partner_plan_additions SET status='cancelled' WHERE id=p_addition_id AND user_id=p_user_id AND status='pending';
 IF NOT FOUND THEN RAISE EXCEPTION 'Adicional não pode ser cancelado'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.partner_cancel_plan_addition(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_cancel_plan_addition(uuid,uuid) TO service_role;
DO $$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='partner_create_plan_addition';
 d:=replace(d,'SELECT * INTO r FROM public.partner_plan_additions WHERE partner_contract_id=c.id', E'UPDATE public.partner_plan_additions SET status=''expired'' WHERE partner_contract_id=c.id AND status=''pending'' AND expires_at<=now();\n SELECT * INTO r FROM public.partner_plan_additions WHERE partner_contract_id=c.id');
 EXECUTE d;
END $$;
CREATE OR REPLACE FUNCTION public.expansion_upgrade_points_delta(_upgrade_id uuid) RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_plan_points jsonb; v_prev text; v_new text; v_new_aporte numeric; v_prev_aporte numeric; v_contract uuid; v_cotas integer; v_is_demo boolean; v_plan_aporte numeric; v_new_cotas integer; v_delta integer:=0; v_addition uuid;
BEGIN
 SELECT setting_value::jsonb INTO v_plan_points FROM public.system_settings WHERE setting_key='expansion_plan_points';
 SELECT u.previous_plan_name,u.new_plan_name,u.new_aporte_value,u.previous_aporte_value,u.partner_contract_id,u.addition_id INTO v_prev,v_new,v_new_aporte,v_prev_aporte,v_contract,v_addition FROM public.partner_upgrades u WHERE u.id=_upgrade_id;
 IF v_contract IS NULL THEN RETURN 0; END IF;
 SELECT c.cotas,c.is_demo INTO v_cotas,v_is_demo FROM public.partner_contracts c WHERE c.id=v_contract;
 IF v_is_demo THEN RETURN 0; END IF;
 IF v_addition IS NOT NULL THEN
  SELECT (snapshot->>'expansion_delta')::integer INTO v_delta FROM public.partner_plan_additions WHERE id=v_addition;
  RETURN greatest(coalesce(v_delta,0),0);
 END IF;
 IF v_prev=v_new THEN
  SELECT aporte_value INTO v_plan_aporte FROM public.partner_plans WHERE name=v_new AND is_active LIMIT 1;
  IF v_plan_aporte IS NULL OR v_plan_aporte<=0 THEN RETURN 0; END IF;
  v_new_cotas:=round((v_new_aporte-v_prev_aporte)/v_plan_aporte)+coalesce(v_cotas,1);
  v_delta:=coalesce((v_plan_points->>v_new)::integer,0)*(v_new_cotas-coalesce(v_cotas,1));
 ELSE
  v_delta:=(coalesce((v_plan_points->>v_new)::integer,0)-coalesce((v_plan_points->>v_prev)::integer,0))*coalesce(v_cotas,1);
 END IF;
 RETURN greatest(coalesce(v_delta,0),0);
END $$;
REVOKE ALL ON FUNCTION public.expansion_upgrade_points_delta(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.expansion_upgrade_points_delta(uuid) TO service_role;
CREATE FUNCTION public.partner_mark_addition_review(p_addition_id uuid,p_provider text,p_tx_id text,p_amount numeric,p_charge_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ref text;
BEGIN
 IF public._request_role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service only' USING ERRCODE='42501'; END IF;
 ref:=CASE WHEN p_provider='veopag' THEN 'plan-addition:'||p_addition_id::text ELSE p_charge_id::text END;
 INSERT INTO public.payment_confirmations(provider,external_transaction_id,external_reference,entity_type,amount,raw_payload) VALUES(p_provider,p_tx_id,ref,'plan_addition_review',p_amount,jsonb_build_object('addition_id',p_addition_id,'charge_id',p_charge_id,'source','verified_payment_review'));
 UPDATE public.partner_plan_additions SET status='review',provider=p_provider,payment_id=p_tx_id WHERE id=p_addition_id;
 IF p_provider<>'veopag' THEN EXECUTE format('UPDATE public.%I SET status=''review'',last_error=''Adicional pago precisa de conferência'' WHERE id=$1',p_provider||'_charges') USING p_charge_id; END IF;
 RETURN jsonb_build_object('status','review','processed',false,'message','Pagamento recebido para conferência; nenhum benefício liberado.');
END $$;
REVOKE ALL ON FUNCTION public.partner_mark_addition_review(uuid,text,text,numeric,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_mark_addition_review(uuid,text,text,numeric,uuid) TO service_role;
DO $$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='partner_apply_plan_addition';
 d:=replace(d,'IF r.status<>''pending'' OR (q IS NOT NULL AND q->>''status''<>''pending'') THEN RAISE EXCEPTION ''Addition requires review''; END IF;', E'IF r.status=''review'' THEN RETURN jsonb_build_object(''status'',''review'',''processed'',false); END IF;\n IF q IS NOT NULL AND q->>''status''<>''pending'' THEN RAISE EXCEPTION ''Charge requires review''; END IF;\n IF r.status<>''pending'' OR r.expires_at<=now() THEN RETURN public.partner_mark_addition_review(r.id,p_provider,p_tx_id,p_amount,p_charge_id); END IF;');
 d:=replace(d,'THEN RAISE EXCEPTION ''Contract eligibility or source changed; review required''; END IF;', 'THEN RETURN public.partner_mark_addition_review(r.id,p_provider,p_tx_id,p_amount,p_charge_id); END IF;');
 EXECUTE d;
END $$;