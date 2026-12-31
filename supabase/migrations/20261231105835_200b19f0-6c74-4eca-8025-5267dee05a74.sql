CREATE TABLE public.partner_plan_additions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, partner_contract_id uuid NOT NULL REFERENCES public.partner_contracts(id), selected_plan_id uuid NOT NULL REFERENCES public.partner_plans(id), selected_plan_name text NOT NULL, selected_cotas integer NOT NULL, amount numeric NOT NULL, current_plan_name text NOT NULL, snapshot jsonb NOT NULL, status text NOT NULL DEFAULT 'pending', provider text, payment_id text, confirmed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.partner_plan_additions TO authenticated;
GRANT ALL ON public.partner_plan_additions TO service_role;
ALTER TABLE public.partner_plan_additions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads plan additions" ON public.partner_plan_additions FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE INDEX partner_additions_owner_idx ON public.partner_plan_additions(user_id,created_at DESC);
CREATE INDEX partner_additions_contract_idx ON public.partner_plan_additions(partner_contract_id,status);
CREATE INDEX partner_additions_plan_idx ON public.partner_plan_additions(selected_plan_id);
CREATE UNIQUE INDEX partner_additions_payment_idx ON public.partner_plan_additions(provider,payment_id) WHERE payment_id IS NOT NULL;
CREATE TRIGGER partner_additions_updated BEFORE UPDATE ON public.partner_plan_additions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.partner_upgrades ADD COLUMN addition_id uuid REFERENCES public.partner_plan_additions(id);
CREATE UNIQUE INDEX partner_upgrades_addition_idx ON public.partner_upgrades(addition_id) WHERE addition_id IS NOT NULL;
ALTER TABLE public.partner_contracts ADD COLUMN additional_aporte numeric NOT NULL DEFAULT 0, ADD COLUMN additional_weekly_cap numeric NOT NULL DEFAULT 0, ADD COLUMN additional_total_cap numeric NOT NULL DEFAULT 0, ADD COLUMN additional_bonus_bids numeric NOT NULL DEFAULT 0;

