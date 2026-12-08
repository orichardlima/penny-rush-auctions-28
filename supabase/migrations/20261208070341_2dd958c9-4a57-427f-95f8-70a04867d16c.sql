DROP POLICY demo_reconciliation_owner_read ON public.partner_demo_reconciliations;
DROP POLICY demo_reconciliation_admin_read ON public.partner_demo_reconciliations;
CREATE POLICY demo_reconciliation_read ON public.partner_demo_reconciliations FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.is_admin_user(auth.uid()));
DO $points$
DECLARE
 v_admin uuid := 'c793d66c-06c5-4fdf-9c2c-0baedd2694f6';
 v_batch text := 'demo-retroactive-approved-2026-12-08';
 s record; t record; v_total numeric; v_largest numeric; v_root uuid; v_others numeric; v_vqe numeric; v_pct numeric; v_cap numeric; v_raw numeric; v_payable numeric; v_sum numeric; v_remainder numeric; v_before jsonb; v_after jsonb; v_financial_hash text; v_network_hash text; v_count integer:=0;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(v_batch,0));
 IF EXISTS(SELECT 1 FROM public.admin_audit_log WHERE action_type='DEMO_EXPANSION_POINT_SNAPSHOTS_RECONCILED') THEN RETURN; END IF;
 IF (SELECT count(*) FROM public.partner_demo_reconciliations WHERE batch_key=v_batch)<>41 THEN RAISE EXCEPTION 'Source reconciliation must complete first'; END IF;
 LOCK TABLE public.expansion_points_ledger,public.expansion_team_consumptions,public.expansion_period_snapshots IN SHARE ROW EXCLUSIVE MODE;
 CREATE TEMP TABLE _demo_point_ancestors ON COMMIT DROP AS
 SELECT DISTINCT m.ancestor_user_id user_id FROM public.expansion_team_memberships m JOIN public.expansion_points_ledger l ON l.user_id=m.descendant_user_id JOIN public.admin_audit_log a ON a.target_id=l.id AND a.action_type='DEMO_REVERSE_EXPANSION_POINTS'
 WHERE l.created_at>=m.effective_from AND (m.effective_to IS NULL OR l.created_at<m.effective_to);
 SELECT md5(coalesce(string_agg(jsonb_build_object('id',id,'final_bonus',final_bonus,'simulated_bonus_value',simulated_bonus_value,'payout_reference',payout_reference,'status_official',status_official)::text,'' ORDER BY id),'')) INTO v_financial_hash FROM public.expansion_period_snapshots;
 SELECT md5(coalesce(string_agg(to_jsonb(m)::text,'' ORDER BY id),'')) INTO v_network_hash FROM public.expansion_team_memberships m;
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_EXPANSION_SNAPSHOT_POINTS_BEFORE','expansion_period_snapshot',ss.id,to_jsonb(ss),jsonb_build_object('batch',v_batch,'financial_bonus_preserved',true),'Fotografia original preservada antes de retirar pontos Demo. Valores financeiros de bônus de equipe não são estornados nesta operação.' FROM public.expansion_period_snapshots ss WHERE ss.user_id IN(SELECT user_id FROM _demo_point_ancestors);
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 SELECT v_admin,'Richard Lima','DEMO_EXPANSION_CONSUMPTION_POINTS_BEFORE','expansion_team_consumption',tc.id,to_jsonb(tc),jsonb_build_object('batch',v_batch),'Consumo de pontos anterior preservado para reconstrução cronológica sem as origens Demo.' FROM public.expansion_team_consumptions tc WHERE tc.user_id IN(SELECT user_id FROM _demo_point_ancestors);
 UPDATE public.expansion_team_consumptions SET points_available=0,points_consumed=0,balance_after=0 WHERE user_id IN(SELECT user_id FROM _demo_point_ancestors);
 CREATE TEMP TABLE _demo_week_balances(team uuid PRIMARY KEY,avail numeric NOT NULL,consumed numeric NOT NULL DEFAULT 0,role text NOT NULL DEFAULT 'OTHER') ON COMMIT DROP;
 FOR s IN SELECT ss.* FROM public.expansion_period_snapshots ss WHERE ss.user_id IN(SELECT user_id FROM _demo_point_ancestors) ORDER BY ss.period_end,ss.user_id LOOP
  PERFORM pg_advisory_xact_lock(hashtextextended('exp_close:'||s.user_id::text||':'||s.period_start::text,0));
  DELETE FROM _demo_week_balances WHERE team IS NOT NULL;
  INSERT INTO _demo_week_balances(team,avail) SELECT team_root_user_id,points_available FROM public.expansion_team_balances(s.user_id,s.period_end) WHERE points_available>0;
  SELECT coalesce(sum(avail),0),coalesce(jsonb_object_agg(team::text,avail),'{}'::jsonb) INTO v_total,v_before FROM _demo_week_balances;
  v_root:=NULL; v_largest:=0;
  SELECT team,avail INTO v_root,v_largest FROM _demo_week_balances ORDER BY avail DESC,team ASC LIMIT 1;
  v_largest:=coalesce(v_largest,0); v_others:=v_total-v_largest; v_vqe:=least(v_largest,v_others);
  v_pct:=coalesce(s.bonus_percent,0); v_cap:=coalesce(s.weekly_cap_value,s.weekly_cap,0);
  v_raw:=round(v_vqe*v_pct/100,2); v_payable:=CASE WHEN v_raw>0 AND v_cap>0 THEN floor(v_vqe*least(v_raw,v_cap)/v_raw) ELSE 0 END;
  IF v_root IS NOT NULL THEN UPDATE _demo_week_balances SET role='LARGEST',consumed=v_payable WHERE team=v_root; END IF;
  IF v_payable>0 AND v_others>0 THEN
   UPDATE _demo_week_balances SET consumed=floor(v_payable*avail/v_others) WHERE team<>v_root;
   SELECT coalesce(sum(consumed),0) INTO v_sum FROM _demo_week_balances WHERE team<>v_root;
   v_remainder:=v_payable-v_sum;
   FOR t IN SELECT team FROM _demo_week_balances WHERE team<>v_root ORDER BY ((v_payable*avail/v_others)-floor(v_payable*avail/v_others)) DESC,team ASC LOOP
    EXIT WHEN v_remainder<=0;
    UPDATE _demo_week_balances SET consumed=consumed+1 WHERE team=t.team;
    v_remainder:=v_remainder-1;
   END LOOP;
  END IF;
  FOR t IN SELECT * FROM _demo_week_balances LOOP
   INSERT INTO public.expansion_team_consumptions(snapshot_id,user_id,team_root_user_id,period_start,period_end,role,points_available,points_consumed,balance_after)
   VALUES(s.id,s.user_id,t.team,s.period_start,s.period_end,t.role,t.avail,t.consumed,t.avail-t.consumed)
   ON CONFLICT(snapshot_id,team_root_user_id) DO UPDATE SET role=EXCLUDED.role,points_available=EXCLUDED.points_available,points_consumed=EXCLUDED.points_consumed,balance_after=EXCLUDED.balance_after;
  END LOOP;
  SELECT coalesce(sum(consumed),0),coalesce(jsonb_object_agg(team::text,avail-consumed) FILTER(WHERE avail-consumed<>0),'{}'::jsonb) INTO v_sum,v_after FROM _demo_week_balances;
  UPDATE public.expansion_period_snapshots SET
   personal_points=coalesce((SELECT sum(l.points) FROM public.expansion_points_ledger l WHERE l.user_id=s.user_id AND l.status='CONFIRMED' AND (l.created_at AT TIME ZONE 'America/Bahia')::date<=s.period_end),0),
   organizational_points=v_total,points_by_team=v_before,qualified_teams_count=(SELECT count(*) FROM _demo_week_balances),
   concentration_pct=CASE WHEN v_total>0 THEN round(100*v_largest/v_total,2) ELSE 0 END,
   largest_team_user_id=v_root,largest_team_points=v_largest,other_teams_points=v_others,vqe_points=v_vqe,payable_vqe_points=v_payable,
   total_points_consumed=v_sum,carryforward_points=greatest(v_total-v_sum,0),balances_before=v_before,balances_after=v_after,
   computation_meta=coalesce(computation_meta,'{}'::jsonb)||jsonb_build_object('demo_points_reconciled_batch',v_batch,'demo_points_reconciled_at',now(),'financial_bonus_preserved',true)
  WHERE id=s.id;
  v_count:=v_count+1;
 END LOOP;
 IF EXISTS(SELECT 1 FROM public.expansion_team_consumptions tc WHERE tc.user_id IN(SELECT user_id FROM _demo_point_ancestors) AND (tc.points_consumed<0 OR tc.points_available<0 OR tc.balance_after<0 OR tc.points_consumed>tc.points_available)) THEN RAISE EXCEPTION 'Invalid rebuilt point consumption'; END IF;
 IF v_financial_hash IS DISTINCT FROM (SELECT md5(coalesce(string_agg(jsonb_build_object('id',id,'final_bonus',final_bonus,'simulated_bonus_value',simulated_bonus_value,'payout_reference',payout_reference,'status_official',status_official)::text,'' ORDER BY id),'')) FROM public.expansion_period_snapshots) THEN RAISE EXCEPTION 'Financial snapshot values changed'; END IF;
 IF v_network_hash IS DISTINCT FROM (SELECT md5(coalesce(string_agg(to_jsonb(m)::text,'' ORDER BY id),'')) FROM public.expansion_team_memberships m) THEN RAISE EXCEPTION 'Network structure changed'; END IF;
 INSERT INTO public.admin_audit_log(admin_user_id,admin_name,action_type,target_type,target_id,old_values,new_values,description)
 VALUES(v_admin,'Richard Lima','DEMO_EXPANSION_POINT_SNAPSHOTS_RECONCILED','reconciliation_batch',v_admin,jsonb_build_object('financial_snapshot_hash',v_financial_hash,'network_hash',v_network_hash),jsonb_build_object('batch',v_batch,'snapshots_reconciled',v_count,'ancestors_reconciled',(SELECT count(*) FROM _demo_point_ancestors),'financial_bonus_preserved',true),'Saldos e consumos de pontos reconstruídos cronologicamente sem eventos Demo, usando percentual e teto originais de cada fotografia. Nenhuma mudança de posição ou pagamento de bônus de equipe.');
END;
$points$;