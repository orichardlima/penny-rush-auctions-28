-- Conferência das permissões fechadas em 18/12/2026 (incidente de 17/12).
-- Somente leitura: cada linha deve voltar com ok = true.
SELECT 'visitante só executa funções públicas' AS regra,
       NOT EXISTS (
         SELECT 1 FROM pg_proc p
         WHERE p.pronamespace = 'public'::regnamespace AND p.prokind = 'f'
           AND p.prorettype <> 'trigger'::regtype
           AND has_function_privilege('anon', p.oid, 'EXECUTE')
           AND p.proname <> ALL (ARRAY[
             'check_affiliate_code_availability','get_contract_by_referral_code','get_public_profiles',
             'get_site_maintenance_status','current_server_time','get_auction_recent_bidders',
             'is_admin_user','is_super_admin','points_is_admin','session_has_mfa','get_user_affiliate_id',
             'is_affiliate_manager','_is_privileged_writer','_profile_data_complete',
             'expansion_bahia_today','expansion_effective_cutoff','expansion_normalize_plan_name',
             'expansion_rank_order','expansion_validate_required_leaders','expansion_last_closed_week',
             '_is_valid_cpf','add_business_days','expansion_fmt_br','expansion_team_balances'])
       ) AS ok
UNION ALL
SELECT 'rotinas internas fechadas para contas comuns',
       NOT EXISTS (
         SELECT 1 FROM pg_proc p
         WHERE p.pronamespace = 'public'::regnamespace
           AND (p.proname LIKE '%\_impl' OR p.proname = ANY (ARRAY[
             'propagate_binary_points','recalc_partner_contract_totals','process_fast_start_bonus',
             'points_reverse_settlement','points_settle_auction_safe','expansion_recompute_memberships',
             '_bot_finalize_auction','bot_tick','execute_overdue_bot_bids','execute_panic_bids',
             'decrement_auction_timers','cleanup_old_bids_batch','archive_old_finished_auctions',
             'expire_bid_lots','place_bid_as','get_revenue_trends','get_financial_summary']))
           AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
       )
UNION ALL
SELECT 'configurações: leitura comum só das chaves públicas',
       NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'system_settings'
                   AND cmd = 'SELECT' AND qual = 'true')
       AND (SELECT bool_and(strpos(p.prosrc, k) = 0)
            FROM pg_proc p, unnest(ARRAY['super_admin_user_id','mercadopago_account_mode',
              'active_payment_gateway','partner_fund_percentage']) AS k
            WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'system_setting_is_public')
       AND (SELECT bool_and(strpos(p.prosrc, k) > 0)
            FROM pg_proc p, unnest(ARRAY['withdrawal_fee_percentage','finished_auctions_display_hours']) AS k
            WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'system_setting_is_public')
UNION ALL
SELECT 'lances: sem leitura geral nem inserção aberta de contas automáticas',
       NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'bids'
                   AND (qual = 'true' OR policyname = 'Bots can insert bids'))
UNION ALL
SELECT 'legado binário, carreira e regras de pontos sem leitura geral',
       NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public'
                   AND tablename IN ('binary_cycle_closures','expansion_career_config','points_rules',
                                     'daily_revenue_config','weekly_revenue_snapshots')
                   AND cmd = 'SELECT' AND qual IN ('true', '(auth.uid() IS NOT NULL)'))
UNION ALL
SELECT 'liquidação de pontos e rotina interna de contrato fechadas para contas comuns',
       NOT EXISTS (SELECT 1 FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace
                   AND p.proname IN ('points_settle_auction', '_check_contract_version_status_impl')
                   AND has_function_privilege('authenticated', p.oid, 'EXECUTE'))
UNION ALL
SELECT 'contratos indicados e situação de contrato conferem quem chama',
       (SELECT bool_and(strpos(p.prosrc, 'auth.uid()') > 0) FROM pg_proc p
        WHERE p.pronamespace = 'public'::regnamespace
          AND p.proname IN ('get_referred_contracts_info', 'check_contract_version_status'))
UNION ALL
SELECT 'tabelas novas nascem fechadas para visitantes e contas comuns',
       NOT EXISTS (SELECT 1 FROM pg_default_acl d JOIN pg_namespace n ON n.oid = d.defaclnamespace
                   WHERE n.nspname = 'public' AND pg_get_userbyid(d.defaclrole) = 'postgres'
                     AND d.defaclobjtype IN ('r', 'S')
                     AND (d.defaclacl::text LIKE '%anon=%' OR d.defaclacl::text LIKE '%authenticated=%'))
UNION ALL
SELECT 'carteira de pontos suspensa, bloqueada ou encerrada não reserva pontos',
       (SELECT strpos(p.prosrc, 'wallet_not_active') > 0
               AND NOT has_function_privilege('authenticated', p.oid, 'EXECUTE')
        FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'points_reserve');
