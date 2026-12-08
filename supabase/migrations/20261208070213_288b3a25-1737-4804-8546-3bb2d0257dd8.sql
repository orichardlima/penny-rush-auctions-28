CREATE TABLE public.partner_demo_reconciliations (
 contract_id uuid PRIMARY KEY,
 user_id uuid NOT NULL,
 batch_key text NOT NULL,
 reversed_weekly_amount numeric NOT NULL DEFAULT 0,
 reversed_weekly_calculated_amount numeric NOT NULL DEFAULT 0,
 reversed_manual_amount numeric NOT NULL DEFAULT 0,
 withdrawn_weekly_debt numeric NOT NULL DEFAULT 0,
 outstanding_debt numeric NOT NULL DEFAULT 0,
 original_contract jsonb NOT NULL,
 debt_withdrawals jsonb NOT NULL DEFAULT '[]'::jsonb,
 created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.partner_demo_reconciliations TO authenticated;
GRANT ALL ON public.partner_demo_reconciliations TO service_role;
ALTER TABLE public.partner_demo_reconciliations ENABLE ROW LEVEL SECURITY;
CREATE POLICY demo_reconciliation_owner_read ON public.partner_demo_reconciliations FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY demo_reconciliation_admin_read ON public.partner_demo_reconciliations FOR SELECT TO authenticated USING (public.is_admin_user(auth.uid()));
CREATE TRIGGER demo_reconciliation_updated_at BEFORE UPDATE ON public.partner_demo_reconciliations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
COMMENT ON TABLE public.partner_demo_reconciliations IS 'Authorized retroactive Demo reconciliation. Debt uses gross booked repass_amount of PAID withdrawals, excluding network bonuses. No bank transfers are performed.';
DO $reconcile$
DECLARE
 v_admin uuid := 'c793d66c-06c5-4fdf-9c2c-0baedd2694f6';
 v_batch text := 'demo-retroactive-approved-2026-12-08';
 v_graph_hash text; v_paid_hash text; v_bonus_hash text; v_nonweekly_hash text;
 r record; v_debt numeric; v_weekly numeric; v_cap numeric; v_manual numeric; v_original jsonb;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(v_batch,0));
 IF EXISTS(SELECT 1 FROM public.partner_demo_reconciliations WHERE batch_key=v_batch) THEN RETURN; END IF;
 CREATE TEMP TABLE _demo_targets ON COMMIT DROP AS
 SELECT pc.id,pc.user_id FROM public.partner_contracts pc JOIN public.admin_audit_log a ON a.target_id=pc.id
 WHERE a.action_type='PARTNER_CONVERT_TO_DEMO_APPROVED_20261208' AND pc.is_demo IS TRUE;
 IF (SELECT count(*) FROM _demo_targets)<>41 THEN RAISE EXCEPTION 'Expected exactly 41 approved Demo contracts'; END IF;
 PERFORM 1 FROM public.partner_contracts pc JOIN _demo_targets t ON t.id=pc.id ORDER BY pc.id FOR UPDATE OF pc;
 SELECT md5(coalesce(string_agg(to_jsonb(m)::text,'' ORDER BY id),'')) INTO v_graph_hash FROM public.expansion_team_memberships m;
 SELECT md5(coalesce(string_agg(to_jsonb(w)::text,'' ORDER BY id),'')) INTO v_paid_hash FROM public.partner_withdrawals w WHERE status='PAID';
 SELECT md5(coalesce(string_agg(to_jsonb(b)::text,'' ORDER BY id),'')) INTO v_bonus_hash FROM public.partner_referral_bonuses b;
 SELECT md5(coalesce(string_agg(to_jsonb(p)::text,'' ORDER BY id),'')) INTO v_nonweekly_hash FROM public.partner_payouts p
 WHERE NOT (partner_contract_id IN(SELECT id FROM _demo_targets) AND source='weekly_aporte' AND payout_type='partnership_weekly_repass');
 FOR r IN SELECT pc.* FROM public.partner_contracts pc JOIN _demo_targets t ON t.id=pc.id ORDER BY pc.id LOOP
  SELECT coalesce(sum(amount),0),coalesce(sum(calculated_amount),0) INTO v_weekly,v_cap FROM public.partner_payouts WHERE partner_contract_id=r.id AND source='weekly_aporte' AND payout_type='partnership_weekly_repass';
  SELECT coalesce(sum(amount),0) INTO v_manual FROM public.partner_manual_credits WHERE partner_contract_id=r.id AND id IN('8c2979fc-5409-42b8-bd55-e758d68695fa','7f00e5e3-d343-456f-b1f9-782bf41f8379','73bf43a5-787e-48ed-9d31-a79b2d383c99');
  IF EXISTS(SELECT 1 FROM public.partner_withdrawals WHERE partner_contract_id=r.id AND status='PAID' AND (repass_amount IS NULL OR repass_amount<0)) THEN RAISE EXCEPTION 'Missing withdrawal repass split for contract %',r.id; END IF;
  SELECT coalesce(sum(repass_amount),0) INTO v_debt FROM public.partner_withdrawals WHERE partner_contract_id=r.id AND status='PAID';
  INSERT INTO public.partner_demo_reconciliations(contract_id,user_id,batch_key,reversed_weekly_amount,reversed_weekly_calculated_amount,reversed_manual_amount,withdrawn_weekly_debt,outstanding_debt,original_contract,debt_withdrawals,created_by)
  VALUES(r.id,r.user_id,v_batch,v_weekly,v_cap,v_manual,v_debt,v_debt,to_jsonb(r)-ARRAY['pix_key','pix_key_type','bank_details'],coalesce((SELECT jsonb_agg(jsonb_build_object('withdrawal_id',w.id,'gross_withdrawal',w.amount,'weekly_component',w.repass_amount,'bonus_component',w.bonus_amount,'paid_at',w.paid_at)) FROM public.partner_withdrawals w WHERE w.partner_contract_id=r.id AND w.status='PAID' AND w.repass_amount>0),'[]'::jsonb),v_admin);
 END LOOP;
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_RETROACTIVE_WEEKLY_PAYOUT','partner_payout',p.id,to_jsonb(p),jsonb_build_object('amount',0,'calculated_amount',0,'gross_amount',0,'adjustment_amount',0,'final_amount',0,'status','CANCELLED','batch',v_batch),'Repasse semanal retroativo anulado por autorização de Richard Lima; valores originais preservados nesta auditoria, sem apagar pagamento bancário.'
 FROM public.partner_payouts p WHERE partner_contract_id IN(SELECT id FROM _demo_targets) AND source='weekly_aporte' AND payout_type='partnership_weekly_repass';
 UPDATE public.partner_payouts SET amount=0,calculated_amount=0,gross_amount=0,adjustment_amount=0,final_amount=0,status='CANCELLED',source_ref=coalesce(source_ref,'')||'|demo_retroactive_20261208' WHERE partner_contract_id IN(SELECT id FROM _demo_targets) AND source='weekly_aporte' AND payout_type='partnership_weekly_repass';
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_RETROACTIVE_MANUAL_REPASS','partner_manual_credit',m.id,to_jsonb(m),jsonb_build_object('amount',0,'batch',v_batch),'Crédito manual confirmado como repasse semanal por Richard Lima; anulação retroativa com histórico preservado.' FROM public.partner_manual_credits m WHERE m.id IN('8c2979fc-5409-42b8-bd55-e758d68695fa','7f00e5e3-d343-456f-b1f9-782bf41f8379','73bf43a5-787e-48ed-9d31-a79b2d383c99') AND m.partner_contract_id IN(SELECT id FROM _demo_targets);
 UPDATE public.partner_manual_credits SET amount=0 WHERE id IN('8c2979fc-5409-42b8-bd55-e758d68695fa','7f00e5e3-d343-456f-b1f9-782bf41f8379','73bf43a5-787e-48ed-9d31-a79b2d383c99') AND partner_contract_id IN(SELECT id FROM _demo_targets);
 CREATE TEMP TABLE _demo_cancel_withdrawals ON COMMIT DROP AS SELECT w.id FROM public.partner_withdrawals w WHERE w.partner_contract_id IN(SELECT id FROM _demo_targets) AND w.status IN('PENDING','APPROVED') AND w.repass_amount>0 AND w.partner_contract_id<>'947c5a05-8679-4fe9-ba64-a4021266478d'::uuid;
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_CANCEL_UNPAID_WEEKLY_WITHDRAWAL','partner_withdrawal',w.id,to_jsonb(w)-'payment_details',jsonb_build_object('status','CANCELLED','bonus_returned_to_wallet',w.bonus_amount,'batch',v_batch),'Saque ainda não pago cancelado porque contém repasses Demo anulados. Parcela de bônus devolvida à carteira, sem desconto nem movimentação bancária.' FROM public.partner_withdrawals w WHERE w.id IN(SELECT id FROM _demo_cancel_withdrawals);
 UPDATE public.partner_withdrawals SET status='CANCELLED',cancelled_at=now(),rejection_reason='Repasses semanais anulados retroativamente por conversão Demo; bônus devolvido à carteira para nova solicitação.' WHERE id IN(SELECT id FROM _demo_cancel_withdrawals);
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_REVERSE_EXPANSION_POINTS','expansion_points_ledger',l.id,to_jsonb(l),jsonb_build_object('status','REVERSED','effective_points',0,'batch',v_batch),'Pontos de origem Demo anulados retroativamente; evento original preservado e excluído do saldo por status REVERSED.' FROM public.expansion_points_ledger l WHERE l.status='CONFIRMED' AND (l.contract_id IN(SELECT id FROM _demo_targets) OR l.reverses_id IN(SELECT id FROM public.expansion_points_ledger WHERE contract_id IN(SELECT id FROM _demo_targets)));
 UPDATE public.expansion_points_ledger SET status='REVERSED',reason=concat_ws(' | ',reason,'Anulação retroativa Demo autorizada por Richard Lima em 08/12/2026'),admin_id=v_admin WHERE status='CONFIRMED' AND (contract_id IN(SELECT id FROM _demo_targets) OR reverses_id IN(SELECT id FROM public.expansion_points_ledger WHERE contract_id IN(SELECT id FROM _demo_targets)));
 CREATE TEMP TABLE _demo_binary_delta ON COMMIT DROP AS SELECT partner_contract_id,coalesce(sum(points_added) FILTER(WHERE position='left'),0) l,coalesce(sum(points_added) FILTER(WHERE position='right'),0) r FROM public.binary_points_log WHERE source_contract_id IN(SELECT id FROM _demo_targets) GROUP BY partner_contract_id;
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_ZERO_BINARY_SOURCE_POINTS','binary_points_log',b.id,to_jsonb(b),jsonb_build_object('points_added',0,'batch',v_batch),'Contribuição de origem Demo zerada; registro original preservado nesta auditoria.' FROM public.binary_points_log b WHERE b.source_contract_id IN(SELECT id FROM _demo_targets) AND b.points_added<>0;
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_ZERO_PROPAGATED_BINARY_TOTALS','partner_binary_position',p.id,to_jsonb(p),jsonb_build_object('left_points',greatest(p.left_points-d.l,0),'right_points',greatest(p.right_points-d.r,0),'total_left_points',greatest(p.total_left_points-d.l,0),'total_right_points',greatest(p.total_right_points-d.r,0),'removed_left',d.l,'removed_right',d.r,'batch',v_batch),'Removidas somente as contribuições históricas originadas nos contratos Demo; posição, patrocinador e descendentes preservados. Pisos em zero evitam totais negativos.' FROM public.partner_binary_positions p JOIN _demo_binary_delta d ON d.partner_contract_id=p.partner_contract_id;
 UPDATE public.partner_binary_positions p SET left_points=greatest(p.left_points-d.l,0),right_points=greatest(p.right_points-d.r,0),total_left_points=greatest(p.total_left_points-d.l,0),total_right_points=greatest(p.total_right_points-d.r,0),updated_at=now() FROM _demo_binary_delta d WHERE d.partner_contract_id=p.partner_contract_id;
 UPDATE public.binary_points_log SET points_added=0 WHERE source_contract_id IN(SELECT id FROM _demo_targets) AND points_added<>0;
 FOR r IN SELECT pc.* FROM public.partner_contracts pc JOIN _demo_targets t ON t.id=pc.id LOOP
  SELECT outstanding_debt INTO v_debt FROM public.partner_demo_reconciliations WHERE contract_id=r.id;
  UPDATE public.partner_contracts SET available_balance=0,total_received=0,total_withdrawn=coalesce((SELECT sum(repass_amount) FROM public.partner_withdrawals WHERE partner_contract_id=r.id AND status='PAID'),0),reserved_balance=coalesce((SELECT sum(a.reserved_amount) FROM public.withdrawal_allocations a JOIN public.partner_withdrawals w ON w.id=a.withdrawal_id WHERE a.contract_id=r.id AND a.balance_type='partnership_repass' AND a.status='RESERVED' AND w.status IN('PENDING','APPROVED','PROCESSING')),0),updated_at=now() WHERE id=r.id;
  UPDATE public.contract_balance_anomalies SET credited=CASE WHEN r.id='947c5a05-8679-4fe9-ba64-a4021266478d'::uuid THEN 13000 ELSE 0 END,withdrawn=v_debt,reserved=(SELECT reserved_balance FROM public.partner_contracts WHERE id=r.id),deficit=v_debt,detected_at=now() WHERE contract_id=r.id;
  INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
  SELECT v_admin,'Richard Lima','DEMO_RETROACTIVE_CONTRACT_RECONCILED','partner_contract',pc.id,(SELECT original_contract FROM public.partner_demo_reconciliations WHERE contract_id=pc.id),jsonb_build_object('contract',to_jsonb(pc)-ARRAY['pix_key','pix_key_type','bank_details'],'recorded_weekly_debt',v_debt,'batch',v_batch),'Repasses semanais e saldo correspondente zerados; dívida bruta da parcela de repasse já sacada registrada separadamente, sem transferências e sem tocar nos bônus de rede.' FROM public.partner_contracts pc WHERE pc.id=r.id;
 END LOOP;
 IF EXISTS(SELECT 1 FROM public.partner_payouts WHERE partner_contract_id IN(SELECT id FROM _demo_targets) AND source='weekly_aporte' AND payout_type='partnership_weekly_repass' AND (amount<>0 OR calculated_amount<>0 OR status<>'CANCELLED')) THEN RAISE EXCEPTION 'Weekly payout reconciliation failed'; END IF;
 IF EXISTS(SELECT 1 FROM public.expansion_points_ledger WHERE contract_id IN(SELECT id FROM _demo_targets) AND status='CONFIRMED') THEN RAISE EXCEPTION 'Expansion source points remain active'; END IF;
 IF EXISTS(SELECT 1 FROM public.binary_points_log WHERE source_contract_id IN(SELECT id FROM _demo_targets) AND points_added<>0) THEN RAISE EXCEPTION 'Binary source points remain active'; END IF;
 IF v_graph_hash IS DISTINCT FROM (SELECT md5(coalesce(string_agg(to_jsonb(m)::text,'' ORDER BY id),'')) FROM public.expansion_team_memberships m) THEN RAISE EXCEPTION 'Network structure changed'; END IF;
 IF v_paid_hash IS DISTINCT FROM (SELECT md5(coalesce(string_agg(to_jsonb(w)::text,'' ORDER BY id),'')) FROM public.partner_withdrawals w WHERE status='PAID') THEN RAISE EXCEPTION 'Paid withdrawal history changed'; END IF;
 IF v_bonus_hash IS DISTINCT FROM (SELECT md5(coalesce(string_agg(to_jsonb(b)::text,'' ORDER BY id),'')) FROM public.partner_referral_bonuses b) THEN RAISE EXCEPTION 'Referral financial bonuses changed'; END IF;
 IF v_nonweekly_hash IS DISTINCT FROM (SELECT md5(coalesce(string_agg(to_jsonb(p)::text,'' ORDER BY id),'')) FROM public.partner_payouts p WHERE NOT(partner_contract_id IN(SELECT id FROM _demo_targets) AND source='weekly_aporte' AND payout_type='partnership_weekly_repass')) THEN RAISE EXCEPTION 'Unrelated payouts changed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.partner_manual_credits WHERE id='6eda23b6-bfba-4862-95fa-284507b20839' AND amount=13000 AND credit_type='bonus') THEN RAISE EXCEPTION 'Tadeu manual bonus was changed'; END IF;
END;
$reconcile$;