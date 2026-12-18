CREATE SCHEMA IF NOT EXISTS restore_20261218;
REVOKE ALL ON SCHEMA restore_20261218 FROM PUBLIC, anon, authenticated;

DO $snap$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['partner_contracts','partner_payouts','partner_withdrawals','withdrawal_allocations','partner_referral_bonuses','partner_binary_positions','binary_points_log','partner_network_wallets','partner_network_wallet_transactions','partner_credit_lines','partner_credit_debts','partner_credit_transactions','expansion_points_ledger','expansion_team_memberships','bid_lots','bid_lot_consumptions','bid_purchases','profiles','partner_payment_intents','partner_upgrades','partner_plans','referral_links','ad_center_completions','contract_acceptances','contract_balance_anomalies','partner_weekly_scores','partner_weekly_eligibility','affiliates','affiliate_commissions','affiliate_withdrawals','affiliate_referrals','auctions','orders','auction_points_settlements','auction_points_settlement_items','points_wallets','points_ledger','points_redemptions','points_store_items','system_settings','withdrawal_integrity_issues','fast_start_achievements','partner_level_points','notifications','expansion_partner_ranks','expansion_period_snapshots','partner_withdrawal_receipts','partner_manual_credits','partner_early_terminations','product_templates','mercadopago_charges','magenpay_charges','admin_audit_log','admin_impersonation_log','partner_payment_details_audit','performance_audit_logs']
  LOOP
    IF to_regclass('public.'||quote_ident(t)) IS NOT NULL AND to_regclass('restore_20261218.'||quote_ident(t)) IS NULL THEN
      EXECUTE format('CREATE TABLE restore_20261218.%I AS SELECT s.xmin::text::bigint AS _xmin, s.* FROM public.%I s', t, t);
    END IF;
  END LOOP;
END $snap$;

CREATE TABLE IF NOT EXISTS restore_20261218.run_log (
  id bigserial PRIMARY KEY, ran_at timestamptz NOT NULL DEFAULT now(), applied boolean NOT NULL, report jsonb NOT NULL);
REVOKE ALL ON ALL TABLES IN SCHEMA restore_20261218 FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA restore_20261218 FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION restore_20261218.run(p_apply boolean)
RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
DECLARE
  t0 constant timestamptz := '2026-12-17 13:25:35+00';
  t1 constant timestamptz := '2026-12-18 00:00:00+00';
  bad_pix constant text := '9305a56e-e28d-429f-95c9-b90455964bcf';
  v_admin constant uuid := 'c793d66c-06c5-4fdf-9c2c-0baedd2694f6';
  r jsonb := '{}'::jsonb; n int; n2 int; rec record; v_has_fk boolean; v_conf jsonb := '[]'::jsonb; v_pix jsonb := '[]'::jsonb; v_before jsonb; v_after jsonb;
