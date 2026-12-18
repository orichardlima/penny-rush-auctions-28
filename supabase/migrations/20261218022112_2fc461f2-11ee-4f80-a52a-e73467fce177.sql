-- Etapa 1 (incidente 17/12): fechar funções do banco abertas a visitantes e contas comuns.
-- Nenhum dado é alterado; apenas permissões de execução e verificação de quem chama.

CREATE OR REPLACE FUNCTION public._request_role()
RETURNS text
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    nullif(current_setting('request.jwt.claim.role', true), ''),
    ''
  );
$$;
REVOKE ALL ON FUNCTION public._request_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._request_role() TO service_role;

-- 1) Funções que o site chama: a lógica original passa a ser interna (_<nome>_impl)
--    e o nome público vira uma porta que confere quem chama.
DO $do$
DECLARE
  r record;
  v_impl text;
  v_call text;
  v_guard text;
  v_ret text;
  v_end_user constant text := 'public._request_role() IN (''anon'', ''authenticated'')';
  v_not_admin constant text := 'NOT coalesce(public.is_admin_user(auth.uid()), false)';
  v_deny constant text := 'RAISE EXCEPTION ''Acesso negado'' USING ERRCODE = ''42501'';';
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, p.pronargs, p.proretset,
           pg_get_function_arguments(p.oid) AS args,
           pg_get_function_result(p.oid) AS res,
           g.kind
    FROM (VALUES
      ('get_auction_financials', 'admin'),
      ('get_auction_participants', 'admin'),
      ('get_financial_summary_filtered', 'admin'),
      ('get_revenue_trends_filtered', 'admin'),
      ('get_hourly_activity', 'admin'),
      ('preview_binary_cycle_closure', 'admin'),
      ('ensure_partner_referral_bonuses', 'admin_or_trigger'),
      ('get_user_orders', 'self'),
      ('get_user_analytics', 'self'),
      ('get_binary_tree', 'tree')
    ) AS g(fname, kind)
    JOIN pg_proc p ON p.proname = g.fname AND p.pronamespace = 'public'::regnamespace
  LOOP
    v_impl := '_' || r.proname || '_impl';
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = v_impl AND pronamespace = 'public'::regnamespace) THEN
      CONTINUE;
    END IF;

    SELECT coalesce(string_agg('$' || i, ', ' ORDER BY i), '') INTO v_call
    FROM generate_series(1, r.pronargs) AS i;

    v_guard := CASE r.kind
      WHEN 'admin' THEN
        format('IF %s AND %s THEN %s END IF;', v_end_user, v_not_admin, v_deny)
      WHEN 'admin_or_trigger' THEN
        format('IF pg_trigger_depth() = 0 AND %s AND %s THEN %s END IF;', v_end_user, v_not_admin, v_deny)
      WHEN 'self' THEN
        format('IF %s AND NOT (auth.uid() IS NOT NULL AND $1 = auth.uid()) AND %s THEN %s END IF;', v_end_user, v_not_admin, v_deny)
      WHEN 'tree' THEN
        format($g$IF %s AND %s AND NOT (
          auth.uid() IS NOT NULL AND (
            EXISTS (SELECT 1 FROM public.partner_contracts pc WHERE pc.id = $1 AND pc.user_id = auth.uid())
            OR EXISTS (
              WITH RECURSIVE up AS (
                SELECT bp.partner_contract_id, bp.parent_contract_id, 0 AS d
                FROM public.partner_binary_positions bp
                WHERE bp.partner_contract_id = $1
                UNION ALL
                SELECT bp.partner_contract_id, bp.parent_contract_id, up.d + 1
                FROM public.partner_binary_positions bp
                JOIN up ON bp.partner_contract_id = up.parent_contract_id
                WHERE up.d < 500
              )
              SELECT 1 FROM up
              JOIN public.partner_contracts pc ON pc.id = up.partner_contract_id
              WHERE pc.user_id = auth.uid()
            )
          )
        ) THEN %s END IF;$g$, v_end_user, v_not_admin, v_deny)
    END;

    v_ret := CASE
      WHEN r.proretset THEN format('RETURN QUERY SELECT * FROM public.%I(%s);', v_impl, v_call)
      WHEN r.res = 'void' THEN format('PERFORM public.%I(%s); RETURN;', v_impl, v_call)
      ELSE format('RETURN public.%I(%s);', v_impl, v_call)
    END;

    EXECUTE format('ALTER FUNCTION %s RENAME TO %I', r.oid::regprocedure, v_impl);
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.oid::regprocedure);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.oid::regprocedure);

    EXECUTE format(
      'CREATE FUNCTION public.%I(%s) RETURNS %s LANGUAGE plpgsql SECURITY DEFINER SET search_path = '''' AS $w$ BEGIN %s %s END; $w$',
      r.proname, r.args, r.res, v_guard, v_ret);
    EXECUTE format('REVOKE ALL ON FUNCTION public.%I(%s) FROM PUBLIC, anon', r.proname, pg_get_function_identity_arguments(r.oid));
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(%s) TO authenticated, service_role', r.proname, pg_get_function_identity_arguments(r.oid));
  END LOOP;
END
$do$;

-- 2) Funções internas (rotinas, gatilhos e servidor): ninguém de fora executa.
DO $do$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.prokind = 'f'
      AND p.proname = ANY (ARRAY[
        '_bot_finalize_auction','_points_ensure_wallet','_schedule_bot_only_finalization',
        'admin_transfer_partner_sponsor','archive_old_finished_auctions','bot_protection_loop',
        'bot_protection_loop_safe','bot_tick','bot_tick_safe','calculate_early_termination',
        'cleanup_old_bids_batch','decrement_auction_timers','execute_overdue_bot_bids',
        'execute_overdue_bot_bids_safe','execute_panic_bids','expansion_career_ledger_net_rows',
        'expansion_compute_week','expansion_current_period','expansion_eligible_leaders',
        'expansion_notify_cap_alerts','expansion_notify_snapshot','expansion_plan_points_for',
        'expansion_plan_setting_value','expansion_position_override_active',
        'expansion_recompute_memberships','expansion_structural_lock_active',
        'expansion_upgrade_points_delta','expansion_weekly_cap_for','expire_bid_lots',
        'find_orphan_binary_points','get_admin_audit_log','get_affiliate_commission_rates',
        'get_affiliate_eligibility','get_auction_revenue','get_conversion_funnel',
        'get_financial_summary','get_random_bot','get_revenue_trends','is_auction_final_for_points',
        'notify_bid_expirations','panic_tick_loop','partner_choose_new_sponsor',
        'partner_credit_available','partner_credit_is_blocked','partner_get_binary_downline',
        'partner_leave_sponsor_network','partner_process_expired_network_exits',
        'partner_request_leave_sponsor','partner_send_network_exit_reminders','place_bid_as',
        'points_audience_mode','points_audience_version','points_canonical_credit_active',
        'points_get_bool','points_get_json','points_get_num','points_get_time',
        'points_reverse_settlement','points_rule_has_dependencies','points_settle_auction_safe',
        'points_user_in_audience','preview_consume_bid_lots','process_fast_start_bonus',
        'propagate_binary_points','rebuild_auction_last_bidders','recalc_partner_contract_totals',
        'release_protection_lock','resolve_manager_by_ref_code','scan_withdrawal_integrity',
        'tick_bot_executor','try_protection_lock','validate_withdrawal_composition'
      ])
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END
$do$;

-- 3) Demais funções: visitantes sem login só executam o que as páginas públicas usam.
DO $do$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig,
           has_function_privilege('authenticated', p.oid, 'EXECUTE') AS had_auth
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.prokind = 'f'
      AND p.prorettype <> 'trigger'::regtype
      AND has_function_privilege('anon', p.oid, 'EXECUTE')
      AND p.proname <> ALL (ARRAY[
        'check_affiliate_code_availability','get_contract_by_referral_code','get_public_profiles',
        'get_site_maintenance_status','current_server_time',
        'is_admin_user','is_super_admin','points_is_admin','session_has_mfa','get_user_affiliate_id',
        'is_affiliate_manager','_is_privileged_writer','_profile_data_complete',
        'expansion_bahia_today','expansion_effective_cutoff','expansion_normalize_plan_name',
        'expansion_rank_order','expansion_validate_required_leaders','expansion_last_closed_week',
        '_is_valid_cpf','add_business_days','expansion_fmt_br','expansion_team_balances'
      ])
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', r.sig);
    IF r.had_auth THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', r.sig);
    END IF;
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END
$do$;