CREATE FUNCTION public.partner_create_plan_addition(p_user_id uuid,p_contract_id uuid,p_plan_id uuid,p_cotas integer) RETURNS public.partner_plan_additions LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.partner_contracts%rowtype; p public.partner_plans%rowtype; base public.partner_plans%rowtype; r public.partner_plan_additions%rowtype; a numeric; pts numeric; ep numeric; doc text; bonuses jsonb;
BEGIN
 IF public._request_role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service only' USING ERRCODE='42501'; END IF;
 SELECT * INTO c FROM public.partner_contracts WHERE id=p_contract_id AND user_id=p_user_id FOR UPDATE;
 IF NOT FOUND OR c.status<>'ACTIVE' OR c.financial_status IS DISTINCT FROM 'paid' OR c.total_received>=c.total_cap*0.8 OR c.is_demo THEN RAISE EXCEPTION 'Contrato não elegível para adicionar plano'; END IF;
 SELECT cpf INTO doc FROM public.profiles WHERE user_id=p_user_id AND profile_complete AND NOT coalesce(is_blocked,false);
 IF doc IS NULL THEN RAISE EXCEPTION 'Perfil incompleto ou bloqueado'; END IF;
 SELECT * INTO p FROM public.partner_plans WHERE id=p_plan_id AND is_active;
 IF NOT FOUND OR p_cotas IS NULL OR p_cotas<1 OR p_cotas>coalesce(p.max_cotas,1) THEN RAISE EXCEPTION 'Plano ou cotas inválidos'; END IF;
 SELECT * INTO base FROM public.partner_plans WHERE name=c.plan_name AND is_active;
 IF NOT FOUND OR base.aporte_value<=0 THEN RAISE EXCEPTION 'Plano atual inválido'; END IF;
 a:=round(p.aporte_value*p_cotas,2);
 IF a<=0 OR c.aporte_value+a>base.aporte_value*coalesce(base.max_cotas,1) THEN RAISE EXCEPTION 'Adicional ultrapassa o máximo do plano atual'; END IF;
 SELECT * INTO r FROM public.partner_plan_additions WHERE partner_contract_id=c.id AND status='pending' AND (snapshot->>'previous_aporte')::numeric=c.aporte_value AND current_plan_name=c.plan_name ORDER BY created_at DESC LIMIT 1;
 IF FOUND THEN
  IF r.selected_plan_id=p_plan_id AND r.selected_cotas=p_cotas THEN RETURN r; END IF;
  RAISE EXCEPTION 'Existe um adicional pendente; conclua ou cancele antes de comprar outro';
 END IF;
 SELECT coalesce(points,0)*a/base.aporte_value INTO pts FROM public.partner_level_points WHERE plan_name=c.plan_name;
 SELECT coalesce((setting_value::jsonb->>c.plan_name)::numeric,0)*a/base.aporte_value INTO ep FROM public.system_settings WHERE setting_key='expansion_plan_points';
 SELECT coalesce(jsonb_agg(jsonb_build_object('contract_id',b.referrer_contract_id,'level',b.referral_level,'percentage',b.bonus_percentage)), '[]'::jsonb) INTO bonuses FROM public.partner_referral_bonuses b WHERE b.referred_contract_id=c.id AND b.source_event='activation' AND NOT coalesce(b.is_fast_start_bonus,false);
 INSERT INTO public.partner_plan_additions(user_id,partner_contract_id,selected_plan_id,selected_plan_name,selected_cotas,amount,current_plan_name,snapshot)
 VALUES(p_user_id,c.id,p.id,p.name,p_cotas,a,c.plan_name,jsonb_build_object('previous_aporte',c.aporte_value,'previous_total_cap',c.total_cap,'previous_weekly_cap',c.weekly_cap,'previous_cotas',c.cotas,'payer_cpf',doc,'cap_delta',round(a*base.total_cap/base.aporte_value,2),'weekly_delta',round(a*base.weekly_cap/base.aporte_value,2),'bonus_raw',a*coalesce(base.bonus_bids,0)/base.aporte_value,'binary_raw',coalesce(pts,0),'expansion_raw',coalesce(ep,0),'max_aporte',base.aporte_value*coalesce(base.max_cotas,1),'referral_bonuses',bonuses)) RETURNING * INTO r;
 RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.partner_create_plan_addition(uuid,uuid,uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_create_plan_addition(uuid,uuid,uuid,integer) TO service_role;

CREATE FUNCTION public.partner_apply_plan_addition(p_addition_id uuid,p_provider text,p_tx_id text,p_amount numeric,p_cpf text,p_charge_id uuid DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.partner_plan_additions%rowtype; c public.partner_contracts%rowtype; q jsonb; s jsonb; ref text; old_bonus numeric; old_binary numeric; old_expansion numeric; u uuid; b jsonb; recipient public.partner_contracts%rowtype; credited_bonus integer;
BEGIN
 IF public._request_role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service only' USING ERRCODE='42501'; END IF;
 IF p_provider NOT IN ('veopag','magenpay','cajupay','mercadopago') OR p_tx_id IS NULL OR p_tx_id='' THEN RAISE EXCEPTION 'Invalid provider or transaction'; END IF;
 IF p_provider<>'veopag' THEN
  EXECUTE format('SELECT to_jsonb(q) FROM public.%I q WHERE id=$1 FOR UPDATE',p_provider||'_charges') INTO q USING p_charge_id;
  IF q IS NULL OR q->>'tx_id' IS DISTINCT FROM p_tx_id OR (q->>'amount')::numeric IS DISTINCT FROM p_amount OR q->>'payer_cpf' IS DISTINCT FROM p_cpf OR q->'snapshot'->>'type' IS DISTINCT FROM 'plan_addition' OR q->'snapshot'->>'entity_id' IS DISTINCT FROM p_addition_id::text THEN RAISE EXCEPTION 'Charge mismatch'; END IF;
 END IF;
 SELECT * INTO r FROM public.partner_plan_additions WHERE id=p_addition_id FOR UPDATE;
 IF NOT FOUND OR r.amount IS DISTINCT FROM p_amount OR r.snapshot->>'payer_cpf' IS DISTINCT FROM p_cpf THEN RAISE EXCEPTION 'Addition amount or payer mismatch'; END IF;
 IF q IS NOT NULL AND (q->>'user_id' IS DISTINCT FROM r.user_id::text OR q->>'external_reference' IS DISTINCT FROM 'plan-addition:'||r.id::text) THEN RAISE EXCEPTION 'Charge owner or reference mismatch'; END IF;
 IF r.provider IS NOT NULL AND (r.provider IS DISTINCT FROM p_provider OR r.payment_id IS DISTINCT FROM p_tx_id) THEN RAISE EXCEPTION 'Payment binding mismatch'; END IF;
 IF r.status='completed' THEN RETURN jsonb_build_object('status','paid','already_processed',true); END IF;
 IF r.status<>'pending' OR (q IS NOT NULL AND q->>'status'<>'pending') THEN RAISE EXCEPTION 'Addition requires review'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id=r.user_id AND cpf=p_cpf AND profile_complete AND NOT coalesce(is_blocked,false)) THEN RAISE EXCEPTION 'Profile not eligible'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(r.user_id::text,9281));
 SELECT * INTO c FROM public.partner_contracts WHERE id=r.partner_contract_id FOR UPDATE;
 s:=r.snapshot;
 IF c.user_id IS DISTINCT FROM r.user_id OR c.status<>'ACTIVE' OR c.financial_status IS DISTINCT FROM 'paid' OR c.is_demo OR c.total_received>=c.total_cap*0.8 OR c.plan_name IS DISTINCT FROM r.current_plan_name OR c.aporte_value<>(s->>'previous_aporte')::numeric OR c.total_cap<>(s->>'previous_total_cap')::numeric OR c.weekly_cap<>(s->>'previous_weekly_cap')::numeric OR c.cotas<>(s->>'previous_cotas')::integer OR c.aporte_value+r.amount>(s->>'max_aporte')::numeric THEN RAISE EXCEPTION 'Contract eligibility or source changed; review required'; END IF;
 ref:=CASE WHEN p_provider='veopag' THEN 'plan-addition:'||r.id::text ELSE p_charge_id::text END;
 INSERT INTO public.payment_confirmations(provider,external_transaction_id,external_reference,entity_type,amount,raw_payload) VALUES(p_provider,p_tx_id,ref,'plan_addition',r.amount,jsonb_build_object('addition_id',r.id,'charge_id',p_charge_id,'source','verified_payment'));
 SELECT coalesce(sum((snapshot->>'bonus_raw')::numeric),0),coalesce(sum((snapshot->>'binary_raw')::numeric),0),coalesce(sum((snapshot->>'expansion_raw')::numeric),0) INTO old_bonus,old_binary,old_expansion FROM public.partner_plan_additions WHERE partner_contract_id=c.id AND status='completed';
 credited_bonus:=floor(old_bonus+(s->>'bonus_raw')::numeric)-floor(old_bonus);
 UPDATE public.partner_plan_additions SET status='completed',provider=p_provider,payment_id=p_tx_id,confirmed_at=now(),snapshot=s||jsonb_build_object('binary_delta',floor(old_binary+(s->>'binary_raw')::numeric)-floor(old_binary),'expansion_delta',floor(old_expansion+(s->>'expansion_raw')::numeric)-floor(old_expansion)) WHERE id=r.id;
 INSERT INTO public.partner_upgrades(partner_contract_id,previous_plan_name,previous_aporte_value,previous_weekly_cap,previous_total_cap,new_plan_name,new_aporte_value,new_weekly_cap,new_total_cap,total_received_at_upgrade,difference_paid,notes,addition_id)
 VALUES(c.id,c.plan_name,c.aporte_value,c.weekly_cap,c.total_cap,c.plan_name,c.aporte_value+r.amount,c.weekly_cap+(s->>'weekly_delta')::numeric,c.total_cap+(s->>'cap_delta')::numeric,c.total_received,r.amount,'Plano adicional: '||r.selected_plan_name||' ('||r.selected_cotas||' cotas)',r.id) RETURNING id INTO u;
 UPDATE public.partner_contracts SET aporte_value=aporte_value+r.amount,weekly_cap=weekly_cap+(s->>'weekly_delta')::numeric,total_cap=total_cap+(s->>'cap_delta')::numeric,additional_aporte=additional_aporte+r.amount,additional_weekly_cap=additional_weekly_cap+(s->>'weekly_delta')::numeric,additional_total_cap=additional_total_cap+(s->>'cap_delta')::numeric,additional_bonus_bids=additional_bonus_bids+(s->>'bonus_raw')::numeric,bonus_bids_received=coalesce(bonus_bids_received,0)+credited_bonus,updated_at=now() WHERE id=c.id;
 FOR b IN SELECT value FROM jsonb_array_elements(s->'referral_bonuses') LOOP
  SELECT * INTO recipient FROM public.partner_contracts WHERE id=(b->>'contract_id')::uuid AND status='ACTIVE';
  IF FOUND AND recipient.user_id<>r.user_id AND EXISTS(SELECT 1 FROM public.profiles WHERE user_id=recipient.user_id AND NOT coalesce(is_blocked,false)) THEN
   INSERT INTO public.partner_referral_bonuses(referrer_contract_id,referred_contract_id,referred_user_id,aporte_value,bonus_percentage,bonus_value,referral_level,status,available_at,suspended_expires_at,source_event)
   VALUES(recipient.id,c.id,c.user_id,r.amount,(b->>'percentage')::numeric,round(r.amount*(b->>'percentage')::numeric/100,2),(b->>'level')::integer,CASE WHEN recipient.financial_status='paid' THEN 'PENDING' ELSE 'SUSPENDED' END,CASE WHEN recipient.financial_status='paid' THEN public.add_business_days(now(),7) END,CASE WHEN recipient.financial_status<>'paid' THEN now()+interval '3 days' END,'plan_addition:'||r.id::text);
  END IF;
 END LOOP;
 IF q IS NOT NULL THEN EXECUTE format('UPDATE public.%I SET status=''completed'',processed_at=now(),lease_until=NULL,last_error=NULL WHERE id=$1',p_provider||'_charges') USING p_charge_id; END IF;
 RETURN jsonb_build_object('status','paid','processed',true,'addition_id',r.id);