BEGIN
  IF EXISTS (SELECT 1 FROM restore_20261218.run_log WHERE applied) THEN RAISE EXCEPTION 'restauracao ja aplicada'; END IF;
  PERFORM set_config('session_replication_role','replica',true);

  SELECT jsonb_build_object(
    'contratos',(SELECT count(*) FROM partner_contracts),
    'contratos_ativos',(SELECT count(*) FROM partner_contracts WHERE status='ACTIVE'),
    'aportes_ativos_nao_demo',(SELECT COALESCE(sum(aporte_value),0) FROM partner_contracts WHERE status='ACTIVE' AND NOT COALESCE(is_demo,false)),
    'repasses',(SELECT count(*) FROM partner_payouts),
    'repasses_pagos_total',(SELECT COALESCE(sum(amount),0) FROM partner_payouts WHERE status='PAID'),
    'saques',(SELECT jsonb_object_agg(status, x) FROM (SELECT status, jsonb_build_object('n',count(*),'total',sum(amount)) x FROM partner_withdrawals GROUP BY 1) q),
    'saldo_disponivel_contratos',(SELECT COALESCE(sum(available_balance),0) FROM partner_contracts),
    'saldo_reservado_contratos',(SELECT COALESCE(sum(reserved_balance),0) FROM partner_contracts),
    'carteiras_bonus',(SELECT jsonb_build_object('disponivel',sum(available_balance),'reservado',sum(reserved_balance),'creditado',sum(total_credited),'sacado',sum(total_withdrawn)) FROM partner_network_wallets),
    'bonus_pendentes',(SELECT jsonb_build_object('n',count(*),'total',COALESCE(sum(bonus_value),0)) FROM partner_referral_bonuses WHERE status='PENDING'),
    'lances_em_lotes_ativos',(SELECT COALESCE(sum(remaining_amount),0) FROM bid_lots WHERE lot_status='active')
  ) INTO v_before;

  CREATE TEMP TABLE _f ON COMMIT DROP AS
    SELECT user_id FROM profiles WHERE created_at >= t0 AND created_at < t1 AND full_name ~ '(Probe|Renamed)';
  SELECT count(*) INTO n FROM _f; r := r || jsonb_build_object('contas_de_teste', n);
  IF n <> 119 THEN RAISE EXCEPTION 'esperava 119 contas de teste, achei %', n; END IF;

  CREATE TEMP TABLE _fc ON COMMIT DROP AS
    SELECT id FROM partner_contracts WHERE user_id IN (SELECT user_id FROM _f)
    UNION SELECT id FROM partner_contracts WHERE created_at >= t0 AND created_at < t1 AND payment_id IS NULL;
  SELECT count(*) INTO n FROM _fc; r := r || jsonb_build_object('contratos_fraudulentos', n,
     'contratos_fraudulentos_em_contas_reais', (SELECT count(*) FROM partner_contracts WHERE id IN (SELECT id FROM _fc) AND user_id NOT IN (SELECT user_id FROM _f)));
  IF n <> 131 THEN RAISE EXCEPTION 'esperava 131 contratos fraudulentos, achei %', n; END IF;

  -- contratos reais tocados no ataque
  CREATE TEMP TABLE _rt ON COMMIT DROP AS
    SELECT id FROM partner_contracts WHERE updated_at >= t0 AND id NOT IN (SELECT id FROM _fc);
  r := r || jsonb_build_object('contratos_reais_alterados', (SELECT count(*) FROM _rt));

  -- saques do ataque
  CREATE TEMP TABLE _w ON COMMIT DROP AS
    SELECT id, wallet_user_id, partner_contract_id FROM partner_withdrawals
     WHERE partner_contract_id IN (SELECT id FROM _fc) OR (requested_at >= '2026-12-17 10:00:00+00' AND requested_at < t1);
  SELECT count(*) INTO n FROM _w; r := r || jsonb_build_object('saques_do_ataque_removidos', n);
  IF n <> 220 THEN RAISE EXCEPTION 'esperava 220 saques do ataque, achei %', n; END IF;
  CREATE TEMP TABLE _wu ON COMMIT DROP AS
    SELECT DISTINCT a.wallet_user_id AS user_id FROM withdrawal_allocations a WHERE a.withdrawal_id IN (SELECT id FROM _w) AND a.wallet_user_id IS NOT NULL;

  DELETE FROM partner_network_wallet_transactions WHERE source_type='partner_withdrawal' AND source_id IN (SELECT id FROM _w);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('movimentos_carteira_bonus_removidos', n);
  DELETE FROM withdrawal_allocations WHERE withdrawal_id IN (SELECT id FROM _w);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('reservas_de_saque_removidas', n);
  DELETE FROM withdrawal_integrity_issues WHERE withdrawal_id IN (SELECT id FROM _w);
  DELETE FROM partner_withdrawals WHERE id IN (SELECT id FROM _w);

  -- repasses do ataque
  DELETE FROM partner_payouts WHERE partner_contract_id IN (SELECT id FROM _fc);
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM partner_payouts WHERE paid_at >= t0 AND paid_at < t1 AND COALESCE(payout_type,'partnership_weekly_repass')='partnership_weekly_repass';
  GET DIAGNOSTICS n2 = ROW_COUNT;
  r := r || jsonb_build_object('repasses_falsos_em_contratos_fraudulentos', n, 'repasses_falsos_em_contratos_reais', n2);
  IF n + n2 <> 5436 THEN RAISE EXCEPTION 'esperava 5436 repasses falsos, achei %', n + n2; END IF;

  -- bônus gerados por contratos fraudulentos
  CREATE TEMP TABLE _b ON COMMIT DROP AS
    SELECT id FROM partner_referral_bonuses WHERE referred_contract_id IN (SELECT id FROM _fc) OR referrer_contract_id IN (SELECT id FROM _fc);
  DELETE FROM partner_payouts WHERE referral_bonus_id IN (SELECT id FROM _b);
  DELETE FROM partner_referral_bonuses WHERE id IN (SELECT id FROM _b);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('bonus_falsos_removidos', n);
  IF n <> 120 THEN RAISE EXCEPTION 'esperava 120 bonus falsos, achei %', n; END IF;

  -- rede binária (legado): retira os pontos gerados por contratos fraudulentos
  CREATE TEMP TABLE _bp ON COMMIT DROP AS
    SELECT l.partner_contract_id, l."position" AS side, sum(l.points_added) AS pts
      FROM binary_points_log l
     WHERE l.source_contract_id IN (SELECT id FROM _fc) AND l.partner_contract_id NOT IN (SELECT id FROM _fc)
     GROUP BY 1,2;
  UPDATE partner_binary_positions p SET left_points = GREATEST(p.left_points - b.pts,0), total_left_points = GREATEST(p.total_left_points - b.pts,0)
    FROM _bp b WHERE b.partner_contract_id = p.partner_contract_id AND b.side='left';
  UPDATE partner_binary_positions p SET right_points = GREATEST(p.right_points - b.pts,0), total_right_points = GREATEST(p.total_right_points - b.pts,0)
    FROM _bp b WHERE b.partner_contract_id = p.partner_contract_id AND b.side='right';
  DELETE FROM binary_points_log WHERE partner_contract_id IN (SELECT id FROM _fc) OR source_contract_id IN (SELECT id FROM _fc);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('registros_de_pontos_binarios_removidos', n, 'posicoes_reais_com_pontos_corrigidos', (SELECT count(DISTINCT partner_contract_id) FROM _bp));
  UPDATE partner_binary_positions SET left_child_id = NULL WHERE left_child_id IN (SELECT id FROM _fc);
  UPDATE partner_binary_positions SET right_child_id = NULL WHERE right_child_id IN (SELECT id FROM _fc);
  UPDATE partner_binary_positions SET parent_contract_id = NULL WHERE parent_contract_id IN (SELECT id FROM _fc) AND partner_contract_id NOT IN (SELECT id FROM _fc);
  UPDATE partner_binary_positions SET sponsor_contract_id = NULL WHERE sponsor_contract_id IN (SELECT id FROM _fc) AND partner_contract_id NOT IN (SELECT id FROM _fc);
  UPDATE partner_binary_positions SET pending_position_for = NULL WHERE pending_position_for IN (SELECT id FROM _fc);
  DELETE FROM partner_binary_positions WHERE partner_contract_id IN (SELECT id FROM _fc);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('posicoes_de_rede_falsas_removidas', n);

  -- plano de carreira
  DELETE FROM expansion_team_memberships WHERE descendant_contract_id IN (SELECT id FROM _fc) OR descendant_user_id IN (SELECT user_id FROM _f) OR ancestor_user_id IN (SELECT user_id FROM _f);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('vinculos_de_equipe_falsos_removidos', n);
  DELETE FROM expansion_points_ledger WHERE contract_id IN (SELECT id FROM _fc);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('lancamentos_de_carreira_falsos_removidos', n);

  -- crédito
  DELETE FROM partner_credit_transactions WHERE created_at >= t0 AND created_at < t1;
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM partner_credit_debts WHERE created_at >= t0 AND created_at < t1;
  GET DIAGNOSTICS n2 = ROW_COUNT;
  r := r || jsonb_build_object('movimentos_de_credito_removidos', n, 'dividas_de_credito_falsas_removidas', n2);
  DELETE FROM partner_credit_lines WHERE created_at >= t0 AND created_at < t1;
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE partner_credit_lines l SET limit_amount = 100000,
         used_amount = COALESCE((SELECT sum(d.amount - COALESCE(d.paid_amount,0)) FROM partner_credit_debts d WHERE d.credit_line_id = l.id AND d.status NOT IN ('PAID','CANCELLED')),0),
         notes = NULL
   WHERE l.notes ILIKE 'i2929%';
  GET DIAGNOSTICS n2 = ROW_COUNT; r := r || jsonb_build_object('linhas_de_credito_falsas_removidas', n, 'linhas_de_credito_restauradas', n2);

  -- divulgações confirmadas em massa
  DELETE FROM ad_center_completions WHERE partner_contract_id IN (SELECT id FROM _fc)
     OR (confirmed_at >= t0 AND confirmed_at < t1 AND completion_date < DATE '2026-12-17');
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('confirmacoes_de_divulgacao_falsas_removidas', n);

  DELETE FROM fast_start_achievements WHERE partner_contract_id IN (SELECT id FROM _fc);
  DELETE FROM contract_acceptances WHERE partner_contract_id IN (SELECT id FROM _fc);
  DELETE FROM contract_balance_anomalies WHERE contract_id IN (SELECT id FROM _fc);
  DELETE FROM partner_upgrades WHERE partner_contract_id IN (SELECT id FROM _fc);
  DELETE FROM partner_payment_intents WHERE user_id IN (SELECT user_id FROM _f);
  DELETE FROM partner_contracts WHERE id IN (SELECT id FROM _fc);

  -- lances das contas de teste
  UPDATE bid_lots SET lot_status='cancelled', remaining_amount=0, updated_at=now() WHERE user_id IN (SELECT user_id FROM _f) AND (remaining_amount > 0 OR lot_status='active');
  GET DIAGNOSTICS n = ROW_COUNT;
  r := r || jsonb_build_object('lotes_de_lances_falsos_cancelados', n, 'lances_falsos_anulados', (SELECT COALESCE(sum(remaining_amount),0) FROM restore_20261218.bid_lots WHERE user_id IN (SELECT user_id FROM _f)));
  UPDATE profiles SET bids_balance = 0 WHERE user_id IN (SELECT user_id FROM _f) AND bids_balance <> 0;

  -- saques legítimos em que a chave PIX foi trocada pela do invasor
  FOR rec IN SELECT w.id, w.partner_contract_id FROM partner_withdrawals w WHERE w.payment_details->>'pix_key' = bad_pix LOOP
    DECLARE v_key text; v_type text; v_holder text; v_src text;
    BEGIN
      IF rec.id = '7658cef4-0000-0000-0000-000000000000'::uuid THEN NULL; END IF;
      SELECT p.payment_details->>'pix_key', p.payment_details->>'pix_key_type', p.payment_details->>'holder_name', 'último saque pago do mesmo contrato'
        INTO v_key, v_type, v_holder, v_src
        FROM partner_withdrawals p WHERE p.partner_contract_id = rec.partner_contract_id AND p.status='PAID' AND p.payment_details->>'pix_key' IS NOT NULL
        ORDER BY p.paid_at DESC NULLS LAST LIMIT 1;
      IF left(rec.id::text,8) = '7658cef4' THEN
        v_key := '52029273000162'; v_type := 'cnpj'; v_src := 'conferência do saque feita em 16/12/2026';
      END IF;
      IF v_key IS NULL THEN
        SELECT c.pix_key, c.pix_key_type, 'chave cadastrada no contrato' INTO v_key, v_type, v_src FROM partner_contracts c
         WHERE c.id = rec.partner_contract_id AND c.pix_key IS NOT NULL AND c.pix_key !~* '(probe|invalid|example)';
      END IF;
      UPDATE partner_withdrawals w SET payment_details = (w.payment_details - 'pix_key' - 'pix_key_type')
            || jsonb_build_object('pix_key', v_key, 'pix_key_type', v_type, 'pix_confirmar_com_parceiro', true,
                                  'pix_origem_restauracao', COALESCE(v_src,'não recuperada: confirmar com o parceiro'))
       WHERE w.id = rec.id;
      v_pix := v_pix || jsonb_build_object('saque', left(rec.id::text,8), 'origem', COALESCE(v_src,'não recuperada'));
    END;
  END LOOP;
  r := r || jsonb_build_object('saques_legitimos_com_pix_do_invasor_corrigidos', v_pix);
  UPDATE partner_contracts SET pix_key = NULL, pix_key_type = NULL WHERE pix_key ~* 'probe@example\.com$';
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('chaves_pix_de_contrato_trocadas_removidas', n);

  -- titularidade trocada: contratos de contas de fraude de 25/10 movidos para clientes reais
  UPDATE partner_contracts c SET user_id = e.user_id,
         closed_reason = 'Encerrado antes do incidente de 17/12/2026 (fraude de 25/10); data original do encerramento não recuperável'
    FROM (SELECT DISTINCT contract_id, user_id FROM expansion_points_ledger WHERE created_at < t0) e
   WHERE e.contract_id = c.id AND e.user_id <> c.user_id AND c.id IN (SELECT id FROM _rt);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('contratos_devolvidos_as_contas_de_origem_fraude_25_10', n);
  CREATE TEMP TABLE _keep_closed ON COMMIT DROP AS
    SELECT id FROM partner_contracts WHERE closed_reason LIKE 'Encerrado antes do incidente de 17/12/2026%';

  SELECT EXISTS (SELECT 1 FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = ANY(k.conkey)
                  WHERE k.conrelid = 'public.partner_contracts'::regclass AND k.contype='f' AND a.attname='user_id') INTO v_has_fk;
  IF NOT v_has_fk THEN
    UPDATE partner_contracts c SET user_id = m.descendant_user_id
      FROM (SELECT descendant_contract_id, min(descendant_user_id::text)::uuid AS descendant_user_id FROM expansion_team_memberships
             WHERE created_at < t0 GROUP BY 1 HAVING count(DISTINCT descendant_user_id) = 1) m
     WHERE m.descendant_contract_id = c.id AND m.descendant_user_id <> c.user_id AND c.id IN (SELECT id FROM _rt);
    GET DIAGNOSTICS n = ROW_COUNT;
  ELSE n := 0; END IF;
  r := r || jsonb_build_object('contratos_devolvidos_ao_titular_registrado_na_equipe', n, 'contrato_exige_conta_existente', v_has_fk);

  -- aporte, teto total e teto semanal adulterados
  UPDATE partner_contracts c SET aporte_value = p.aporte_value * COALESCE(c.cotas,1)
    FROM partner_plans p WHERE p.name = c.plan_name AND c.id IN (SELECT id FROM _rt) AND p.aporte_value > 0
     AND c.aporte_value >= p.aporte_value * COALESCE(c.cotas,1) * 50;
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('aportes_multiplicados_corrigidos', n);

  UPDATE partner_contracts c SET total_cap = COALESCE((SELECT mode() WITHIN GROUP (ORDER BY o.total_cap) FROM partner_contracts o
              WHERE o.plan_name = c.plan_name AND COALESCE(o.cotas,1) = COALESCE(c.cotas,1) AND o.id <> c.id
                AND o.created_at BETWEEN c.created_at - interval '90 days' AND c.created_at + interval '90 days'
                AND o.total_cap <= p.total_cap * COALESCE(o.cotas,1) * 2), p.total_cap * COALESCE(c.cotas,1))
    FROM partner_plans p WHERE p.name = c.plan_name AND c.id IN (SELECT id FROM _rt) AND p.total_cap > 0
     AND c.total_cap > p.total_cap * COALESCE(c.cotas,1) * 100;
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('tetos_totais_corrigidos', n);

  UPDATE partner_contracts c SET weekly_cap = p.weekly_cap * COALESCE(c.cotas,1)
    FROM partner_plans p WHERE p.name = c.plan_name AND c.id IN (SELECT id FROM _rt) AND c.total_cap > 0 AND c.weekly_cap >= c.total_cap;
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('tetos_semanais_corrigidos', n);

  -- totais recalculados pelos registros legítimos (mesma regra do sistema)
  UPDATE partner_contracts c SET
     total_received = q.credited, total_withdrawn = q.withdrawn, reserved_balance = q.reserved,
     available_balance = ROUND(q.credited - q.withdrawn - q.reserved, 2)
    FROM (SELECT t.id,
       COALESCE((SELECT sum(y.amount) FROM partner_payouts y WHERE y.partner_contract_id = t.id AND y.status='PAID' AND COALESCE(y.payout_type,'partnership_weekly_repass')='partnership_weekly_repass'),0) AS credited,
       COALESCE((SELECT sum(a.confirmed_amount) FROM withdrawal_allocations a JOIN partner_withdrawals w ON w.id=a.withdrawal_id WHERE a.contract_id=t.id AND a.balance_type='partnership_repass' AND a.status='CONFIRMED' AND w.withdrawal_flow_version='v2'),0)
       + COALESCE((SELECT sum(w.amount) FROM partner_withdrawals w WHERE w.partner_contract_id=t.id AND w.status='PAID' AND w.withdrawal_flow_version='legacy'),0) AS withdrawn,
       COALESCE((SELECT sum(a.reserved_amount) FROM withdrawal_allocations a JOIN partner_withdrawals w ON w.id=a.withdrawal_id WHERE a.contract_id=t.id AND a.balance_type='partnership_repass' AND a.status='RESERVED' AND w.withdrawal_flow_version='v2'),0)
       + COALESCE((SELECT sum(w.amount) FROM partner_withdrawals w WHERE w.partner_contract_id=t.id AND w.status IN ('PENDING','APPROVED','PROCESSING') AND w.withdrawal_flow_version='legacy'),0) AS reserved
      FROM _rt t) q
   WHERE q.id = c.id;
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('contratos_com_totais_recalculados', n);
  DELETE FROM contract_balance_anomalies a USING partner_contracts c WHERE c.id = a.contract_id AND c.id IN (SELECT id FROM _rt) AND c.available_balance >= 0;

  -- encerramentos indevidos
  UPDATE partner_contracts SET closed_at = NULL, closed_reason = NULL
   WHERE id IN (SELECT id FROM _rt) AND status = 'ACTIVE' AND closed_at >= '2026-12-17 10:00:00+00';
  CREATE TEMP TABLE _re ON COMMIT DROP AS
    SELECT c.id, c.user_id FROM partner_contracts c
     WHERE c.id IN (SELECT id FROM _rt) AND c.id NOT IN (SELECT id FROM _keep_closed) AND c.status = 'CLOSED'
       AND c.closed_at >= '2026-12-17 10:00:00+00' AND (c.closed_reason = 'Teto total atingido' OR c.closed_reason LIKE 'i2414%')
       AND c.total_received < c.total_cap;
  SELECT COALESCE(jsonb_agg(left(x.id::text,8)),'[]'::jsonb) INTO v_conf FROM _re x
   WHERE (SELECT count(*) FROM _re y WHERE y.user_id = x.user_id) > 1
      OR EXISTS (SELECT 1 FROM partner_contracts a WHERE a.user_id = x.user_id AND a.status='ACTIVE');
  DELETE FROM _re x WHERE left(x.id::text,8) IN (SELECT jsonb_array_elements_text(v_conf));
  UPDATE partner_contracts SET status='ACTIVE', closed_at=NULL, closed_reason=NULL WHERE id IN (SELECT id FROM _re);
  GET DIAGNOSTICS n = ROW_COUNT;
  r := r || jsonb_build_object('contratos_reativados', n, 'contratos_nao_reativados_por_conflito_de_titular', v_conf);

  -- plano de carreira: desfaz os estornos gerados pelos encerramentos indevidos
  CREATE TEMP TABLE _rev ON COMMIT DROP AS
    SELECT id, reverses_id FROM expansion_points_ledger
     WHERE source='reversal' AND created_at >= t0 AND created_at < t1 AND reason='status_change:CLOSED' AND contract_id IN (SELECT id FROM _re);
  UPDATE expansion_points_ledger SET status='CONFIRMED' WHERE id IN (SELECT reverses_id FROM _rev) AND status='REVERSED';
  DELETE FROM expansion_points_ledger WHERE id IN (SELECT id FROM _rev);
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('estornos_de_carreira_indevidos_desfeitos', n);

  -- carteiras de bônus de rede
  UPDATE partner_network_wallets w SET
     reserved_balance = q.res,
     available_balance = ROUND(w.total_credited + COALESCE(w.total_adjusted,0) - w.total_withdrawn - q.res, 2)
    FROM (SELECT u.user_id, COALESCE((SELECT sum(a.reserved_amount) FROM withdrawal_allocations a WHERE a.wallet_user_id = u.user_id AND a.balance_type='network_bonus' AND a.status='RESERVED'),0) AS res FROM _wu u) q
   WHERE q.user_id = w.user_id;
  GET DIAGNOSTICS n = ROW_COUNT; r := r || jsonb_build_object('carteiras_de_bonus_recalculadas', n);

  SELECT jsonb_build_object(
    'contratos',(SELECT count(*) FROM partner_contracts),
    'contratos_ativos',(SELECT count(*) FROM partner_contracts WHERE status='ACTIVE'),
    'parceiros_com_contrato_ativo',(SELECT count(DISTINCT user_id) FROM partner_contracts WHERE status='ACTIVE'),
    'aportes_ativos_nao_demo',(SELECT COALESCE(sum(aporte_value),0) FROM partner_contracts WHERE status='ACTIVE' AND NOT COALESCE(is_demo,false)),
    'maior_aporte',(SELECT max(aporte_value) FROM partner_contracts),
    'maior_teto',(SELECT max(total_cap) FROM partner_contracts),
    'contratos_com_teto_zero_fora_fundador_teste',(SELECT count(*) FROM partner_contracts WHERE total_cap = 0 AND plan_name NOT IN ('Fundador','Teste')),
    'repasses',(SELECT count(*) FROM partner_payouts),
    'repasses_semanais_pagos_total',(SELECT COALESCE(sum(amount),0) FROM partner_payouts WHERE status='PAID' AND COALESCE(payout_type,'partnership_weekly_repass')='partnership_weekly_repass'),
    'repasses_pagos_total',(SELECT COALESCE(sum(amount),0) FROM partner_payouts WHERE status='PAID'),
    'maior_repasse',(SELECT max(amount) FROM partner_payouts),
    'saques',(SELECT jsonb_object_agg(status, x) FROM (SELECT status, jsonb_build_object('n',count(*),'total',sum(amount),'liquido',sum(COALESCE(net_amount,amount))) x FROM partner_withdrawals GROUP BY 1) q),
    'saques_com_pix_do_invasor',(SELECT count(*) FROM partner_withdrawals WHERE payment_details->>'pix_key' = bad_pix),
    'saldo_disponivel_contratos',(SELECT COALESCE(sum(available_balance),0) FROM partner_contracts),
    'saldo_reservado_contratos',(SELECT COALESCE(sum(reserved_balance),0) FROM partner_contracts),
    'contratos_com_saldo_negativo',(SELECT count(*) FROM partner_contracts WHERE available_balance < -0.005),
    'carteiras_bonus',(SELECT jsonb_build_object('disponivel',sum(available_balance),'reservado',sum(reserved_balance),'creditado',sum(total_credited),'sacado',sum(total_withdrawn)) FROM partner_network_wallets),
    'bonus_pendentes',(SELECT jsonb_build_object('n',count(*),'total',COALESCE(sum(bonus_value),0)) FROM partner_referral_bonuses WHERE status='PENDING'),
    'lances_em_lotes_ativos',(SELECT COALESCE(sum(remaining_amount),0) FROM bid_lots WHERE lot_status='active'),
    'maior_pontuacao_binaria',(SELECT max(GREATEST(left_points,right_points)) FROM partner_binary_positions),
    'usuarios_com_mais_de_um_ativo',(SELECT count(*) FROM (SELECT user_id FROM partner_contracts WHERE status='ACTIVE' GROUP BY 1 HAVING count(*)>1) z),
    'contratos_ainda_encerrados_em_17_12',(SELECT COALESCE(jsonb_agg(left(id::text,8)||':'||plan_name||':'||COALESCE(closed_reason,'')),'[]'::jsonb) FROM partner_contracts WHERE status='CLOSED' AND closed_at >= '2026-12-17 10:00:00+00' AND closed_at < t1)
  ) INTO v_after;

  r := jsonb_build_object('acoes', r, 'antes', v_before, 'depois', v_after);

  IF NOT p_apply THEN
    RAISE EXCEPTION 'SIMULACAO %', r::text;
  END IF;

  INSERT INTO restore_20261218.run_log(applied, report) VALUES (true, r);
  INSERT INTO admin_audit_log(admin_user_id, admin_name, action_type, target_type, target_id, old_values, new_values, description)
  VALUES (v_admin, 'Administrador', 'incident_20261217_restore', 'system', v_admin, v_before, r,
          'Restauração dos dados adulterados no incidente de 17/12/2026, autorizada por Richard Lima em 18/12/2026. Estado anterior preservado no esquema restore_20261218.');
  RETURN r;
END $fn$;
REVOKE ALL ON FUNCTION restore_20261218.run(boolean) FROM PUBLIC, anon, authenticated;