END $$;
REVOKE ALL ON FUNCTION public.partner_apply_plan_addition(uuid,text,text,numeric,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_apply_plan_addition(uuid,text,text,numeric,text,uuid) TO service_role;

-- Extend existing provider confirmation without changing legacy branches.
DO $outer$ DECLARE name text; provider text; sql text; BEGIN
 FOREACH provider IN ARRAY ARRAY['magenpay','cajupay','mercadopago'] LOOP
  name:=provider||'_apply_paid';
  EXECUTE format('ALTER FUNCTION public.%I(uuid,text,numeric,text,timestamptz) RENAME TO %I',name,'_'||name||'_without_additions');
  EXECUTE format('REVOKE ALL ON FUNCTION public.%I(uuid,text,numeric,text,timestamptz) FROM PUBLIC,anon,authenticated','_'||name||'_without_additions');
  EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(uuid,text,numeric,text,timestamptz) TO service_role','_'||name||'_without_additions');
  sql:=format($fmt$CREATE FUNCTION public.%I(p_charge_id uuid,p_tx_id text,p_amount numeric,p_cpf text,p_confirmed_at timestamptz DEFAULT now()) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $body$
  DECLARE s jsonb;
  BEGIN
   IF public._request_role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service only' USING ERRCODE='42501'; END IF;
   SELECT snapshot INTO s FROM public.%I WHERE id=p_charge_id;
   IF s->>'type'='plan_addition' THEN RETURN public.partner_apply_plan_addition((s->>'entity_id')::uuid,%L,p_tx_id,p_amount,p_cpf,p_charge_id); END IF;
   RETURN public.%I(p_charge_id,p_tx_id,p_amount,p_cpf,p_confirmed_at);
  END $body$;$fmt$,name,provider||'_charges',provider,'_'||name||'_without_additions');
  EXECUTE sql;
  EXECUTE format('REVOKE ALL ON FUNCTION public.%I(uuid,text,numeric,text,timestamptz) FROM PUBLIC,anon,authenticated',name);
  EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(uuid,text,numeric,text,timestamptz) TO service_role',name);
 END LOOP;
END $outer$;

-- Addition-aware points, while preserving the established non-addition logic.
DO $$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='trigger_propagate_upgrade_binary_points';
 d:=replace(d,'IF NEW.previous_plan_name = NEW.new_plan_name THEN',E'IF NEW.addition_id IS NOT NULL THEN\n SELECT (snapshot->>''binary_delta'')::integer INTO v_delta FROM public.partner_plan_additions WHERE id=NEW.addition_id;\n ELSIF NEW.previous_plan_name = NEW.new_plan_name THEN');
 d:=replace(d,'SELECT binary_points, aporte_value INTO v_new_pts, v_new_plan_aporte','SELECT coalesce(lp.points,0), pp.aporte_value INTO v_new_pts, v_new_plan_aporte');
 d:=replace(d,'FROM partner_plans WHERE name = NEW.new_plan_name AND is_active = true','FROM partner_plans pp LEFT JOIN partner_level_points lp ON lp.plan_name=pp.name WHERE pp.name = NEW.new_plan_name AND pp.is_active = true');
 d:=replace(d,'SELECT binary_points INTO v_old_pts','SELECT points INTO v_old_pts');
 d:=replace(d,'SELECT binary_points INTO v_new_pts','SELECT points INTO v_new_pts');
 d:=replace(d,'FROM partner_plans WHERE name = NEW.previous_plan_name LIMIT 1','FROM partner_level_points WHERE plan_name = NEW.previous_plan_name LIMIT 1');
 d:=replace(d,'FROM partner_plans WHERE name = NEW.new_plan_name LIMIT 1','FROM partner_level_points WHERE plan_name = NEW.new_plan_name LIMIT 1');
 d:=replace(d,'v_new_cotas := ROUND(NEW.new_aporte_value / v_new_plan_aporte);', 'v_new_cotas := ROUND((NEW.new_aporte_value - NEW.previous_aporte_value) / v_new_plan_aporte) + v_contract_cotas;');
 EXECUTE d;
 SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='expansion_upgrade_points_delta';
 d:=replace(d,'IF v_contract IS NULL THEN RETURN 0; END IF;', E'IF v_contract IS NULL THEN RETURN 0; END IF;\n IF EXISTS(SELECT 1 FROM public.partner_upgrades WHERE id=_upgrade_id AND addition_id IS NOT NULL) THEN\n SELECT (a.snapshot->>''expansion_delta'')::integer INTO v_delta FROM public.partner_upgrades u JOIN public.partner_plan_additions a ON a.id=u.addition_id WHERE u.id=_upgrade_id;\n RETURN coalesce(v_delta,0);\n END IF;');
 EXECUTE d;
END $$;
REVOKE ALL ON FUNCTION public.trigger_propagate_upgrade_binary_points() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.trigger_propagate_upgrade_binary_points() TO service_role;
REVOKE ALL ON FUNCTION public.expansion_upgrade_points_delta(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.expansion_upgrade_points_delta(uuid) TO service_role;

CREATE FUNCTION public.credit_partner_additional_bonus_bids() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE delta integer;
BEGIN
 delta:=coalesce(NEW.bonus_bids_received,0)-coalesce(OLD.bonus_bids_received,0);
 IF NEW.status='ACTIVE' AND NOT NEW.is_demo AND delta>0 AND NEW.additional_bonus_bids>OLD.additional_bonus_bids THEN
  PERFORM set_config('app.allow_sensitive_profile_update','true',true);
  PERFORM set_config('app.bid_credit_source','partner_contract',true);
  PERFORM set_config('app.bid_credit_expires_at',(now()+interval '30 days')::text,true);
  PERFORM set_config('app.bid_credit_source_ref',NEW.id::text,true);
  UPDATE public.profiles SET bids_balance=coalesce(bids_balance,0)+delta,updated_at=now() WHERE user_id=NEW.user_id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.credit_partner_additional_bonus_bids() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.credit_partner_additional_bonus_bids() TO service_role;
CREATE TRIGGER trg_credit_partner_additional_bonus AFTER UPDATE OF bonus_bids_received ON public.partner_contracts FOR EACH ROW EXECUTE FUNCTION public.credit_partner_additional_bonus_bids();